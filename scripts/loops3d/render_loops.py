#!/usr/bin/env python3
"""
render_loops.py — the generator for public/loops3d/ (UP-3's loop library).

This is the script stickman3d.ts references ("scripts/loops3d/render_loops.py,
Cycles CPU, transparent film — Kaggle-safe"); it was missing from the repo,
which made the 3D subject unmaintainable. It renders the six signature loops
(walk, present, point, think, shock, wave) of THE ARCHITECT from primitives,
with the film's own palette and a 3-point light rig, as RGBA PNGs at
640x800 (downscaled to 512x640 by --publish), transparent film.

Run (Kaggle CPU or any box with Blender 4.x):
  blender -b --factory-startup --python scripts/loops3d/render_loops.py -- \
      --out public/loops3d --loops walk,point --samples 24 --publish

  --samples 24 + OIDN denoise is the shipped look; on CPU budget use 12.
  --publish writes the 512x640 frames the engine loads (f0000.png...) and
  refreshes manifest.json. Full six-loop render: ~25 min on 2 CPU cores.
"""
import bpy
import math
import os
import sys
import json

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(n, d):
    return argv[argv.index(n) + 1] if n in argv else d


OUT = arg('--out', 'public/loops3d')
LOOPS = arg('--loops', 'walk,present,point,think,shock,wave').split(',')
SAMPLES = int(arg('--samples', 24))
PUBLISH = '--publish' in argv
FPS = 24
RW, RH = 640, 800   # render size; published frames are 512x640

C = dict(skin=(0.93, 0.89, 0.80, 1), suit=(0.10, 0.14, 0.24, 1), tie=(0.80, 0.62, 0.30, 1),
         cap=(0.85, 0.66, 0.22, 1), ink=(0.05, 0.06, 0.08, 1), shirt=(0.96, 0.95, 0.91, 1))

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def mat(name, color, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


def link(o):
    scene.collection.objects.link(o)
    return o


def sph(n, r, loc, m, sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=loc)
    o = bpy.context.object; o.name = n; o.scale = sc
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o


def cap(n, r, a, b, m):
    from mathutils import Vector
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=r, depth=d.length, location=(a + b) / 2)
    o = bpy.context.object; o.name = n
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o


M_SKIN, M_SUIT, M_TIE = mat('skin', C['skin'], 0.55), mat('suit', C['suit'], 0.6), mat('tie', C['tie'], 0.4)
M_CAP = mat('cap', C['cap'], 0.35, 0.35)
M_INK = mat('ink', C['ink'], 0.3)

# ── the character: parented primitives, posed per frame by direct transforms ──
# (a bake-to-loops generator does not need a rig — each frame writes the pose)
root = link(bpy.data.objects.new('root', None))
from mathutils import Euler, Matrix
# the shipped loops face the CAMERA: the pose plane (character faces +X)
# is yawed -90 deg so the figure fronts the lens like the shipped set
root.rotation_euler = Euler((0, 0, -math.pi / 2), 'XYZ')
parts = {}
HIP = 0.92


def build():
    p = {}
    p['head'] = sph('head', 0.155, (0, 0, 1.70), M_SKIN, (0.96, 1, 1.06))
    p['capdome'] = sph('capdome', 0.16, (0, 0, 1.80), M_CAP, (1, 1, 0.55))
    cap('brim', 0.08, (0.07, 0, 1.815), (0.20, 0, 1.815), M_CAP)
    p['torso'] = cap('torso', 0.135, (0, 0, 1.06), (0, 0, 1.44), M_SUIT)
    p['tie'] = cap('tie', 0.045, (0.10, 0, 1.44), (0.13, 0, 1.24), M_TIE)
    for s, y in (('L', 0.20), ('R', -0.20)):
        p[f'uarm{s}'] = cap(f'uarm{s}', 0.048, (0, y, 1.40), (0, y, 1.12), M_SUIT)
        p[f'farm{s}'] = cap(f'farm{s}', 0.042, (0, y, 1.12), (0, y, 0.86), M_SKIN)
        p[f'hand{s}'] = sph(f'hand{s}', 0.055, (0, y, 0.84), M_SKIN)
        p[f'thigh{s}'] = cap(f'thigh{s}', 0.062, (0, y, 0.92), (0, y, 0.50), M_SUIT)
        p[f'shin{s}'] = cap(f'shin{s}', 0.052, (0, y, 0.50), (0, y, 0.08), M_SUIT)
        p[f'foot{s}'] = sph(f'foot{s}', 0.062, (0.06, y, 0.05), M_INK, (1.6, 1, 0.7))
    for o in p.values():
        o.parent = root
    return p


