"""Resilience 3D - 'The Architect': a signature stick-man built procedurally.

Real armature (not a flat pose struct): root -> squash -> hips -> spine -> chest ->
neck -> head, 2-bone IK arms and legs with pole targets, face bones (eyes, lids,
brows), mouth shape keys, and tie / hair chains for follow-through. Mesh parts are
rigid-skinned (weight 1.0) or blended 50/50 across a joint, so nothing pops.
The character faces -Y (Blender's front view), stands on z = 0 and is 1.80 m tall.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

from style import material

HEIGHT = 1.80
# ---- skeleton landmarks (metres) ----------------------------------------------------
Z_HIP, Z_SPINE, Z_CHEST, Z_NECK, Z_HEAD = 0.92, 1.02, 1.14, 1.34, 1.40
SHOULDER = Vector((0.20, 0.0, 1.32))
ELBOW = Vector((0.27, 0.0, 1.04))
WRIST = Vector((0.30, 0.0, 0.79))
FINGERTIP = Vector((0.32, -0.03, 0.66))
HIPJ = Vector((0.11, 0.0, 0.92))
KNEE = Vector((0.12, 0.0, 0.50))
ANKLE = Vector((0.12, 0.0, 0.10))
TOE = Vector((0.12, -0.17, 0.02))
HEAD_C = Vector((0.0, 0.0, 1.60))
HEAD_R = Vector((0.165, 0.19, 0.215))     # egg radii (x, y, z)
EYE = Vector((0.066, -0.150, 1.645))
MOUTH_Z = 1.535


def lathe(profile: list[tuple[float, float]], segments: int = 24, yscale: float = 1.0) -> bmesh.types.BMesh:
    """Surface of revolution around Z from (z, radius) pairs -> a new bmesh."""
    bm = bmesh.new()
    rings = []
    for z, r in profile:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * i / segments), r * yscale * math.sin(2 * math.pi * i / segments), z))
                for i in range(segments)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(tuple(reversed(rings[0])))
    bm.faces.new(tuple(rings[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def capsule_profile(radius: float, length: int | float, steps: int = 6) -> list[tuple[float, float]]:
    """Capsule along Z from 0 to length (hemisphere caps included in length)."""
    prof = []
    for i in range(steps + 1):                       # bottom cap
        a = -math.pi / 2 + (math.pi / 2) * i / steps
        prof.append((radius + radius * math.sin(a), radius * math.cos(a)))
    for i in range(steps + 1):                       # top cap
        a = (math.pi / 2) * i / steps
        prof.append((length - radius + radius * math.sin(a), radius * math.cos(a)))
    return prof


def _smooth(me: bpy.types.Mesh) -> None:
    for p in me.polygons:
        p.use_smooth = True


def _mesh_object(name: str, bm: bmesh.types.BMesh, mat: bpy.types.Material) -> bpy.types.Object:
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    _smooth(me)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def _orient(ob: bpy.types.Object, a: Vector, b: Vector) -> None:
    """Place a Z-aligned part so it spans from a to b."""
    d = b - a
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = d.to_track_quat("Z", "Y")
    ob.location = a


def _skin(ob: bpy.types.Object, rig: bpy.types.Object, weights: dict[str, float] | dict[str, list[float]] | None = None,
          blend: tuple[str, str, float, float] | None = None) -> None:
    """Rigid skin (weights) or a z-blend between two bones (blend = (boneA, boneB, zA, zB))."""
    ob.data.transform(ob.matrix_basis)          # vertices become armature-space; object sits at identity
    ob.matrix_basis = Matrix.Identity(4)
    ob.data.update()
    if blend:
        bA, bB, zA, zB = blend
        gA, gB = ob.vertex_groups.new(name=bA), ob.vertex_groups.new(name=bB)
        for v in ob.data.vertices:
            t = max(0.0, min(1.0, (ob.matrix_world @ v.co).z - zA) / (zB - zA))
            gA.add([v.index], 1.0 - t, "REPLACE")
            gB.add([v.index], t, "REPLACE")
    else:
        for bone, w in (weights or {}).items():
            g = ob.vertex_groups.new(name=bone)
            g.add([v.index for v in ob.data.vertices], w, "REPLACE")
    mod = ob.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    ob.parent = rig


def _sphere(name: str, centre: Vector, radii: Vector, mat: bpy.types.Material, seg: int = 24) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1.0)
    bmesh.ops.scale(bm, vec=radii, verts=bm.verts)
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return _mesh_object(name, bm, mat)


def _capsule(name: str, a: Vector, b: Vector, radius: float, mat: bpy.types.Material) -> bpy.types.Object:
    bm = lathe(capsule_profile(radius, (b - a).length), 20)
    ob = _mesh_object(name, bm, mat)
    _orient(ob, a, b)
    return ob


def _torus(name: str, centre: Vector, major: float, minor: float, mat: bpy.types.Material, axis: str = "Y") -> bpy.types.Object:
    bm = bmesh.new()
    seg, ring = 32, 10
    verts = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        c = Vector((major * math.cos(a), major * math.sin(a), 0.0))
        row = []
        for j in range(ring):
            b = 2 * math.pi * j / ring
            row.append(bm.verts.new(c + Vector(((minor * math.cos(b)) * math.cos(a), (minor * math.cos(b)) * math.sin(a), minor * math.sin(b)))))
        verts.append(row)
    for i in range(seg):
        for j in range(ring):
            bm.faces.new((verts[i][j], verts[(i + 1) % seg][j], verts[(i + 1) % seg][(j + 1) % ring], verts[i][(j + 1) % ring]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if axis == "Y":      # ring facing forward (-Y): rotate so the ring lies in the XZ plane
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts)
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return _mesh_object(name, bm, mat)


def _box(name: str, centre: Vector, size: Vector, mat: bpy.types.Material, bevel: float = 0.0) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), offset=bevel, segments=3, affect="EDGES")
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return _mesh_object(name, bm, mat)


def _mouth(rig: bpy.types.Object, mat: bpy.types.Material) -> bpy.types.Object:
    """A thin ribbon whose shape keys give neutral / smile / frown / open."""
    n = 16
    xs = [(-0.046 + 0.092 * i / (n - 1)) for i in range(n)]
    verts, faces = [], []
    for x in xs:
        verts.append((x, 0, 0.0055)); verts.append((x, 0, -0.0055))
    for i in range(n - 1):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new("mouth")
    me.from_pydata(verts, [], faces)
    _smooth(me)
    ob = bpy.data.objects.new("mouth", me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.shape_key_add(name="Basis")
    for key, k in (("smile", 1.0), ("frown", -1.0)):
        sk = ob.shape_key_add(name=key)
        for i, x in enumerate(xs):
            dz = k * 0.028 * (x / 0.046) ** 2 - k * 0.006
            sk.data[2 * i].co.z = dz + 0.0055
            sk.data[2 * i + 1].co.z = dz - 0.0055
    sk = ob.shape_key_add(name="open")
    for i, x in enumerate(xs):
        u = x / 0.046
        sk.data[2 * i].co = (x * 0.55, 0, 0.030 * math.sqrt(max(0.0, 1 - u * u)) + 0.004)
        sk.data[2 * i + 1].co = (x * 0.55, 0, -0.030 * math.sqrt(max(0.0, 1 - u * u)) - 0.004)
    ob.location = (0.0, -HEAD_R.y * 0.985, MOUTH_Z)
    ob.rotation_mode = "XYZ"
    _skin(ob, rig, {"head": 1.0})
    return ob


@dataclass
class Character:
    rig: bpy.types.Object
    parts: list[bpy.types.Object] = field(default_factory=list)
    mouth: bpy.types.Object | None = None
    finger: bpy.types.Object | None = None
    yaw: float = 0.0

    def bone(self, name: str):
        return self.rig.pose.bones[name]


def build_character(name: str = "Architect") -> Character:
    skin = material("porcelain", "#F2ECDD", roughness=0.5, subsurface=0.08)
    suit = material("suit", "#1F2A40", roughness=0.62, sheen=0.25)
    trous = material("trouser", "#243350", roughness=0.65, sheen=0.2)
    gold = material("gold", "#C9A227", roughness=0.22, metallic=0.9)
    ink = material("ink", "#101820", roughness=0.3, metallic=0.6)
    white = material("eyewhite", "#FFFFFF", roughness=0.25, coat=0.4)
    cream = material("cream_coat", "#FAF7EF", roughness=0.35, coat=0.3)
    shirt = material("shirt", "#FAF7EF", roughness=0.6)

    # ---- armature -------------------------------------------------------------------
    arm = bpy.data.armatures.new(f"{name}_Rig")
    rig = bpy.data.objects.new(f"{name}_Rig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.edit_bones

    def bone(n: str, head, tail, parent: str | None = None, connect: bool = False, deform: bool = True):
        b = eb.new(n)
        b.head, b.tail = Vector(head), Vector(tail)
        b.use_deform = deform
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    bone("root", (0, 0, 0), (0, 0, 0.2))
    bone("squash", (0, 0, 0), (0, 0, 0.2), "root", deform=False)
    bone("hips", (0, 0, Z_HIP), (0, 0, Z_SPINE), "squash")
    bone("spine", (0, 0, Z_SPINE), (0, 0, Z_CHEST), "hips", True)
    bone("chest", (0, 0, Z_CHEST), (0, 0, Z_NECK), "spine", True)
    bone("neck", (0, 0, Z_NECK), (0, 0, Z_HEAD), "chest", True)
    bone("head", (0, 0, Z_HEAD), (0, 0, HEIGHT), "neck", True)
    for s, sx in (("L", 1.0), ("R", -1.0)):
        bone(f"shoulder.{s}", (sx * 0.06, 0, 1.32), (sx * SHOULDER.x, 0, SHOULDER.z), "chest")
        bone(f"upper_arm.{s}", (sx * SHOULDER.x, 0, SHOULDER.z), (sx * ELBOW.x, 0, ELBOW.z), f"shoulder.{s}", True)
        bone(f"forearm.{s}", (sx * ELBOW.x, 0, ELBOW.z), (sx * WRIST.x, 0, WRIST.z), f"upper_arm.{s}", True)
        bone(f"hand.{s}", (sx * WRIST.x, 0, WRIST.z), (sx * FINGERTIP.x, FINGERTIP.y, FINGERTIP.z), f"forearm.{s}", True)
        bone(f"hand_ik.{s}", (sx * WRIST.x, 0, WRIST.z), (sx * WRIST.x, 0, WRIST.z - 0.1), "root", deform=False)
        bone(f"elbow_pole.{s}", (sx * 0.9, 0.6, 1.05), (sx * 0.9, 0.6, 1.2), "root", deform=False)
        bone(f"thigh.{s}", (sx * HIPJ.x, 0, HIPJ.z), (sx * KNEE.x, 0, KNEE.z), "hips")
        bone(f"shin.{s}", (sx * KNEE.x, 0, KNEE.z), (sx * ANKLE.x, 0, ANKLE.z), f"thigh.{s}", True)
        bone(f"foot.{s}", (sx * ANKLE.x, 0, ANKLE.z), (sx * TOE.x, TOE.y, TOE.z), f"shin.{s}", True)
        bone(f"toe.{s}", (sx * TOE.x, TOE.y, TOE.z), (sx * (TOE.x), TOE.y - 0.08, TOE.z), f"foot.{s}", True)
        bone(f"foot_ik.{s}", (sx * ANKLE.x, 0, ANKLE.z), (sx * TOE.x, TOE.y, TOE.z), "root", deform=False)
        bone(f"knee_pole.{s}", (sx * 0.12, -1.0, 0.5), (sx * 0.12, -1.0, 0.65), "root", deform=False)
        bone(f"eye.{s}", (sx * EYE.x, EYE.y, EYE.z), (sx * EYE.x, EYE.y - 0.04, EYE.z), "head")
        bone(f"eyelid.{s}", (sx * EYE.x, EYE.y, EYE.z), (sx * EYE.x, EYE.y, EYE.z + 0.04), "head")
        bone(f"brow.{s}", (sx * 0.066, -0.168, 1.715), (sx * 0.066, -0.168, 1.745), "head")
    # follow-through chains
    bone("tie.01", (0, -0.135, 1.30), (0, -0.145, 1.21), "chest")
    bone("tie.02", (0, -0.145, 1.21), (0, -0.152, 1.12), "tie.01", True)
    bone("tie.03", (0, -0.152, 1.12), (0, -0.156, 1.03), "tie.02", True)
    bone("hair.01", (0, 0.03, HEIGHT - 0.01), (0, 0.08, HEIGHT + 0.07), "head")
    bone("hair.02", (0, 0.08, HEIGHT + 0.07), (0, 0.13, HEIGHT + 0.12), "hair.01", True)
    bpy.ops.object.mode_set(mode="OBJECT")

    ch = Character(rig=rig)

    # ---- mesh parts -----------------------------------------------------------------
    parts = ch.parts
    head = _sphere("head", HEAD_C, HEAD_R, skin, 32); parts.append(head)
    parts.append(_sphere("nose", (0, -HEAD_R.y * 0.99, 1.605), Vector((0.018, 0.022, 0.02)), skin))
    torso_prof = [(0.86, 0.02), (0.88, 0.10), (0.94, 0.135), (1.02, 0.15), (1.14, 0.155), (1.26, 0.19), (1.33, 0.175), (1.38, 0.09), (1.40, 0.03)]
    parts.append(_mesh_object("torso", lathe(torso_prof, 28, 0.64), suit))
    # shirt V + collar
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in ((-0.05, -0.112, 1.36), (0.05, -0.112, 1.36), (0.0, -0.128, 1.20))]
    bm.faces.new(v); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    parts.append(_mesh_object("shirt_v", bm, shirt))
    for i, (a, b) in enumerate(((1.30, 1.21), (1.21, 1.12), (1.12, 1.03))):
        seg = _box(f"tie{i + 1}", Vector((0, -0.14, (a + b) / 2 - 0.004 * i)), Vector((0.055 - 0.006 * i, 0.012, 0.10)), gold, 0.004)
        seg["tie_i"] = i; parts.append(seg)
    parts.append(_box("tie_knot", Vector((0, -0.118, 1.325)), Vector((0.06, 0.03, 0.045)), gold, 0.006))
    parts.append(_sphere("lapel_pin", Vector((0.11, -0.098, 1.27)), Vector((0.014, 0.008, 0.014)), gold, 12))
    # glasses
    for s, sx in (("L", 1.0), ("R", -1.0)):
        parts.append(_torus(f"glasses.{s}", Vector((sx * EYE.x, EYE.y - 0.045, EYE.z)), 0.048, 0.005, ink))
    parts.append(_capsule("bridge", Vector((-0.02, EYE.y - 0.045, EYE.z + 0.012)), Vector((0.02, EYE.y - 0.045, EYE.z + 0.012)), 0.004, ink))
    for s, sx in (("L", 1.0), ("R", -1.0)):
        parts.append(_capsule(f"temple.{s}", Vector((sx * (EYE.x + 0.048), EYE.y - 0.045, EYE.z + 0.01)), Vector((sx * 0.165, 0.0, EYE.z + 0.01)), 0.004, ink))
    for s, sx in (("L", 1.0), ("R", -1.0)):
        parts.append(_sphere(f"eye.{s}", Vector((sx * EYE.x, EYE.y, EYE.z)), Vector((0.038, 0.038, 0.038)), white))
        parts.append(_sphere(f"pupil.{s}", Vector((sx * EYE.x, EYE.y - 0.03, EYE.z)), Vector((0.017, 0.012, 0.017)), ink, 12))
        parts.append(_sphere(f"eyelid.{s}", Vector((sx * EYE.x, EYE.y, EYE.z)), Vector((0.0405, 0.0405, 0.0405)), skin))
        parts.append(_box(f"brow.{s}", Vector((sx * 0.066, -0.176, 1.715)), Vector((0.062, 0.014, 0.014)), ink, 0.005))
    # limbs
    for s, sx in (("L", 1.0), ("R", -1.0)):
        S, E, W, F = (Vector((sx * p.x, p.y, p.z)) for p in (SHOULDER, ELBOW, WRIST, FINGERTIP))
        parts.append(_capsule(f"upper_arm.{s}", S, E, 0.046, suit))
        parts.append(_sphere(f"shoulder_pad.{s}", S, Vector((0.066, 0.066, 0.066)), suit))
        parts.append(_sphere(f"elbow.{s}", E, Vector((0.04, 0.04, 0.04)), skin))
        parts.append(_capsule(f"forearm.{s}", E, W, 0.035, skin))
        parts.append(_sphere(f"hand.{s}", W + (F - W) * 0.25, Vector((0.05, 0.05, 0.06)), skin))
        finger = _capsule(f"finger.{s}", W + (F - W) * 0.45, F + (F - W) * 0.35, 0.016, skin)
        finger["side"] = s; parts.append(finger)
        parts.append(_capsule(f"thumb.{s}", W + Vector((sx * 0.03, -0.02, 0.01)), W + Vector((sx * 0.07, -0.05, -0.04)), 0.014, skin))
        H, K, A, T = (Vector((sx * p.x, p.y, p.z)) for p in (HIPJ, KNEE, ANKLE, TOE))
        parts.append(_capsule(f"thigh.{s}", H, K, 0.062, trous))
        parts.append(_sphere(f"knee.{s}", K, Vector((0.056, 0.056, 0.056)), trous))
        parts.append(_capsule(f"shin.{s}", K, A, 0.05, trous))
        parts.append(_sphere(f"shoe.{s}", Vector((sx * 0.12, -0.05, 0.045)), Vector((0.062, 0.12, 0.045)), cream))
    ch.mouth = _mouth(rig, ink)

    # ---- skinning -------------------------------------------------------------------
    rig_mats = {p.name: p for p in parts}
    for p in parts:
        n = p.name
        if n == "head" or n == "nose" or n.startswith(("glasses", "bridge", "temple")) or n == "tie_knot" or n == "lapel_pin" or n == "shirt_v":
            _skin(p, rig, {"head" if n not in ("tie_knot", "lapel_pin", "shirt_v") else "chest": 1.0})
        elif n.startswith("tie") and n != "tie_knot":
            _skin(p, rig, {f"tie.0{int(p['tie_i']) + 1}": 1.0})
        elif n.startswith("eye.") or n.startswith("pupil."):
            _skin(p, rig, {f"eye.{n[-1]}": 1.0})
        elif n.startswith("eyelid."):
            _skin(p, rig, {f"eyelid.{n[-1]}": 1.0})
        elif n.startswith("brow."):
            _skin(p, rig, {f"brow.{n[-1]}": 1.0})
        elif n == "torso":
            _skin(p, rig, blend=("hips", "chest", Z_HIP - 0.02, Z_CHEST + 0.14))
        elif n.startswith("shoulder_pad"):
            _skin(p, rig, {f"upper_arm.{n[-1]}": 0.5, "chest": 0.5})
        elif n.startswith("elbow"):
            _skin(p, rig, {f"upper_arm.{n[-1]}": 0.5, f"forearm.{n[-1]}": 0.5})
        elif n.startswith("knee"):
            _skin(p, rig, {f"thigh.{n[-1]}": 0.5, f"shin.{n[-1]}": 0.5})
        elif n.startswith("finger"):
            _skin(p, rig, {f"hand.{n[-1]}": 1.0}); ch.finger = ch.finger or p
        elif n.startswith("shoe"):
            _skin(p, rig, {f"foot.{n[-1]}": 1.0})
        elif n.startswith("thumb"):
            _skin(p, rig, {f"hand.{n[-1]}": 1.0})
        else:
            _skin(p, rig, {n: 1.0})
    for p in rig_mats.values():
        p.matrix_world = p.matrix_world  # keep the authored world transform (applied by the modifier)

    # ---- IK + controls --------------------------------------------------------------
    for s in ("L", "R"):
        for chain, target, pole, want_front in ((f"forearm.{s}", f"hand_ik.{s}", f"elbow_pole.{s}", False),
                                                (f"shin.{s}", f"foot_ik.{s}", f"knee_pole.{s}", True)):
            pb = rig.pose.bones[chain]
            c = pb.constraints.new("IK")
            c.target, c.subtarget = rig, target
            c.pole_target, c.pole_subtarget = rig, pole
            c.chain_count = 2
            pb["r3d_ik"] = c.name
        hand = rig.pose.bones[f"hand.{s}"]          # the hand points where its IK control points
        ch_ = hand.constraints.new("COPY_ROTATION")
        ch_.target, ch_.subtarget = rig, f"hand_ik.{s}"
        ch_.target_space = ch_.owner_space = "WORLD"
        foot = rig.pose.bones[f"foot.{s}"]
        cr = foot.constraints.new("COPY_ROTATION")
        cr.target, cr.subtarget = rig, f"foot_ik.{s}"
    _calibrate_poles(rig)
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION" if pb.name.endswith("_ik") or "pole" in pb.name else "XYZ"
    # control shapes: plain, readable
    for pb in rig.pose.bones:
        if pb.name.endswith("_ik") or "pole" in pb.name:
            pb.custom_shape = _widget(rig)
    return ch


def _widget(rig: bpy.types.Object) -> bpy.types.Object:
    w = bpy.data.objects.get("R3D_widget")
    if w is None:
        bm = bmesh.new()
        bmesh.ops.create_circle(bm, cap_ends=False, radius=0.05, segments=16)
        me = bpy.data.meshes.new("R3D_widget"); bm.to_mesh(me); bm.free()
        w = bpy.data.objects.new("R3D_widget", me)
        bpy.context.collection.objects.link(w)
        w.hide_render = True
    return w


def _calibrate_poles(rig: bpy.types.Object) -> None:
    """Pick each IK pole angle numerically: elbows must bend BACK (+Y), knees FRONT (-Y)."""
    bpy.context.view_layer.update()
    for s in ("L", "R"):
        for chain, target, pole, want_front in ((f"forearm.{s}", f"hand_ik.{s}", f"elbow_pole.{s}", False),
                                                (f"shin.{s}", f"foot_ik.{s}", f"knee_pole.{s}", True)):
            pb = rig.pose.bones[chain]
            c = pb.constraints["IK"]
            ctl = rig.pose.bones[target]
            rest = ctl.bone.head_local.copy()
            # move the target forward so the chain must bend
            set_world_location(ctl, rest + Vector((0, -0.25, 0.0)))
            best, best_y = None, None
            for ang in (-180, -135, -90, -45, 0, 45, 90, 135, 180):
                c.pole_angle = math.radians(ang)
                bpy.context.view_layer.update()
                y = (rig.matrix_world @ pb.head).y
                if best_y is None or (want_front and y < best_y) or (not want_front and y > best_y):
                    best, best_y = ang, y
            c.pole_angle = math.radians(best)
            set_world_location(ctl, rest)
    bpy.context.view_layer.update()


# ---- bone-space helpers (controls are children of root, which never moves) -------------
def set_world_location(pb, world: Vector) -> None:
    """Place a root-child control bone's head at a world position."""
    m = pb.bone.matrix_local.to_3x3()
    pb.location = m.inverted() @ (Vector(world) - pb.bone.head_local)


