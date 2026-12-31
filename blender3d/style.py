"""Resilience 3D - style tokens (the single source of truth for colour, type, lens).

Every material, light, text size and camera in the pipeline reads from here, so a
palette or type change re-themes the whole film with no per-scene edits.
"""
from __future__ import annotations

import bpy

# ---- "Midnight Reserve" palette (sRGB hex -> linear) --------------------------------
PALETTE = {
    "navy_deep":   "#070C16",   # world bottom / floor
    "navy":        "#0E1A2E",   # back wall
    "navy_suit":   "#1F2A40",   # the Architect's suit
    "navy_ink":    "#101820",   # line work, glasses
    "porcelain":   "#F2ECDD",   # head, limbs, headline type
    "champagne":   "#C9A227",   # key accents, gold bars, hairline frames
    "champagne_hi": "#E9CB82",  # lit gold, caption highlight
    "emerald":     "#2E9E7A",   # "controlled" data
    "copper":      "#C2542E",   # "exposure" data
    "cream":       "#FAF7EF",   # cards
    "steel":       "#5B6B86",   # neutral data, secondary type
}


def hex_to_linear(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def rgb(name: str) -> tuple[float, float, float]:
    return hex_to_linear(PALETTE[name])


# ---- Type scale (3D text heights in metres; the figure is 1.80 m tall) --------------
TYPE = {
    "headline": 0.46,   # 2-3 word statement type
    "stat": 0.62,       # one hero number
    "label": 0.13,      # datum labels, axis labels
    "kicker": 0.09,     # small caps eyebrow
}

# ---- Lens presets (mm on a 36 mm sensor) ------------------------------------------
LENS = {"wide": 32, "medium": 50, "close": 85}


def _set(node, name: str, value) -> None:
    if name in node.inputs:
        node.inputs[name].default_value = value


def material(name: str, color: str, *, roughness: float = 0.45, metallic: float = 0.0,
             emission: float = 0.0, sheen: float = 0.0, subsurface: float = 0.0,
             coat: float = 0.0, specular: float = 0.5) -> bpy.types.Material:
    """One Principled material per named surface. Cached by name so the film
    shares a small, consistent material set (the 'style system' in practice)."""
    key = f"R3D_{name}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    c = hex_to_linear(color.lstrip("#") if color.startswith("#") else PALETTE[color])
    _set(bsdf, "Base Color", (*c, 1.0))
    _set(bsdf, "Roughness", roughness)
    _set(bsdf, "Metallic", metallic)
    _set(bsdf, "Specular IOR Level", specular)
    if emission > 0:
        _set(bsdf, "Emission Color", (*c, 1.0))
        _set(bsdf, "Emission Strength", emission)
    if sheen > 0:
        _set(bsdf, "Sheen Weight", sheen)
    if subsurface > 0:
        _set(bsdf, "Subsurface Weight", subsurface)
        _set(bsdf, "Subsurface Scale", 0.08)
    if coat > 0:
        _set(bsdf, "Coat Weight", coat)
    return mat


def world_gradient(scene: bpy.types.Scene) -> None:
    """Dark-navy gradient world: never black, depth from the sky itself."""
    world = bpy.data.worlds.get("R3D_World") or bpy.data.worlds.new("R3D_World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    mapping = nt.nodes.new("ShaderNodeMapping")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    grad.gradient_type = "LINEAR"
    mapping.inputs["Rotation"].default_value = (0.0, -1.5708, 0.0)  # gradient along world Z
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*rgb("navy_deep"), 1.0)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (*rgb("navy"), 1.0)
    nt.links.new(coord.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], comb.inputs["X"])
    nt.links.new(comb.outputs[0], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