P = build()

# ── set: nothing but a key/fill/rim — the loops ship with transparent film ────
def light(name, kind, loc, e, col, size=1.0, aim_at=(0, 0, 1.0)):
    from mathutils import Vector
    d = bpy.data.lights.new(name, kind); d.energy, d.color = e, col
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new(name, d); o.location = loc; link(o)
    v = Vector(aim_at) - o.location
    o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
    return o


light('key', 'AREA', (-2.4, -3.0, 3.0), 420, (1.0, 0.90, 0.76), 1.6)
light('fill', 'AREA', (2.6, -3.2, 1.6), 110, (0.62, 0.74, 1.0), 2.0)
light('rim', 'SPOT', (1.2, 2.6, 2.8), 650, (1.0, 0.95, 0.86))
w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0

cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 55
cam = bpy.data.objects.new('cam', cam_d); link(cam); scene.camera = cam
cam.location = (0, -4.6, 1.02)
cam.rotation_euler = (math.radians(90 - 6), 0, 0)

scene.render.engine = 'CYCLES'
scene.render.resolution_x, scene.render.resolution_y = RW, RH
scene.render.fps = FPS
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = True
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.device = 'CPU'
scene.view_settings.view_transform = 'Standard'

N = 24


def place(o, loc, rot=(0, 0, 0), scale=None):
    from mathutils import Euler, Matrix
    o.matrix_world = Matrix.Translation(loc) @ Euler(rot, 'XYZ').to_matrix().to_4x4() @ (
        Matrix.Diagonal(scale).to_4x4() if scale else Matrix.Identity(4))


