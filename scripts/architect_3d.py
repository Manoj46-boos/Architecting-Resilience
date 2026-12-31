#!/usr/bin/env python3
"""
architect_3d.py — THE ARCHITECT: a rigged 3D stick-man for the Wealth
Resilience film (Blender 4.2+ / 4.5, Cycles CPU, Kaggle-safe, free).

Run headless:
  blender -b --factory-startup --python architect_3d.py -- \
      --out /kaggle/working/frames --width 1920 --height 1080 --samples 48 \
      --fps 30 --start 0 --end 120 [--stride 1] [--font /path/Inter.ttf]

What it builds (all procedural, no external assets):
  * ONE signature character (porcelain head, flat gold cap, glasses, navy
    suit, champagne tie) built from primitives, skinned to a 21-bone rig
    with IK legs and IK arms (feet never slide: planted feet are pinned in
    world space while the hips travel).
  * A 3D set: reflective floor, navy backdrop, acrylic data panel with
    three bars, 3-point light rig (warm key / cool fill / cream rim),
    depth of field, slow camera push.
  * A 4-second performance driven by a tiny beat sheet:
      walk-in -> plant (squash) -> anticipate -> point at the datum
      (overshoot + settle) -> the bar pops on contact -> breathing hold.
  * Animation principles present in code: anticipation, squash & stretch,
    overshoot/settle, follow-through (cap lag, head lag), overlap,
    eased timing (custom bezier handles).

Frames are written as PNG; if ffmpeg exists an MP4 is encoded next to them.
"""
import bpy
import math
import os
import sys
import subprocess
from mathutils import Vector, Euler

# ──────────────────────────────────────────────────────────────────────────────
# args
# ──────────────────────────────────────────────────────────────────────────────
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


def has(name):
    return name in argv


OUT = arg('--out', '/tmp/architect_frames')
W, H = int(arg('--width', 1920)), int(arg('--height', 1080))
SAMPLES = int(arg('--samples', 48))
FPS = int(arg('--fps', 30))
F0, F1 = int(arg('--start', 0)), int(arg('--end', 120))
STRIDE = int(arg('--stride', 1))
FONT = arg('--font', '')
TIMELINE = arg('--timeline', '')   # optional: time the performance to a beat's voice
BEAT_KEY = arg('--beat', '')
ENGINE = arg('--engine', 'CYCLES')
os.makedirs(OUT, exist_ok=True)

# ──────────────────────────────────────────────────────────────────────────────
# palette (the film's "Midnight Reserve" register)
# ──────────────────────────────────────────────────────────────────────────────
C = dict(
    skin=(0.93, 0.89, 0.80, 1),      # porcelain
    suit=(0.08, 0.11, 0.19, 1),      # midnight navy
    shirt=(0.96, 0.95, 0.91, 1),
    tie=(0.80, 0.62, 0.30, 1),       # champagne gold
    cap=(0.85, 0.66, 0.22, 1),       # gold cap
    ink=(0.05, 0.06, 0.08, 1),       # glasses / line work
    floor=(0.05, 0.07, 0.11, 1),
    wall=(0.04, 0.06, 0.11, 1),
    panel=(0.07, 0.10, 0.18, 1),
    gold=(0.85, 0.66, 0.22, 1),
    slate=(0.42, 0.50, 0.66, 1),
    teal=(0.30, 0.78, 0.66, 1),
    copper=(0.80, 0.40, 0.22, 1),
    cream=(0.95, 0.91, 0.82, 1),
)

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)


