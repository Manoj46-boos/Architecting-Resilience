"""Resilience 3D - data objects the character can touch.

Every datum (bar, stat, label) is a real 3D object standing on the stage floor and
exposes a world-space `anchor` the animator aims hands, eyes and cameras at.
Growth / count-up are baked as keyframes from one easing function so a bar, its
value and the character's tap all land on the same frame.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field

import bmesh
import bpy
from mathutils import Vector

from style import TYPE, material

EASE = {"out": lambda u: 1 - (1 - u) ** 3,
        "in": lambda u: u ** 3,
        "inout": lambda u: 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2,
        "back": lambda u: 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2}


def ease(name: str, u: float) -> float:
    u = max(0.0, min(1.0, u))
    return EASE[name](u)


def text3d(name: str, body: str, size: float, color: str, *, emission: float = 1.2, extrude: float = 0.008,
           align: str = "CENTER", font=None) -> bpy.types.Object:
    cu = bpy.data.curves.new(name, type="FONT")
    cu.body = body; cu.size = size; cu.extrude = extrude; cu.align_x = align; cu.align_y = "CENTER"
    if font is not None:
        cu.font = font
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material(f"text_{color}", color, roughness=0.5, emission=emission))
    ob.rotation_euler = (math.pi / 2, 0, 0)          # face the audience (-Y)
    return ob


def _bevel(ob: bpy.types.Object, width: float = 0.02) -> None:
    m = ob.modifiers.new("Bevel", "BEVEL"); m.width = width; m.segments = 3
    m.limit_method = "ANGLE"


@dataclass
class Bar:
    """A 3D bar on the floor. grow(frame0, frames) bakes scale + value count-up."""
    x: float
    h: float
    color: str
    label: str
    value: float
    fmt: str = "{:.0f}%"
    w: float = 0.5
    y: float = 0.6
    bar: bpy.types.Object = field(init=False)
    value_ob: bpy.types.Object = field(init=False)
    label_ob: bpy.types.Object = field(init=False)

    def __post_init__(self):
        self.bar = _box(f"bar_{self.label}", Vector((self.x, self.y, 0)), Vector((self.w, self.w, 1.0)), material(f"bar_{self.color}", self.color, roughness=0.3, metallic=0.35), 0.025)
        # origin at the bottom so scale z grows upward
        self.bar.location = (self.x, self.y, 0)
        self.value_ob = text3d(f"val_{self.label}", self.fmt.format(0), TYPE["label"] * 1.45, "#F2ECDD", emission=1.6)
        self.label_ob = text3d(f"lab_{self.label}", self.label, TYPE["label"], "#B9C2CF", emission=0.6)
        self.value_ob.location = (self.x, self.y - self.w / 2 - 0.01, 0.08)
        self.label_ob.location = (self.x, self.y - self.w / 2 - 0.01, -0.16)
        self.bar.scale = (1, 1, 0.001)

    @property
    def anchor(self) -> Vector:
        return Vector((self.x, self.y - self.w / 2, self.h))

    def grow(self, f0: int, frames: int, fps: int) -> None:
        for f in range(f0, f0 + frames + 1):
            u = ease("back", (f - f0) / frames)
            self.bar.scale = (1, 1, max(0.001, self.h * u) / 1.0)
            self.bar.keyframe_insert("scale", frame=f)
            self.value_ob.location = (self.x, self.y - self.w / 2 - 0.01, max(0.08, self.h * u + 0.12))
            self.value_ob.keyframe_insert("location", frame=f)
            self.label_ob.location = (self.x, self.y - self.w / 2 - 0.01, -0.16)
        self.label_ob.keyframe_insert("location", frame=f0)


COUNTERS: list[tuple[bpy.types.Object, float, str, int, int]] = []


def update_counters(frame: int) -> None:
    """Text content cannot be keyframed in Blender, so count-ups are set per frame (pure function of frame)."""
    dg = bpy.context.evaluated_depsgraph_get()
    for ob, value, fmt, f0, frames in COUNTERS:
        ob.data.body = fmt.format(value * ease("out", (frame - f0) / frames))
        ob.data.update()
        ob.update_tag(refresh={"OBJECT", "DATA"})
    dg.update()


def _box(name, centre, size, mat, bevel):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector((0, 0, 0.5)), verts=bm.verts)   # base at origin
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob); ob.data.materials.append(mat)
    _bevel(ob, bevel)
    return ob


@dataclass
class Headline:
    """Big in-scene statement type the character can lean on or point at."""
    body: str
    size: float = TYPE["headline"]
    color: str = "#F2ECDD"
    ob: bpy.types.Object = field(init=False)

    def __post_init__(self):
        self.ob = text3d(f"headline_{self.body[:10]}", self.body, self.size, self.color, emission=1.4, extrude=0.012)

    @property
    def width(self) -> float:
        return self.ob.dimensions.x

    def place(self, centre: Vector) -> None:
        self.ob.location = centre

    def pop(self, f0: int, frames: int) -> None:
        for f in range(f0, f0 + frames + 1):
            u = ease("back", (f - f0) / frames)
            self.ob.scale = (max(0.001, u),) * 3
            self.ob.keyframe_insert("scale", frame=f)
        self.ob.scale = (1, 1, 1)


@dataclass
class Ring:
    """Impact ring emitted at a datum when the character taps it."""
    centre: Vector
    ob: bpy.types.Object = field(init=False)

    def __post_init__(self):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.18, minor_radius=0.012, location=self.centre)
        self.ob = bpy.context.object; self.ob.name = "R3D_ring"
        self.ob.data.materials.append(material("ring", "#E9CB82", roughness=0.4, emission=6.0))
        self.ob.rotation_euler = (math.pi / 2, 0, 0)
        self.ob.scale = (0.001,) * 3

    def fire(self, f0: int, frames: int) -> None:
        mat = self.ob.data.materials[0]
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        for f in range(f0, f0 + frames + 1):
            u = (f - f0) / frames
            self.ob.scale = (0.2 + 2.6 * ease("out", u),) * 3
            self.ob.keyframe_insert("scale", frame=f)
            bsdf.inputs["Emission Strength"].default_value = 6.0 * (1 - u) ** 1.5
            bsdf.inputs["Emission Strength"].keyframe_insert("default_value", frame=f)
            if f == f0 + frames:
                self.ob.scale = (0.001,) * 3; self.ob.keyframe_insert("scale", frame=f + 1)


def panel(name: str, centre: Vector, size: Vector, frame_color: str = "#C9A227", fill: str = "#22334F") -> bpy.types.Object:
    """A glass-dark card with a gold hairline frame (the film's 'card' token in 3D)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((size.x, 0.04, size.y)), verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.location = centre; ob.data.materials.append(material(f"panel_{fill}", fill, roughness=0.35, coat=0.3))
    _bevel(ob, 0.03)
    bpy.ops.mesh.primitive_cube_add(size=1)
    fr = bpy.context.object; fr.name = name + "_frame"
    fr.scale = (size.x + 0.04, 0.02, size.y + 0.04); fr.location = centre + Vector((0, 0.03, 0))
    bpy.ops.object.modifier_add(type="WIREFRAME"); fr.modifiers["Wireframe"].thickness = 0.02
    fr.data.materials.append(material("gold", frame_color, roughness=0.25, metallic=0.9))
    return ob