def pose_frame(loop, f):
    """Write one pose. f in [0, N). Character faces +X (the engine mirrors)."""
    t = f / N * 2 * math.pi
    # hips bob + slight yaw; the head keeps level (overlap)
    root.matrix_world = Matrix.Translation((0, -0.035 * abs(math.sin(t)), 0)) @ Euler((0, 0, -math.pi / 2), 'XYZ').to_matrix().to_4x4()
    place(P['head'], (0, 0, 1.70 + 0.02 * math.sin(t + math.pi)))
    place(P['capdome'], (0, 0, 1.80 + 0.02 * math.sin(t + math.pi)))
    # legs: a walk scissor (phase-offset per side); other loops hold stance
    sw = math.sin(t) if loop == 'walk' else 0.0
    liftL = max(0.0, math.sin(t)) * 0.14 if loop == 'walk' else 0.0
    liftR = max(0.0, -math.sin(t)) * 0.14 if loop == 'walk' else 0.0
    for s, ph, lift, swp in (('L', 0.0, liftL, sw), ('R', math.pi, liftR, -sw)):
        y = 0.11 if s == 'L' else -0.11
        place(P[f'thigh{s}'], (0.16 * swp, y, 0.92 - (HIP - 0.92) - lift / 2), (0, -0.5 * swp, 0))
        place(P[f'shin{s}'], (0.16 * swp + 0.06 * swp, y, 0.50 - lift / 2), (0, 0.45 * swp, 0))
        place(P[f'foot{s}'], (0.06 + 0.16 * swp, y, 0.05 + lift))
    # arms: loop-dependent gesture
    for s, y, sgn in (('L', 0.20, 1), ('R', -0.20, -1)):
        if loop == 'walk':
            a = math.sin(t + (0 if s == 'L' else math.pi)) * 0.5
            place(P[f'uarm{s}'], (0.10 * a, y, 1.40), (0, a, 0))
            place(P[f'farm{s}'], (0.10 * a + 0.02, y, 1.12), (0, -a * 0.4, 0))
            place(P[f'hand{s}'], (0.10 * a + 0.04, y, 0.86))
        elif loop in ('present', 'point') and s == 'L':
            ext = 1.0 if loop == 'point' else 0.72
            z = 1.40 - 0.06 * math.sin(t * 2) * (0.3 if loop == 'present' else 0.0)
            place(P[f'uarm{0}'.replace('0', s)], (0.16 * ext, y - 0.02, z), (0, -1.35 * ext, 0))
            place(P[f'farm{s}'], (0.16 * ext + 0.13 * ext, y - 0.02, z - 0.02), (0, -0.1, 0))
            place(P[f'hand{s}'], (0.16 * ext + 0.26 * ext, y - 0.02, z - 0.03))
        elif loop == 'think' and s == 'L':
            place(P[f'uarm{s}'], (0.10, y - 0.05, 1.40), (0, -0.9, 0))
            place(P[f'farm{s}'], (0.16, y - 0.10, 1.16), (0, -1.9, 0))
            place(P[f'hand{s}'], (0.10, y - 0.12, 1.48))
        elif loop == 'shock':
            spread = 0.9 + 0.25 * math.sin(t * 2)
            place(P[f'uarm{s}'], (0.02, y * 1.35, 1.42), (0, -1.5 * sgn * spread, 0))
            place(P[f'farm{s}'], (0.02, y * 1.7, 1.22), (0, -0.4, 0))
            place(P[f'hand{s}'], (0.02, y * 1.9, 1.10))
        elif loop == 'wave' and s == 'R':
            place(P[f'uarm{s}'], (0.02, y * 1.4, 1.42), (0, -2.6, 0))
            place(P[f'farm{s}'], (0.02, y * 1.8, 1.56), (0, -0.4 + 0.35 * math.sin(t * 2), 0))
            place(P[f'hand{s}'], (0.02, y * 2.0, 1.66 + 0.02 * math.sin(t * 2)))
        else:  # relaxed stance arm
            place(P[f'uarm{s}'], (0.0, y, 1.40), (0, -0.12, 0))
            place(P[f'farm{s}'], (0.02, y, 1.12), (0, -0.1, 0))
            place(P[f'hand{s}'], (0.03, y, 0.86))


frames_spec = {'walk': N, 'present': N, 'point': N, 'think': N, 'shock': 18, 'wave': N}
rendered = {}
for loop in LOOPS:
    loop = loop.strip()
    n = frames_spec.get(loop, N)
    d = os.path.join(OUT, loop)
    os.makedirs(d, exist_ok=True)
    for f in range(n):
        pose_frame(loop, f)
        scene.frame_set(f + 1)
        scene.render.filepath = os.path.join(d, f'_raw_{f:04d}.png')
        bpy.ops.render.render(write_still=True)
    rendered[loop] = n
    print(f'[loops3d] rendered {loop}: {n} frames @ {RW}x{RH}')

if PUBLISH:
    try:
        from PIL import Image
        has_pil = True
    except Exception:
        has_pil = False
    for loop, n in rendered.items():
        d = os.path.join(OUT, loop)
        for f in range(n):
            src = os.path.join(d, f'_raw_{f:04d}.png')
            dst = os.path.join(d, f'f{f:04d}.png')
            if has_pil:
                im = Image.open(src).resize((512, 640), Image.LANCZOS)
                im.save(dst)
                os.remove(src)
            else:
                os.replace(src, dst)  # no PIL: publish at the render size
        # clear stale frames beyond the loop length
        for f in range(n, 40):
            stale = os.path.join(d, f'f{f:04d}.png')
            if os.path.exists(stale):
                os.remove(stale)
    man = os.path.join(OUT, 'manifest.json')
    loops = [{'name': k, 'frames': v} for k, v in rendered.items()]
    if os.path.exists(man):
        old = json.load(open(man))
        keep = {l['name']: l for l in old.get('loops', []) if l['name'] not in rendered}
        loops = list(keep.values()) + loops
    json.dump({'loops': sorted(loops, key=lambda l: l['name'])}, open(man, 'w'), indent=1)
    print(f'[loops3d] published 512x640 frames + manifest.json ({len(loops)} loops)')