# ──────────────────────────────────────────────────────────────────────────────
# materials
# ──────────────────────────────────────────────────────────────────────────────
def mat(name, color, rough=0.45, metal=0.0, coat=0.0, emit=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
    if emit > 0:
        bsdf.inputs['Emission Color'].default_value = color
        bsdf.inputs['Emission Strength'].default_value = emit
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED' if hasattr(m, 'surface_render_method') else m.surface_render_method
    return m


M_SKIN = mat('skin', C['skin'], rough=0.55)
M_SUIT = mat('suit', C['suit'], rough=0.6)
M_SHIRT = mat('shirt', C['shirt'], rough=0.7)
M_TIE = mat('tie', C['tie'], rough=0.4)
M_CAP = mat('cap', C['cap'], rough=0.35, metal=0.35, coat=0.3)
M_INK = mat('ink', C['ink'], rough=0.3)
M_FLOOR = mat('floor', C['floor'], rough=0.22, coat=0.5)
M_WALL = mat('wall', C['wall'], rough=0.9)
M_PANEL = mat('panel', C['panel'], rough=0.2, coat=0.8)
M_GOLD = mat('bar_gold', C['gold'], rough=0.3, metal=0.6, emit=0.6)
M_SLATE = mat('bar_slate', C['slate'], rough=0.4, emit=0.15)
M_TEAL = mat('bar_teal', C['teal'], rough=0.4, emit=0.15)
M_TEXT = mat('text', C['cream'], rough=0.5, emit=0.8)
M_RING = mat('ring', C['gold'], rough=0.3, emit=2.5)


# ──────────────────────────────────────────────────────────────────────────────
# helpers
# ──────────────────────────────────────────────────────────────────────────────
def link(o):
    scene.collection.objects.link(o)
    return o


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True


def sphere(name, r, loc, material, seg=32, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    o.data.materials.append(material)
    smooth(o)
    return o


def cyl(name, r, a, b, material, verts=24):
    """Cylinder from point a to point b (world space)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(material)
    smooth(o)
    return o


def box(name, size, loc, material, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 4
    o.data.materials.append(material)
    smooth(o)
    return o


def torus(name, R, r, loc, material, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot,
                                     major_segments=40, minor_segments=12)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(material)
    smooth(o)
    return o


def text(name, body, size, loc, material, rot=(math.pi / 2, 0, 0), align='LEFT', extrude=0.002):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.data.body = body
    o.data.size = size
    o.data.align_x = align
    o.data.extrude = extrude
    if FONT and os.path.exists(FONT):
        o.data.font = bpy.data.fonts.load(FONT)
    o.data.materials.append(material)
    return o


def empty(name, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = 0.08
    e.location = loc
    return link(e)


def aim(o, target):
    """Point an object's -Z (lights/cameras) at a world target."""
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


# ──────────────────────────────────────────────────────────────────────────────
# the rig — bones (character faces +X; lateral = Y; up = Z)
# ──────────────────────────────────────────────────────────────────────────────
BONES = [
    # name, head, tail, parent, connected
    ('root', (0, 0, 0), (0, 0, 0.12), None, False),
    ('hips', (0, 0, 0.92), (0, 0, 1.02), 'root', False),
    ('spine', (0, 0, 1.02), (0, 0, 1.22), 'hips', True),
    ('chest', (0, 0, 1.22), (0, 0, 1.44), 'spine', True),
    ('neck', (0, 0, 1.44), (0, 0, 1.54), 'chest', True),
    ('head', (0, 0, 1.54), (0, 0, 1.84), 'neck', True),
    ('cap', (0, 0, 1.82), (0.14, 0, 1.86), 'head', False),
]
for s, y in (('L', 0.20), ('R', -0.20)):
    BONES += [
        (f'shoulder.{s}', (0, 0.04 if s == 'L' else -0.04, 1.40), (0, y, 1.40), 'chest', False),
        (f'upper_arm.{s}', (0, y, 1.40), (0.03, y, 1.10), f'shoulder.{s}', True),
        (f'forearm.{s}', (0.03, y, 1.10), (0, y, 0.82), f'upper_arm.{s}', True),
        (f'hand.{s}', (0, y, 0.82), (0, y, 0.74), f'forearm.{s}', True),
    ]
for s, y in (('L', 0.10), ('R', -0.10)):
    BONES += [
        (f'thigh.{s}', (0, y, 0.92), (0.03, y, 0.48), 'hips', False),
        (f'shin.{s}', (0.03, y, 0.48), (0, y, 0.08), f'thigh.{s}', True),
        (f'foot.{s}', (0, y, 0.08), (0.18, y, 0.04), f'shin.{s}', True),
    ]

arm_data = bpy.data.armatures.new('ArchitectRig')
rig = bpy.data.objects.new('ArchitectRig', arm_data)
link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name, h, t, parent, connected in BONES:
    b = arm_data.edit_bones.new(name)
    b.head, b.tail = h, t
    b.roll = 0.0
    if parent:
        b.parent = arm_data.edit_bones[parent]
        b.use_connect = connected
bpy.ops.object.mode_set(mode='OBJECT')

B = {b.name: b for b in arm_data.bones}


def skin(obj, bone):
    """Rigid skin: the whole object follows one bone (vertex group weight 1).
    The object transform is baked first so every vertex lives in armature
    space — otherwise the Armature modifier pivots limbs about the wrong point."""
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    vg = obj.vertex_groups.new(name=bone)
    vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = rig
    return obj


def midpoint(bone, t=0.5):
    b = B[bone]
    return b.head_local.lerp(b.tail_local, t)


# ── body parts (rigid segments + sphere joints = a designer-toy mannequin) ───
parts = []
H_CENTER = Vector((0, 0, 1.70))
parts.append(skin(sphere('head', 0.165, H_CENTER, M_SKIN, scale=(0.96, 1.0, 1.06)), 'head'))
# cap: dome + brim (own bone -> follow-through)
parts.append(skin(sphere('cap_dome', 0.17, (0, 0, 1.80), M_CAP, scale=(1.0, 1.0, 0.55)), 'cap'))
parts.append(skin(cyl('cap_brim', 0.085, (0.09, 0, 1.815), (0.21, 0, 1.815), M_CAP), 'cap'))
# glasses
for s, y in (('L', 0.065), ('R', -0.065)):
    parts.append(skin(torus(f'glass_{s}', 0.042, 0.007, (0.155, y, 1.72), M_INK, rot=(0, math.pi / 2, 0)), 'head'))
parts.append(skin(cyl('bridge', 0.006, (0.16, -0.025, 1.72), (0.16, 0.025, 1.72), M_INK), 'head'))
# eyes: two small ink dots behind the lenses
for s, y in (('L', 0.065), ('R', -0.065)):
    parts.append(skin(sphere(f'eye_{s}', 0.012, (0.15, y, 1.715), M_INK, seg=12), 'head'))
parts.append(skin(cyl('neck', 0.05, (0, 0, 1.44), (0, 0, 1.56), M_SKIN), 'neck'))
# torso: chest (vest) and belly (trouser) with a shirt front + tie
parts.append(skin(box('chest', (0.26, 0.36, 0.26), (0, 0, 1.32), M_SUIT, bevel=0.06), 'chest'))
parts.append(skin(box('belly', (0.22, 0.30, 0.22), (0, 0, 1.06), M_SUIT, bevel=0.05), 'spine'))
parts.append(skin(box('shirt', (0.04, 0.14, 0.22), (0.12, 0, 1.32), M_SHIRT, bevel=0.01), 'chest'))
parts.append(skin(box('tie', (0.03, 0.05, 0.20), (0.145, 0, 1.30), M_TIE, bevel=0.008), 'chest'))
parts.append(skin(box('lapel_pin', (0.02, 0.03, 0.03), (0.135, -0.10, 1.36), M_CAP, bevel=0.005), 'chest'))
# arms
for s, y in (('L', 0.20), ('R', -0.20)):
    parts.append(skin(sphere(f'shoulder_pad_{s}', 0.07, (0, y, 1.40), M_SUIT), f'upper_arm.{s}'))
    parts.append(skin(cyl(f'upper_arm_{s}', 0.045, B[f'upper_arm.{s}'].head_local, B[f'upper_arm.{s}'].tail_local, M_SUIT), f'upper_arm.{s}'))
    parts.append(skin(sphere(f'elbow_{s}', 0.045, B[f'forearm.{s}'].head_local, M_SUIT), f'forearm.{s}'))
    parts.append(skin(cyl(f'forearm_{s}', 0.04, B[f'forearm.{s}'].head_local, B[f'forearm.{s}'].tail_local, M_SKIN), f'forearm.{s}'))
    parts.append(skin(sphere(f'hand_{s}', 0.062, (0, y, 0.80), M_SKIN), f'hand.{s}'))
# legs
for s, y in (('L', 0.10), ('R', -0.10)):
    parts.append(skin(cyl(f'thigh_{s}', 0.065, B[f'thigh.{s}'].head_local, B[f'thigh.{s}'].tail_local, M_SUIT), f'thigh.{s}'))
    parts.append(skin(sphere(f'knee_{s}', 0.06, B[f'shin.{s}'].head_local, M_SUIT), f'shin.{s}'))
    parts.append(skin(cyl(f'shin_{s}', 0.055, B[f'shin.{s}'].head_local, B[f'shin.{s}'].tail_local, M_SUIT), f'shin.{s}'))
    parts.append(skin(sphere(f'shoe_{s}', 0.07, (0.06, y, 0.05), M_INK, scale=(1.6, 1.0, 0.7)), f'foot.{s}'))

# ── IK: legs and arms are driven by world-space target empties ───────────────
IK = {}
POLE_ANGLE_LEG = float(arg('--pole-leg', '0'))
POLE_ANGLE_ARM = float(arg('--pole-arm', str(math.pi)))
POLES = []
for s in ('L', 'R'):
    yl = 0.11 if s == 'L' else -0.11
    ya = 0.20 if s == 'L' else -0.20
    foot = empty(f'foot_ik.{s}', (0, yl, 0.08))
    hand = empty(f'hand_ik.{s}', (0, ya, 0.82))
    # pole targets fix the bend direction: knees forward (+X), elbows down/out
    knee = empty(f'knee_pole.{s}', (1.5, yl, 0.5))
    elbow = empty(f'elbow_pole.{s}', (-0.6, ya * 2.0, 0.95))
    POLES += [knee, elbow]
    IK[f'foot.{s}'], IK[f'hand.{s}'] = foot, hand
    c = rig.pose.bones[f'shin.{s}'].constraints.new('IK')
    c.target, c.chain_count = foot, 2
    c.pole_target, c.pole_angle = knee, POLE_ANGLE_LEG
    c = rig.pose.bones[f'forearm.{s}'].constraints.new('IK')
    c.target, c.chain_count = hand, 2
    c.pole_target, c.pole_angle = elbow, POLE_ANGLE_ARM
    # the foot/hand bones sit outside the IK chain: copy the target's rotation
    c = rig.pose.bones[f'foot.{s}'].constraints.new('COPY_ROTATION')
    c.target, c.target_space, c.owner_space = foot, 'WORLD', 'WORLD'
    c = rig.pose.bones[f'hand.{s}'].constraints.new('COPY_ROTATION')
    c.target, c.target_space, c.owner_space = hand, 'WORLD', 'WORLD'

PX, PY = 1.55, 0.0   # the data panel's x (bars sit just in front of it) and y centre
# the datum: the top of the gold bar the Architect points at
DATUM = empty('datum', (PX - 0.03, -0.02, 1.12))
gaze = empty('gaze', tuple(DATUM.location))

# ──────────────────────────────────────────────────────────────────────────────
# the set: floor, backdrop, data panel (3D bars + labels)
# ──────────────────────────────────────────────────────────────────────────────
floor = box('floor', (12, 12, 0.02), (0, 0, -0.01), M_FLOOR)
wall = box('wall', (14, 0.05, 6), (0, 3.5, 3), M_WALL)
for i, x in enumerate((-3.2, -1.6, 0.0, 1.6, 3.2)):
    box(f'pillar_{i}', (0.16, 0.3, 3.2), (x, 3.3, 1.6), M_PANEL, bevel=0.02)

panel = box('panel', (0.08, 1.5, 1.25), (PX, PY, 0.95), M_PANEL, bevel=0.03)
text('panel_title', 'WHAT THE CHART LEAVES OUT', 0.052, (PX - 0.045, PY + 0.64, 1.44), M_TEXT, rot=(math.pi / 2, 0, -math.pi / 2), align='RIGHT')
BARS = [  # label, value(0-1), material, y
    ('CUSTODY', 0.42, M_SLATE, 0.42),
    ('JURISDICTION', 0.78, M_GOLD, 0.0),
    ('LIQUIDITY', 0.55, M_TEAL, -0.42),
]
bars = []
for label, v, m, y in BARS:
    b = box(f'bar_{label}', (0.06, 0.26, 1.0), (PX - 0.07, PY + y, 0.0), m, bevel=0.012)
    # pivot at the base: scale Z grows the bar upward
    b.data.transform(__import__('mathutils').Matrix.Translation((0, 0, 0.5)))
    b.location.z = 0.36
    bars.append((b, v))
    text(f'lbl_{label}', label, 0.05, (PX - 0.045, PY + y, 0.26), M_TEXT, rot=(math.pi / 2, 0, -math.pi / 2), align='CENTER')
    text(f'val_{label}', f'{int(round(v * 100))}%', 0.085, (PX - 0.045, PY + y, 0.36 + v + 0.09), M_TEXT, rot=(math.pi / 2, 0, -math.pi / 2), align='CENTER')
box('panel_base', (0.14, 1.5, 0.04), (PX, PY, 0.34), M_GOLD)
ring = torus('contact_ring', 0.09, 0.008, (PX - 0.12, 0.0, 1.12), M_RING, rot=(0, math.pi / 2, 0))
ring.scale = (0.01, 0.01, 0.01)

# ── lights: 3-point (warm key UL, cool fill R, cream rim back) ───────────────
def light(name, kind, loc, energy, color, size=1.0, target=(0, 0, 1.0)):
    d = bpy.data.lights.new(name, kind)
    d.energy, d.color = energy, color
    if kind == 'AREA':
        d.size = size
    o = bpy.data.objects.new(name, d)
    o.location = loc
    link(o)
    aim(o, target)
    return o


light('key', 'AREA', (-2.4, -3.0, 3.0), 420, (1.0, 0.90, 0.76), size=1.6)
light('fill', 'AREA', (2.6, -3.2, 1.6), 110, (0.62, 0.74, 1.0), size=2.0)
light('rim', 'SPOT', (1.2, 2.6, 2.8), 650, (1.0, 0.95, 0.86))
light('panel_light', 'AREA', (0.9, -1.2, 2.2), 60, (0.9, 0.95, 1.0), size=0.8, target=(PX, PY, 0.9))
world = bpy.data.worlds.new('world')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.018, 0.04, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0

# ── camera: 50mm, 3/4 front, depth of field, slow push ───────────────────────
cam_d = bpy.data.cameras.new('cam')
cam_d.lens = 40
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 2.8
focus = empty('focus', (0, 0, 1.25))
cam_d.dof.focus_object = focus
cam = bpy.data.objects.new('cam', cam_d)
link(cam)
scene.camera = cam
CAM_A, CAM_T = Vector((-2.2, -6.0, 1.75)), Vector((1.0, 0.0, 0.98))
CAM_B = Vector((-1.5, -5.3, 1.6))

# ──────────────────────────────────────────────────────────────────────────────
# animation helpers
# ──────────────────────────────────────────────────────────────────────────────
def ease_io(t):
    return t * t * (3 - 2 * t)


def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_in(t):
    return t ** 3


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return Vector(a).lerp(Vector(b), t)


def set_interp(obj, kind='BEZIER', easing='AUTO'):
    ad = obj.animation_data
    if not ad or not ad.action:
        return
    for fc in ad.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = kind
            kp.easing = easing


# ── the beat sheet (seconds) ─────────────────────────────────────────────────
# Default: a self-contained 4-second performance. With --timeline/--beat the
# contact is placed on the first content word of the beat's narration.
T_WALK0, T_WALK1 = 0.0, 1.6        # walk to the mark
T_HIT = 2.70                        # fingertip reaches the datum (bar pops)
if TIMELINE and BEAT_KEY:
    import json
    tl = json.load(open(TIMELINE))
    beat = next(b for b in tl['beats'] if b['sceneKey'] == BEAT_KEY)
    dur = (beat['endMs'] - beat['startMs']) / 1000
    F0, F1 = 0, int(round(dur * FPS)) - 1
    T_WALK1 = min(1.6, max(0.9, (beat['speakStartMs'] - beat['startMs']) / 1000 + 0.9))
    content = [w for s_ in beat['sentences'] for w in s_['words'] if len(w['w']) >= 5]
    first = (content[0]['t'] - beat['startMs']) / 1000 if content else T_WALK1 + 1.2
    T_HIT = max(T_WALK1 + 0.75, min(first, dur - 0.6))
    print(f'[architect_3d] beat {BEAT_KEY}: {dur:.2f}s, walk {T_WALK1:.2f}s, contact at {T_HIT:.2f}s')
T_PLANT = T_WALK1                   # last foot lands -> squash
T_ANT0, T_ANT1 = T_HIT - 0.75, T_HIT - 0.30   # wind-up (hand back, torso coils)
T_OVER = T_HIT + 0.10                           # overshoot peak
T_SETTLE = T_HIT + 0.45                         # settled
T_END = F1 / FPS
X0, X1 = -1.0, 1.0                   # walk from x=-1 to the mark next to the panel
STEP_LEN = 0.5                       # metres per step
N_STEPS = max(2, round((X1 - X0) / STEP_LEN))   # 4 steps, L R L R
HIP_H = 0.90                         # standing (soft knees)
HIP_H_WALK = 0.875                   # walking: knees bent so the leg can reach


def walk_x(t):
    """Hips travel: smooth ends give weight at the start and the stop."""
    if t <= T_WALK0:
        return X0
    if t >= T_WALK1:
        return X_HIPS_END
    u = (t - T_WALK0) / (T_WALK1 - T_WALK0)
    return lerp(X0, X_HIPS_END, ease_io(u) * 0.35 + u * 0.65)


STEP_DUR = (T_WALK1 - T_WALK0) / N_STEPS
SWING = 0.45 * STEP_DUR              # swing phase before each landing
# landing events per foot: (land time, x). Planted feet are pinned in world
# space between swings, so the feet never slide while the hips travel.
LANDINGS = {'L': [], 'R': []}
for k in range(N_STEPS):
    side = 'L' if k % 2 == 0 else 'R'
    LANDINGS[side].append((T_WALK0 + (k + 1) * STEP_DUR, X0 + (k + 1) * (X1 - X0) / N_STEPS))
# the stop: the trailing foot closes next to the lead foot
_trail = 'L' if N_STEPS % 2 == 0 else 'R'
_lead = 'R' if _trail == 'L' else 'L'
LANDINGS[_trail].append((T_WALK1 + 0.28, LANDINGS[_lead][-1][1] - 0.22))
START_X = {'L': X0 + 0.11, 'R': X0 - 0.11}
X_HIPS_END = X1 - 0.11           # hips settle between the feet
YAW_WALK = 0.0                    # facing +X while walking
YAW_PRESENT = math.radians(-48)   # then turns toward the camera (-Y side)


def body_yaw(t):
    if t <= T_PLANT:
        return YAW_WALK
    u = min(1.0, (t - T_PLANT) / 0.55)
    return lerp(YAW_WALK, YAW_PRESENT, ease_io(u) + 0.12 * math.sin(u * math.pi) * (1 - u))


def rig_point(t, local):
    """A point given in the body's local frame (origin at the hips' x) -> world."""
    yaw = body_yaw(t)
    x, y, z = local
    return Vector((hx_of(t) + x * math.cos(yaw) - y * math.sin(yaw),
                   x * math.sin(yaw) + y * math.cos(yaw), z))


def hx_of(t):
    return walk_x(t)


def foot_pos(side, t):
    """World position + toe roll of a foot. Planted = pinned; swing = eased arc."""
    y = 0.11 if side == 'L' else -0.11
    events = LANDINGS[side]
    prev_x, prev_t = START_X[side], -1.0
    for t_land, x_land in events:
        t_swing = t_land - SWING
        if t < t_swing:
            return Vector((prev_x, y, 0.08)), 0.0
        if t < t_land:
            s = (t - t_swing) / SWING
            lift = math.sin(s * math.pi) * 0.11
            # toe-off roll early, heel-down late
            roll = math.sin(s * math.pi) * 0.35 * (1 - s) - 0.25 * max(0.0, s - 0.75) / 0.25 * 0.3
            return Vector((lerp(prev_x, x_land, ease_io(s)), y, 0.08 + lift)), roll
        prev_x, prev_t = x_land, t_land
    return Vector((prev_x, y, 0.08)), 0.0


def pose_rot(bone, xyz, frame):
    pb = rig.pose.bones[bone]
    pb.rotation_mode = 'XYZ'
    pb.rotation_euler = Euler(xyz, 'XYZ')
    pb.keyframe_insert('rotation_euler', frame=frame)


def pose_scale(bone, s, frame):
    pb = rig.pose.bones[bone]
    pb.scale = s
    pb.keyframe_insert('scale', frame=frame)


def key_loc(o, loc, frame):
    o.location = loc
    o.keyframe_insert('location', frame=frame)


def key_rot(o, rot, frame):
    o.rotation_euler = rot
    o.keyframe_insert('rotation_euler', frame=frame)


# ── bake the performance per frame ───────────────────────────────────────────
rest_hips = B['hips'].head_local.copy()
for f in range(F0, F1 + 1):
    t = f / FPS
    fr = f + 1  # blender frames are 1-based
    hx = walk_x(t)
    # hips: bob (lowest at contact, highest at mid-stance) + yaw/tilt; the
    # counter-rotation of the chest and the level head are the overlap
    walking = T_WALK0 < t < T_WALK1
    step_dur = (T_WALK1 - T_WALK0) / max(1, round((X1 - X0) / STEP_LEN))
    ph = ((t - T_WALK0) / step_dur) * math.pi  # one full bob per step
    bob = -0.02 * abs(math.sin(ph)) if walking else 0.0
    # landing squash at T_PLANT: damped oscillation of the spine scale
    d = t - T_PLANT
    squash = 0.0
    if d >= 0:
        squash = math.exp(-d * 7.0) * math.sin(d * 26.0) * 0.08
    breathe = 0.012 * math.sin(t * 2 * math.pi * 0.22) if t > T_SETTLE else 0.0
    base_h = HIP_H_WALK if walking else HIP_H
    hips_z = base_h + bob + (0.045 * math.exp(-d * 6.0) if d >= 0 else 0.0) - (0.03 * math.exp(-((t - T_ANT0) ** 2) / 0.02) if t > T_ANT0 else 0)
    # the hips travel is applied to the rig OBJECT (world space), while the
    # foot/hand IK targets are world-space empties -> planted feet stay pinned
    rig.location = Vector((hx, 0, hips_z - HIP_H))
    rig.keyframe_insert('location', frame=fr)
    rig.rotation_euler = (0, 0, body_yaw(t))
    rig.keyframe_insert('rotation_euler', frame=fr)
    for pl in POLES:
        key_loc(pl, rig_point(t, ((1.5, 0.11 if '.L' in pl.name else -0.11, 0.5) if 'knee' in pl.name else (-0.6, (0.20 if '.L' in pl.name else -0.20) * 2.0, 0.95))), fr)
    yaw = math.radians(7) * math.sin(ph) if walking else 0.0
    tilt = math.radians(4) * math.sin(ph) if walking else 0.0
    pose_rot('hips', (0, tilt, yaw), fr)
    pose_rot('spine', (math.radians(-3), -tilt * 0.6, -yaw * 0.5), fr)
    pose_rot('chest', (math.radians(-2), -tilt * 0.4, -yaw * 0.5), fr)
    # squash & stretch on the torso: landing -> 1+s,1+s,1-s then rebound
    s = squash
    pose_scale('chest', (1 - s, 1 - s, 1 + s * 1.2 + breathe), fr)

    # feet (IK targets in world space)
    for side in ('L', 'R'):
        p, toe = foot_pos(side, t)
        key_loc(IK[f'foot.{side}'], p, fr)
        key_rot(IK[f'foot.{side}'], (0, -toe, 0), fr)

    # other hand: relaxed swing opposite to the legs, then rests at the hip
    swing = math.radians(18) * math.sin(ph) if walking else 0.0
    key_loc(IK['hand.L'], rig_point(t, (0.10 + 0.22 * math.sin(swing), 0.24, 0.84 + 0.03 * math.cos(swing))), fr)

    # pointing hand (the camera-side arm): swings while walking, wind-up,
    # thrust to the datum with overshoot, then settles with a residual swing
    hand = None
    if t < T_ANT0:
        hand = rig_point(t, (0.10 - 0.22 * math.sin(swing), -0.24, 0.84 + 0.03 * math.cos(swing)))
    elif t < T_ANT1:
        u = ease_io((t - T_ANT0) / (T_ANT1 - T_ANT0))
        hand = vlerp(rig_point(t, (0.10, -0.24, 0.84)), rig_point(t, (-0.16, -0.30, 0.80)), u)
    elif t < T_HIT:
        u = ease_out((t - T_ANT1) / (T_HIT - T_ANT1))
        hand = vlerp(rig_point(t, (-0.16, -0.30, 0.80)), DATUM.location + Vector((-0.07, 0.0, 0.0)), u)
    elif t < T_OVER:
        u = (t - T_HIT) / (T_OVER - T_HIT)
        hand = vlerp(DATUM.location + Vector((-0.07, 0.0, 0.0)), DATUM.location + Vector((-0.04, 0.0, 0.025)), u)
    else:
        d2 = t - T_OVER
        # damped settle: a small residual swing that decays
        hand = DATUM.location + Vector((-0.07 + 0.03 * math.exp(-d2 * 9.0) * math.cos(d2 * 18.0),
                                        0.0, 0.025 * math.exp(-d2 * 9.0) * math.cos(d2 * 18.0)))
    key_loc(IK['hand.R'], hand, fr)
    key_rot(IK['hand.R'], (0, math.radians(-20), 0), fr)

    # torso coil during the wind-up, release into the point
    if T_ANT0 <= t < T_HIT:
        u = ease_io((t - T_ANT0) / (T_HIT - T_ANT0))
        pose_rot('chest', (math.radians(-2 - 4 * u), math.radians(-22 * u * u), math.radians(-10 * u)), fr)
    elif t >= T_HIT:
        d2 = t - T_HIT
        k = math.exp(-d2 * 8.0) * math.cos(d2 * 16.0)
        pose_rot('chest', (math.radians(-2), math.radians(-22 + 3 * k), math.radians(6 + 4 * k)), fr)

    # head: leads the hand to the datum by 4 frames, with a lagging settle
    if t < T_ANT0 - 4 / FPS:
        hrot = (0, 0, 0)
    else:
        d2 = t - (T_ANT0 - 4 / FPS)
        k = 1 - math.exp(-d2 * 10.0) * math.cos(d2 * 20.0)
        target = Vector((1.4, 0.0, 1.05))
        dx, dz = target.x - hx, target.z - 1.70
        yaw_t = -math.atan2(target.y, dx) * 0.0  # facing +X already; small yaw toward the datum
        pitch_t = -math.atan2(dz, abs(dx)) * 0.6
        hrot = (pitch_t * k * 0.8, 0, math.radians(-12) * k)
    pose_rot('neck', (hrot[0] * 0.5, 0, hrot[2] * 0.4), fr)
    pose_rot('head', (hrot[0] * 0.5, 0, hrot[2] * 0.6), fr)
    # cap follow-through: lags the head by 3 frames and overshoots a little
    if t < T_ANT0 - 1 / FPS:
        cap_rot = (0, 0, 0)
    else:
        d2 = max(0.0, t - (T_ANT0 - 1 / FPS))
        k = 1 - math.exp(-d2 * 9.0) * math.cos(d2 * 22.0)
        cap_rot = (hrot[0] * 0.25 * (1.25 - 0.25 * k), 0, hrot[2] * 0.2 * (1.3 - 0.3 * k))
    pose_rot('cap', cap_rot, fr)

# ── the datum pops on contact: elastic scale of the gold bar + the ring ──────
hit = int(T_HIT * FPS) + 1
for b, v in bars:
    # flat until the fingertip lands, then an elastic pop: overshoot, dip, settle
    for fr_, sc in ((1, 0.001), (hit - 1, 0.001), (hit + 4, v * 1.10), (hit + 10, v * 0.97), (hit + 18, v)):
        b.scale = (1, 1, sc)
        b.keyframe_insert('scale', frame=fr_)
    set_interp(b)
hit = int(T_HIT * FPS) + 1
hit = int(T_HIT * FPS) + 1
for fr_, sc in ((1, 0.001), (hit - 1, 0.001), (hit, 0.001), (hit + 4, 2.2), (hit + 10, 3.4)):
    ring.scale = (sc, sc, sc)
    ring.keyframe_insert('scale', frame=fr_)
    ring.hide_render = fr_ < hit
    ring.keyframe_insert('hide_render', frame=fr_)
set_interp(ring)

# ── camera: slow push + rack focus from the walk to the datum ────────────────
key_loc(cam, CAM_A, 1)
key_loc(cam, CAM_B, F1 + 1)
aim(cam, CAM_T)
key_rot(cam, cam.rotation_euler, 1)
aim(cam, CAM_T + Vector((0.3, 0, 0.05)))
key_rot(cam, cam.rotation_euler, F1 + 1)
set_interp(cam)
key_loc(focus, (X1 + 0.6, 0, 1.1), 1)
key_loc(focus, (1.2, 0, 1.0), F1 + 1)
set_interp(focus)
for o in (rig, *[IK[k] for k in IK], DATUM, gaze):
    set_interp(o)

# ──────────────────────────────────────────────────────────────────────────────
# render
# ──────────────────────────────────────────────────────────────────────────────
scene.render.engine = ENGINE
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.05
scene.cycles.use_denoising = True
scene.cycles.device = 'CPU'
scene.cycles.max_bounces = 6
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

frames = list(range(F0, F1 + 1, STRIDE))
if frames[-1] != F1:
    frames.append(F1)
for f in frames:
    scene.frame_set(f + 1)
    scene.render.filepath = os.path.join(OUT, f'f{f:04d}.png')
    bpy.ops.render.render(write_still=True)
print(f'[architect_3d] wrote {len(frames)} frames to {OUT}')

if STRIDE == 1 and F0 == 0 and not has('--no-encode'):
    mp4 = os.path.join(os.path.dirname(OUT.rstrip('/')), os.path.basename(OUT.rstrip('/')) + '.mp4')
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-start_number', '0', '-i', os.path.join(OUT, 'f%04d.png'),
                        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', mp4], check=False)
    print(f'[architect_3d] encoded {mp4}' if r.returncode == 0 and os.path.exists(mp4)
          else f'[architect_3d] ENCODE FAILED (ffmpeg exit {r.returncode})')
