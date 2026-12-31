"""Resilience 3D - stage, lighting rig and camera.

The 'Midnight Reserve' room as a real 3D set: reflective floor, navy cyclorama,
gold columns at three depths (real parallax), a gold horizon hairline, and a
3-point light rig (warm key, cool fill, cream rim) that every shot shares.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import bpy
from mathutils import Vector

from style import LENS, material, rgb


def build_stage(haze: float = 0.0) -> dict[str, bpy.types.Object]:
    objs: dict[str, bpy.types.Object] = {}
    floor = material("floor", "#0B1424", roughness=0.26, specular=0.6)
    bpy.ops.mesh.primitive_plane_add(size=80)
    fl = bpy.context.object; fl.name = "R3D_floor"; fl.data.materials.append(floor); objs["floor"] = fl
    wall = material("wall", "#0E1A2E", roughness=0.85)
    bpy.ops.mesh.primitive_plane_add(size=1)
    w = bpy.context.object; w.name = "R3D_wall"; w.scale = (60, 14, 1)
    w.rotation_euler = (math.pi / 2, 0, 0); w.location = (0, 9.0, 7.0); w.data.materials.append(wall); objs["wall"] = w
    gold = material("gold", "#C9A227", roughness=0.25, metallic=0.9)
    for i, (x, y, r) in enumerate(((-6.2, 3.2, 0.05), (-4.9, 3.2, 0.05), (4.9, 3.2, 0.05), (6.2, 3.2, 0.05),
                                   (-6.5, 6.0, 0.07), (-5.0, 6.0, 0.07), (5.0, 6.0, 0.07), (6.5, 6.0, 0.07))):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=7.0, location=(x, y, 3.5))
        c = bpy.context.object; c.name = f"R3D_column_{i}"; c.data.materials.append(gold); objs[f"col{i}"] = c
    line = material("gold_line", "#E9CB82", roughness=0.4, emission=3.0)
    bpy.ops.mesh.primitive_cube_add(size=1)
    h = bpy.context.object; h.name = "R3D_horizon"; h.scale = (60, 0.015, 0.012); h.location = (0, 8.9, 2.4)
    h.data.materials.append(line); objs["horizon"] = h
    if haze > 0:
        bpy.ops.mesh.primitive_cube_add(size=1)
        v = bpy.context.object; v.name = "R3D_haze"; v.scale = (40, 30, 10); v.location = (0, 5, 5)
        m = bpy.data.materials.new("R3D_haze"); m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial"); vol = nt.nodes.new("ShaderNodeVolumePrincipled")
        vol.inputs["Density"].default_value = haze; vol.inputs["Color"].default_value = (*rgb("navy"), 1)
        vol.inputs["Anisotropy"].default_value = 0.3
        nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])
        v.data.materials.append(m); objs["haze"] = v
    return objs


def build_light_rig() -> dict[str, bpy.types.Object]:
    rig = {}
    rig["key"] = _area("R3D_key", (-2.8, -3.4, 3.6), (0, 0, 1.2), 1100, (1.0, 0.85, 0.66), 2.6)
    rig["fill"] = _area("R3D_fill", (3.4, -2.6, 1.8), (0, 0, 1.0), 300, (0.42, 0.54, 0.95), 3.2)
    rig["rim"] = _area("R3D_rim", (1.4, 3.0, 3.2), (0, 0, 1.4), 900, (1.0, 0.93, 0.80), 1.6)
    rig["top"] = _area("R3D_top", (0.0, -0.5, 4.5), (0, 0, 1.4), 250, (1.0, 0.97, 0.92), 2.0)
    return rig


def _area(name, loc, target, energy, color, size):
    bpy.ops.object.light_add(type="AREA", location=loc)
    L = bpy.context.object; L.name = name
    L.data.energy = energy; L.data.color = color; L.data.size = size; L.data.shape = "SQUARE"
    L.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return L


@dataclass
class CameraRig:
    cam: bpy.types.Object
    target: bpy.types.Object      # focus + aim empty (keyframed)
    fstop: float = 2.8

    @classmethod
    def create(cls) -> "CameraRig":
        bpy.ops.object.camera_add(location=(0, -5, 1.4))
        cam = bpy.context.object; cam.name = "R3D_camera"
        bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 1.1))
        tgt = bpy.context.object; tgt.name = "R3D_focus"
        c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
        cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = cls.fstop
        cam.data.sensor_width = 36
        bpy.context.scene.camera = cam
        return cls(cam=cam, target=tgt)

    def set(self, frame: int, loc: Vector, focus: Vector, lens: float, fstop: float | None = None) -> None:
        """Bake one frame of camera + focus."""
        self.cam.location = loc; self.target.location = focus
        self.cam.data.lens = lens
        if fstop is not None:
            self.cam.data.dof.aperture_fstop = fstop
        self.cam.keyframe_insert("location", frame=frame)
        self.target.keyframe_insert("location", frame=frame)
        self.cam.data.keyframe_insert("lens", frame=frame)
        self.cam.data.dof.keyframe_insert("aperture_fstop", frame=frame)