def get_world_location(pb) -> Vector:
    return pb.bone.head_local + pb.bone.matrix_local.to_3x3() @ pb.location


def set_world_rotation(pb, q: Quaternion) -> None:
    """Rotate a root-child control to a world orientation."""
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = pb.bone.matrix_local.to_quaternion().inverted() @ q


def rest_rotation(pb) -> Quaternion:
    return pb.bone.matrix_local.to_quaternion()


def rot(pb, pitch: float = 0.0, yaw: float = 0.0, side: float = 0.0) -> None:
    """Euler for an UPRIGHT torso bone (local Y = world Z). pitch + leans FORWARD, yaw + turns the
    face toward the character's LEFT (+X), side + tilts the top of the bone toward -X. Degrees."""
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = Euler((math.radians(pitch), math.radians(yaw), math.radians(side)), "XYZ")


def squash(pb, amount: float) -> None:
    """amount < 0 squashes (wider, shorter), > 0 stretches. Applied on the body-wide control; the
    bone axis is world Z, so the bone's local Y carries the vertical scale."""
    v = 1.0 + amount
    k = 1.0 / math.sqrt(max(v, 0.2))
    pb.scale = (k, v, k)


def finger_scale(ch: Character, side: str, amount: float) -> None:
    """amount 0 = relaxed hand, 1 = index finger extended for pointing."""
    for p in ch.parts:
        if p.name.startswith("finger.") and p["side"] == side:
            p.scale = (1.0, 0.35 + 0.65 * amount, 1.0)
