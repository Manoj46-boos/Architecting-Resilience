"""Resilience 3D - procedural animator.

Everything is a pure function of time, baked per frame onto the rig as real keyframes:
walk (planted-foot IK), point-at-datum (anticipation -> overshoot -> settle), tap/contact,
shock (squash & stretch), present, idle (breath, weight shift, blinks, look-at) and
spring follow-through on the tie and hair chains.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field, replace

import bpy
from mathutils import Euler, Quaternion, Vector

from character import ANKLE, EYE, Z_HIP, finger_scale, rot, set_world_location, set_world_rotation, squash

REST_HAND = {"L": Vector((0.33, -0.04, 0.84)), "R": Vector((-0.33, -0.04, 0.84))}
REST_FOOT = {"L": Vector((0.11, 0.0, 0.10)), "R": Vector((-0.11, 0.0, 0.10))}
DOWN = Vector((0, 0, -1))


def clamp(v, a, b):
    return max(a, min(b, v))


def smooth(u):
    u = clamp(u, 0.0, 1.0)
    return u * u * (3 - 2 * u)


def ease_out_back(u, s=1.4):
    u = clamp(u, 0.0, 1.0)
    return 1 + (s + 1) * (u - 1) ** 3 + s * (u - 1) ** 2


@dataclass
class Pose:
    root_x: float = 0.0
    hips: Vector = field(default_factory=lambda: Vector((0.0, 0.0, Z_HIP - 0.03)))
    hips_rot: tuple = (3.0, 0.0, 0.0)          # pitch (fwd+), yaw (turn to +X), side
    chest_rot: tuple = (2.0, 0.0, 0.0)
    neck_rot: tuple = (0.0, 0.0, 0.0)
    head_rot: tuple = (-2.0, 0.0, 0.0)
    sq: float = 0.0
    hand: dict = field(default_factory=lambda: {k: v.copy() for k, v in REST_HAND.items()})
    hand_dir: dict = field(default_factory=lambda: {"L": DOWN.copy(), "R": DOWN.copy()})
    foot: dict = field(default_factory=lambda: {k: v.copy() for k, v in REST_FOOT.items()})
    foot_pitch: dict = field(default_factory=lambda: {"L": 0.0, "R": 0.0})
    finger: dict = field(default_factory=lambda: {"L": 0.0, "R": 0.0})
    look: Vector | None = None
    blink: float = 0.0
    brow_raise: float = 0.0
    brow_angle: float = 0.0
    mouth: tuple = (0.0, 0.0, 0.0)            # smile, frown, open
    lean: float = 0.0                          # -1 weight on R foot, +1 on L


def lerp(a, b, k):
    if isinstance(a, Vector):
        return a.lerp(b, k)
    if isinstance(a, tuple):
        return tuple(x + (y - x) * k for x, y in zip(a, b))
    if isinstance(a, dict):
        return {key: lerp(a[key], b[key], k) for key in a}
    return a + (b - a) * k


def blend(base: Pose, over: Pose, k: float) -> Pose:
    k = clamp(k, 0.0, 1.0)
    out = replace(base)
    for f in ("root_x", "hips", "hips_rot", "chest_rot", "neck_rot", "head_rot", "sq", "hand", "hand_dir", "foot",
              "foot_pitch", "finger", "blink", "brow_raise", "brow_angle", "mouth", "lean"):
        setattr(out, f, lerp(getattr(base, f), getattr(over, f), k))
    out.look = over.look if k > 0.5 else base.look
    return out


# ---- layers ---------------------------------------------------------------------------
def idle(t: float, seed: float = 0.0, face_camera: bool = False) -> Pose:
    p = Pose()
    p.sq = 0.006 * math.sin(2 * math.pi * t / 3.6 + seed)
    p.chest_rot = (2.0 + 1.4 * math.sin(2 * math.pi * t / 3.6 + seed), 0.0, 0.0)
    p.hips.x = 0.018 * math.sin(2 * math.pi * t / 5.2 + seed)
    p.lean = math.sin(2 * math.pi * t / 5.2 + seed)
    p.hips_rot = (3.0, 2.0 * math.sin(2 * math.pi * t / 7.1 + seed), 1.5 * p.lean)
    p.head_rot = (-2.0 + 1.2 * math.sin(2 * math.pi * t / 4.3 + seed * 2), 2.5 * math.sin(2 * math.pi * t / 6.9 + seed), 0.0)
    p.hand["L"] = REST_HAND["L"] + Vector((0, 0.01 * math.sin(t * 2 + seed), 0.01 * math.sin(t * 1.7)))
    p.hand["R"] = REST_HAND["R"] + Vector((0, 0.01 * math.sin(t * 2.2 + 1), 0.01 * math.sin(t * 1.9 + 1)))
    period = 3.1 + 1.4 * ((math.sin(seed * 12.9898) * 43758.5453) % 1.0)
    ph = ((t + seed) % period) / period
    p.blink = math.exp(-((ph - 0.5) ** 2) / 0.0016) if 0.42 < ph < 0.58 else 0.0
    p.mouth = (0.35, 0.0, 0.0)
    if face_camera:
        p.look = Vector((p.root_x, -6.0, 1.35))
    return p


def walk(p: Pose, t: float, t0: float, t1: float, x0: float, x1: float) -> Pose:
    """Root travels x0->x1 between t0 and t1; feet plant, hips bob, arms swing, landing squash."""
    speed = (x1 - x0) / max(1e-3, t1 - t0)
    dirn = 1.0 if speed >= 0 else -1.0
    T = 0.78                                   # stride period
    stance = 0.6
    u = clamp((t - t0) / (t1 - t0), 0.0, 1.0)
    p.root_x = x0 + (x1 - x0) * (u if t >= t0 else 0.0)
    a = min(0.10, abs(speed) * T * stance / 2 * 0.8)
    for i, s in enumerate(("L", "R")):
        off = 0.5 * i
        ph = ((t - t0) / T + off) % 1.0
        if t < t0 or t > t1 + T:               # standing: feet at rest
            p.foot[s] = REST_FOOT[s]
            continue
        k = math.floor((t - t0) / T + off)
        t_land = t0 + (k - off) * T
        plant_world = x0 + speed * clamp(t_land - t0, 0, t1 - t0) + dirn * a
        if ph < stance:
            p.foot[s] = Vector((plant_world - p.root_x, 0.0, 0.10))
            p.foot_pitch[s] = -8 * (ph / stance)          # heel rolls down, toe lifts late
        else:
            w = (ph - stance) / (1 - stance)
            t_next = t_land + T
            next_world = x0 + speed * clamp(t_next - t0, 0, t1 - t0) + dirn * a
            xw = plant_world + (next_world - plant_world) * smooth(w)
            p.foot[s] = Vector((xw - p.root_x, 0.0, 0.10 + 0.09 * math.sin(math.pi * w)))
            p.foot_pitch[s] = 18 * (1 - w) - 12 * w
        p.foot[s].x += (0.11 if s == "L" else -0.11) * 0.0
    # feet rest offset (lateral)
    for s, sx in (("L", 1.0), ("R", -1.0)):
        p.foot[s].x += sx * 0.0
    moving = t0 <= t <= t1
    ph2 = ((t - t0) / T) % 1.0
    p.hips.z = Z_HIP - 0.03 - (0.06 if moving else 0.0) + (0.028 * (0.5 - 0.5 * math.cos(4 * math.pi * ph2)) if moving else 0.0)
    p.hips.x = 0.025 * math.sin(2 * math.pi * ph2) if moving else 0.0
    p.lean = math.sin(2 * math.pi * ph2) if moving else 0.0
    p.hips_rot = (6.0 if moving else 3.0, 7.0 * math.sin(2 * math.pi * ph2) * (1 if moving else 0), 2.0 * p.lean)
    p.chest_rot = (4.0 if moving else 2.0, -5.0 * math.sin(2 * math.pi * ph2) * (1 if moving else 0), -1.5 * p.lean)
    p.head_rot = (-3.0, 2.0 * math.sin(2 * math.pi * ph2) * (1 if moving else 0), 0.0)
    sw = math.sin(2 * math.pi * ph2 + math.pi)
    p.hand["L"] = Vector((0.30, -0.04 + 0.14 * sw * dirn, 0.84 + 0.02 * abs(sw)))
    p.hand["R"] = Vector((-0.30, -0.04 - 0.14 * sw * dirn, 0.84 + 0.02 * abs(sw)))
    # landing squash at each heel strike (twice per period)
    since = ((t - t0) % (T / 2))
    p.sq = -0.045 * math.exp(-since / 0.11) if moving else p.sq
    # stop squash
    if t1 < t < t1 + 0.4:
        p.sq = -0.07 * math.exp(-(t - t1) / 0.13)
        for s, sx in (("L", 1.0), ("R", -1.0)):
            p.foot[s] = Vector((sx * 0.11 + (0.06 if s == "L" else -0.06) * (1 - (t - t1) / 0.4), 0.0, 0.10))
    return p


def point(p: Pose, side: str, target_rel: Vector, k: float, anticipation: float = 0.0) -> Pose:
    """Blend the hand toward a datum (root-relative). k: 0 rest, 1 pointing; anticipation 0..1 pulls back first."""
    sx = 1.0 if side == "L" else -1.0
    shoulder = Vector((sx * 0.20, 0.0, 1.32)) + Vector((p.hips.x, 0, p.hips.z - (Z_HIP - 0.03)))
    d = target_rel - shoulder
    reach = 0.54
    if d.length > reach:
        d = d.normalized() * reach * 0.95
    wrist = shoulder + d - d.normalized() * 0.14
    rest = REST_HAND[side]
    if anticipation > 0:
        rest = rest + Vector((-sx * 0.06, 0.08, 0.10)) * anticipation
    k = clamp(k, 0.0, 1.0)
    p.hand[side] = rest.lerp(wrist, ease_out_back(k, 0.25))
    p.hand_dir[side] = DOWN.copy().lerp(d.normalized().copy(), k).normalized()
    p.finger[side] = k
    yaw = math.degrees(math.atan2(d.x, -d.y)) * 0.35 * k
    p.chest_rot = (p.chest_rot[0], p.chest_rot[1] + yaw, p.chest_rot[2])
    return p


def rest_hand(p: Pose, side: str, rel: Vector, direction: Vector, k: float, finger: float = 0.0) -> Pose:
    p.hand[side] = p.hand[side].lerp(rel, k)
    p.hand_dir[side] = p.hand_dir[side].lerp(direction, k).normalized()
    p.finger[side] = finger * k
    return p


def shock(p: Pose, k: float) -> Pose:
    """Arms up, head back, mouth open. k is the strike amount (0..1, overshoot allowed)."""
    up = Vector((0.52, -0.28, 1.70))
    upR = Vector((-0.52, -0.28, 1.70))
    p.hand["L"] = p.hand["L"].lerp(up, k)
    p.hand["R"] = p.hand["R"].lerp(upR, k)
    p.hand_dir["L"] = Vector((0.3, -0.2, 1.0)).normalized()
    p.hand_dir["R"] = Vector((-0.3, -0.2, 1.0)).normalized()
    p.finger["L"] = p.finger["R"] = 0.0
    p.head_rot = (lerp(p.head_rot, (-14.0, 0.0, 0.0), k))
    p.chest_rot = lerp(p.chest_rot, (-6.0, 0.0, 0.0), k)
    p.mouth = tuple(lerp(p.mouth, (0.0, 0.0, 1.0), k))
    p.brow_raise = 1.0 * k
    return p


def think(p: Pose, k: float) -> Pose:
    p = rest_hand(p, "R", Vector((-0.06, -0.17, 1.56)), Vector((0.2, 0.3, 1.0)).normalized(), k)
    p.hand["L"] = p.hand["L"].lerp(Vector((0.26, -0.08, 1.10)), k)          # other arm across the waist
    p.head_rot = lerp(p.head_rot, (-6.0, 14.0, 10.0), k)
    p.mouth = tuple(lerp(p.mouth, (0.0, 0.6, 0.0), k))
    p.brow_angle = 1.0 * k
    return p


def present(p: Pose, side: str, k: float, look: Vector | None = None) -> Pose:
    sx = 1.0 if side == "L" else -1.0
    palm = Vector((sx * 0.58, -0.36, 1.08))
    p = rest_hand(p, side, palm, Vector((sx * 0.9, -0.5, 0.1)).normalized(), k)
    p.chest_rot = (p.chest_rot[0], p.chest_rot[1] + sx * 18.0 * k, p.chest_rot[2])
    p.mouth = tuple(lerp(p.mouth, (0.7, 0.0, 0.0), k))
    if look is not None:
        p.look = look
    return p


# ---- rig application ----------------------------------------------------------------------
def _reset(rig) -> None:
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0)
        if pb.rotation_mode == "QUATERNION":
            pb.rotation_quaternion = (1, 0, 0, 0)
        else:
            pb.rotation_euler = (0, 0, 0)
        pb.scale = (1, 1, 1)


def apply(ch, p: Pose) -> None:
    rig, pb = ch.rig, ch.rig.pose.bones
    _reset(rig)
    rig.location = (p.root_x, 0.0, 0.0)
    squash(pb["squash"], p.sq)
    pb["hips"].location = (p.hips.x, p.hips.z - (Z_HIP - 0.03), 0.0)     # local: X = world X, Y = world Z
    rot(pb["hips"], *p.hips_rot)
    rot(pb["chest"], *p.chest_rot)
    rot(pb["neck"], *p.neck_rot)
    rot(pb["head"], *p.head_rot)
    for s in ("L", "R"):
        set_world_location(pb[f"hand_ik.{s}"], p.hand[s] + Vector((p.root_x, 0, 0)))
        set_world_rotation(pb[f"hand_ik.{s}"], DOWN.rotation_difference(p.hand_dir[s].normalized()))
        set_world_location(pb[f"foot_ik.{s}"], p.foot[s] + Vector((p.root_x, 0, 0)))
        set_world_rotation(pb[f"foot_ik.{s}"], Quaternion((1, 0, 0), math.radians(p.foot_pitch[s])))
        pb[f"eyelid.{s}"].scale = (0.01 + 0.99 * clamp(p.blink, 0, 1),) * 3
        pb[f"brow.{s}"].location = (0.0, 0.016 * p.brow_raise, 0.0)
        pb[f"brow.{s}"].rotation_euler = (0.0, 0.0, (1 if s == "L" else -1) * math.radians(-14.0 * p.brow_angle))
        finger_scale(ch, s, p.finger[s])
    if p.look is not None:
        target = p.look - Vector((p.root_x, 0, 0))
        head_p = Vector((p.hips.x, 0.0, 1.60 + p.hips.z - (Z_HIP - 0.03)))
        d = target - head_p
        body_yaw = math.radians(p.hips_rot[1] + p.chest_rot[1] + p.neck_rot[1])
        dx, dy = d.x * math.cos(-body_yaw) - d.y * math.sin(-body_yaw), d.x * math.sin(-body_yaw) + d.y * math.cos(-body_yaw)
        yaw = clamp(math.degrees(math.atan2(dx, -dy)), -65, 65)
        pitch = clamp(-math.degrees(math.atan2(d.z, math.hypot(dx, dy))), -30, 32)
        rot(pb["chest"], p.chest_rot[0] + pitch * 0.15, p.chest_rot[1] + yaw * 0.2, p.chest_rot[2])
        rot(pb["neck"], p.neck_rot[0] + pitch * 0.2, p.neck_rot[1] + yaw * 0.2, p.neck_rot[2])
        rot(pb["head"], p.head_rot[0] + pitch * 0.65, p.head_rot[1] + yaw * 0.6, p.head_rot[2])
        for s in ("L", "R"):
            rot(pb[f"eye.{s}"], clamp(pitch, -12, 12) * 0.35, 0.0, 0.0)
            pb[f"eye.{s}"].rotation_euler = Euler((math.radians(clamp(pitch, -12, 12) * 0.35), 0.0, math.radians(clamp(yaw, -15, 15) * 0.35)), "XYZ")
    keys = ch.mouth.data.shape_keys.key_blocks
    for name, v in zip(("smile", "frown", "open"), p.mouth):
        keys[name].value = clamp(v, 0.0, 1.0)


class Follow:
    """Damped-spring tip for a bone chain: overlap / follow-through driven by body motion."""
    def __init__(self, ch, names, parent, stiffness=70.0, damping=7.0):
        self.ch, self.names, self.parent = ch, names, parent
        self.k, self.c = stiffness, damping
        self.p = None
        self.v = Vector()

    def step(self, dt: float) -> None:
        rig = self.ch.rig
        pb = rig.pose.bones
        parent_m = rig.matrix_world @ pb[self.parent].matrix
        first = pb[self.names[0]]
        # rest direction in world, following the parent's current rotation
        rdir = (parent_m.to_quaternion() @ (first.parent.bone.matrix_local.to_quaternion().inverted() @ first.bone.matrix_local.to_quaternion()) @ Vector((0, 1, 0)))
        anchor = rig.matrix_world @ first.head
        length = sum(rig.data.bones[n].length for n in self.names)
        rest_tip = anchor + rdir.normalized() * length
        if self.p is None:
            self.p = rest_tip
        acc = self.k * (rest_tip - self.p) - self.c * self.v
        self.v = self.v + acc * dt
        self.p = self.p + self.v * dt
        # orient chain toward the tip
        d_world = (self.p - anchor).normalized()
        q_total = rdir.normalized().rotation_difference(d_world)
        q_parent_frame = (rig.matrix_world @ first.parent.matrix).to_quaternion()
        q_local_total = q_parent_frame.inverted() @ q_total @ q_parent_frame
        per = Quaternion().slerp(q_local_total, 1.0 / len(self.names))
        for n in self.names:
            b = pb[n]
            rq = b.parent.bone.matrix_local.to_quaternion().inverted() @ b.bone.matrix_local.to_quaternion()
            b.rotation_mode = "QUATERNION"
            b.rotation_quaternion = rq.inverted() @ per @ rq


def bake(ch, f0: int, f1: int, fps: int, pose_fn) -> list:
    """Bake frames f0..f1 (inclusive) and return the world head positions per frame (for cameras)."""
    rig = ch.rig
    heads = []
    tie = Follow(ch, ("tie.01", "tie.02", "tie.03"), "chest", 60.0, 6.0)
    hair = Follow(ch, ("hair.01", "hair.02"), "head", 90.0, 7.0)
    for f in range(f0, f1 + 1):
        t = (f - f0) / fps
        p = pose_fn(t, f)
        apply(ch, p)
        bpy.context.scene.frame_set(f)
        bpy.context.view_layer.update()
        tie.step(1.0 / fps)
        hair.step(1.0 / fps)
        for pb in rig.pose.bones:
            pb.keyframe_insert("location", frame=f)
            pb.keyframe_insert("scale", frame=f)
            pb.keyframe_insert("rotation_quaternion" if pb.rotation_mode == "QUATERNION" else "rotation_euler", frame=f)
        rig.keyframe_insert("location", frame=f)
        for name in ("smile", "frown", "open"):
            ch.mouth.data.shape_keys.key_blocks[name].keyframe_insert("value", frame=f)
        for part in ch.parts:
            if part.name.startswith("finger."):
                part.keyframe_insert("scale", frame=f)
        heads.append(rig.matrix_world @ rig.pose.bones["head"].head)
    for fc in rig.animation_data.action.fcurves if hasattr(rig.animation_data.action, "fcurves") else []:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
    return heads
