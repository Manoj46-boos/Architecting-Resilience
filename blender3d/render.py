"""Resilience 3D - headless render entry (Blender 4.2+ as `blender -b --python render.py` OR `import bpy` wheel).

    python render.py --out out/hook.mp4 --seconds 12 --res 960x540 --samples 32 [--fps 24] [--captions] [--hf-repo user/repo]

Pipeline: build stage + lights + rigged Architect -> bake the directed performance as keyframes ->
lint the retention rules -> Cycles frames (resumable) -> karaoke captions (Pillow) -> ffmpeg MP4 ->
optional Hugging Face upload (token ONLY from the HF_TOKEN environment variable; nothing is written to code).
"""
from __future__ import annotations

import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import anim  # noqa: E402
import data3d  # noqa: E402
import style  # noqa: E402
from character import build_character  # noqa: E402
from style import LENS  # noqa: E402
from world3d import CameraRig, build_light_rig, build_stage  # noqa: E402

# ---------------------------------------------------------------- the directed hook (seconds)
BARS = [("EQUITIES", 34), ("PRIVATE", 22), ("BONDS", 18), ("PROPERTY", 16), ("CASH", 10)]
from script import CAPTIONS  # noqa: E402


def shots() -> list[tuple]:
    """(t0, t1, lens, cam_from, cam_to, focus_fn, fstop_from, fstop_to)."""
    return [
        (0.0, 4.2, LENS["wide"], (-0.4, -5.4, 1.55), (-0.2, -3.8, 1.35), "head", 4.0, 2.8),
        (4.2, 6.4, LENS["medium"], (1.7, -3.1, 1.30), (1.1, -2.5, 1.25), "glass", 2.8, 2.0),
        (6.4, 8.0, LENS["close"], (1.1, -2.1, 1.66), (0.9, -1.9, 1.62), "head", 2.0, 2.0),
        (8.0, 16.0, LENS["wide"], (-0.9, -5.8, 1.7), (-0.6, -4.9, 1.55), "bars", 4.0, 2.8),
    ]


def visual_events() -> list[float]:
    ev = [0.3, 0.8, 3.0, 3.55, 4.2, 5.0, 5.9, 6.0, 6.8]
    ev += [8.4 + 0.5 * i for i in range(5)] + [10.6, 11.3, 12.2]
    return ev


def lint(ev: list[float], cuts: list[float], duration: float, max_event: float = 2.5, max_cut: float = 6.0) -> list[str]:
    """Retention rules: a visual event at least every 2.5 s, a cut or camera move start at least every 6 s."""
    problems = []
    pts = sorted(set([0.0, duration] + ev))
    for a, b in zip(pts, pts[1:]):
        if b - a > max_event:
            problems.append(f"no visual event for {b - a:.1f}s ({a:.1f}s -> {b:.1f}s)")
    c = sorted(set([0.0] + cuts + [duration]))
    for a, b in zip(c, c[1:]):
        if b - a > max_cut:
            problems.append(f"no cut/camera move for {b - a:.1f}s ({a:.1f}s -> {b:.1f}s)")
    return problems


def build_and_bake(seconds: float, fps: int) -> tuple:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = fps
    style.world_gradient(sc)
    build_stage()
    build_light_rig()
    ch = build_character()
    # data set
    owned = data3d.Bar(0.5, 1.30, "#C9A227", "OWNED", 10.0, fmt="${:.0f}M")
    owned.grow(int(0.8 * fps) + 1, int(0.8 * fps), fps)
    head1 = data3d.Headline("OWNED"); head1.place(Vector((-0.2, 1.2, 2.35))); head1.pop(1, int(0.5 * fps))
    head1.ob.rotation_euler = (math.pi / 2, 0, 0)
    head2 = data3d.Headline("ACCESSIBLE", 0.34, "#C9A227"); head2.place(Vector((-0.2, 1.2, 1.92))); head2.ob.scale = (0.001,) * 3
    head2.pop(int(6.0 * fps), int(0.45 * fps))
    neq = data3d.Headline("\u2260", 0.5, "#C2542E"); neq.place(Vector((-0.2, 1.2, 1.92))); neq.ob.scale = (0.001,) * 3
    neq.pop(int(6.0 * fps), int(0.3 * fps))
    neq.ob.location = Vector((-1.35, 1.2, 1.92)); head2.ob.location = Vector((0.25, 1.2, 1.92))
    glass = bpy.data.materials.new("R3D_glass"); glass.use_nodes = True
    b = glass.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.08; b.inputs["Alpha"].default_value = 0.28; b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Base Color"].default_value = (*style.rgb("steel"), 1)
    glass.surface_render_method = "BLENDED" if hasattr(glass, "surface_render_method") else None
    bpy.ops.mesh.primitive_cube_add(size=1)
    pane = bpy.context.object; pane.name = "R3D_glass"; pane.scale = (0.02, 1.1, 0.001); pane.location = (-0.15, 0.3, 0.0)
    pane.data.materials.append(glass)
    for f in range(int(4.2 * fps), int(5.2 * fps) + 1):
        u = anim.ease_out_back((f - 4.2 * fps) / fps, 0.6)
        pane.scale = (0.02, 1.1, max(0.001, 1.45 * u)); pane.location = (-0.15, 0.3, 1.45 * u); pane.keyframe_insert("scale", frame=f); pane.keyframe_insert("location", frame=f)
    bars = [data3d.Bar(0.4 + 0.55 * i, v / 100 * 3.6, "#2E9E7A", n, v) for i, (n, v) in enumerate(BARS)]
    for i, bar in enumerate(bars):
        f0 = int((8.4 + 0.5 * i) * fps)
        bar.grow(f0, int(0.5 * fps), fps)
    risk = data3d.Bar(3.3, 1.4, "#C2542E", "ONE CUSTODIAN", 100, fmt="{:.0f}%")
    risk.grow(int(10.6 * fps), int(0.45 * fps), fps)
    rings = [data3d.Ring(bar.anchor) for bar in bars] + [data3d.Ring(risk.anchor)]
    for i, r in enumerate(rings[:5]):
        r.fire(int((8.4 + 0.5 * i + 0.5) * fps), int(0.6 * fps))
    rings[5].fire(int(11.05 * fps), int(0.8 * fps))

    # ---- performance (pure function of time) ------------------------------------------------
    land = [8.4 + 0.5 * i + 0.45 for i in range(5)]
    def pose(t: float, f: int):
        p = anim.idle(t, 0.0)
        p = anim.walk(p, t, 0.0, 3.0, -2.4, -0.7)
        # point at OWNED
        if 3.4 <= t < 4.4:
            k = anim.smooth((t - 3.55) / 0.35); ant = math.sin(math.pi * anim.clamp((t - 3.4) / 0.15, 0, 1))
            p = anim.point(p, "R", Vector((0.5, 0.33, 1.30)), k, ant)
            p.look = Vector((0.5, 0.3, 1.3))
        # glass rises: small shock, then hand on glass
        if 5.0 <= t < 5.5:
            p = anim.shock(p, math.sin(math.pi * (t - 5.0) / 0.5) * 0.8)
            p.look = Vector((-0.15, 0.3, 1.4))
        if 5.5 <= t < 8.0:
            k = anim.smooth((t - 5.6) / 0.35)
            p = anim.rest_hand(p, "R", Vector((-0.30, -0.15, 1.22)), Vector((1.0, -0.2, 0.0)), k, 0.0)
            p.chest_rot = (p.chest_rot[0] + 7 * k, p.chest_rot[1] + 28 * k, p.chest_rot[2])
            p.hips.x -= 0.05 * k
            p.mouth = (0.0, 0.7 * k, 0.0); p.brow_angle = k
            p.look = Vector((0.5, 0.3, 1.3)) if t < 6.8 else Vector((p.root_x, -6.0, 1.35))
        # bars: head leads, hand follows each landing
        for i, tl in enumerate(land):
            if tl - 0.3 <= t < tl + 0.55:
                bar = bars[i]
                p = anim.point(p, "R", bar.anchor + Vector((0, -0.05, 0.02)), anim.smooth((t - (tl - 0.15)) / 0.3), 1.0 - anim.clamp((t - (tl - 0.3)) / 0.15, 0, 1))
                p.look = bar.anchor
        if 10.4 <= t < 11.3:                      # the copper bar lands -> shock + step back
            k = math.sin(math.pi * anim.clamp((t - 10.6) / 0.5, 0, 1)) if t >= 10.6 else 0.0
            if 10.4 <= t < 10.6:
                p.sq = -0.08 * math.sin(math.pi * (t - 10.4) / 0.2)
            p = anim.shock(p, k)
            p.look = risk.anchor
            p.foot["R"] = p.foot["R"] + Vector((-0.22 * anim.smooth((t - 10.6) / 0.3), 0.0, 0.0))
        if 11.3 <= t:
            p = anim.think(p, anim.smooth((t - 11.3) / 0.5))
            p.look = Vector((p.root_x, -6.0, 1.35)) if t > 12.2 else risk.anchor
        return p
    heads = anim.bake(ch, 1, int(seconds * fps), fps, pose)

    # ---- camera ----------------------------------------------------------------------------
    rig = CameraRig.create()
    sh = shots()
    for f in range(1, int(seconds * fps) + 1):
        t = (f - 1) / fps
        for (t0, t1, lens, a, b_, focus, fa, fb) in sh:
            if t0 <= t < t1:
                u = anim.smooth((t - t0) / (t1 - t0))
                loc = Vector(a).lerp(Vector(b_), u)
                if focus == "head":
                    fo = heads[f - 1] + Vector((0, 0, 0.0))
                elif focus == "glass":
                    fo = Vector((-0.15, -0.15, 1.2))
                else:
                    fo = Vector((1.6, 0.3, 0.9))
                rig.set(f, loc, fo, lens, fa + (fb - fa) * u)
    problems = lint(visual_events(), [s[0] for s in sh], seconds)
    print("[lint]", "OK" if not problems else problems)
    return ch


# ---- captions -------------------------------------------------------------------------------
def _find_font():
    for cand in ("public/fonts/Inter-700.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                 "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"):
        if os.path.exists(cand):
            return cand
    return None


def overlay_captions(frame_dir: str, fps: int, w: int, h: int, font_path: str | None) -> int:
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print("[captions] Pillow not available - captions skipped")
        return 0
    font = ImageFont.truetype(font_path, max(18, int(h * 0.042))) if font_path else ImageFont.load_default()
    n = 0
    for f in sorted(os.listdir(frame_dir)):
        if not f.endswith(".png"):
            continue
        t = (int(f[1:5]) - 1) / fps
        line = next((c for c in CAPTIONS if c[0] <= t < c[1]), None)
        im = Image.open(os.path.join(frame_dir, f)).convert("RGBA")
        if line:
            words = line[2].split()
            k = int(anim.clamp((t - line[0]) / (line[1] - line[0]), 0, 0.999) * len(words))
            draw = ImageDraw.Draw(im)
            x = w * 0.5; y = h * 0.885
            widths = [draw.textlength(word, font=font) for word in words]
            total = sum(widths) + 10 * (len(words) - 1)
            pad = int(h * 0.02); x0 = x - total / 2 - pad
            draw.rounded_rectangle((x0, y - pad * 0.9, x0 + total + 2 * pad, y + h * 0.042 + pad * 0.9), radius=int(h * 0.018), fill=(27, 42, 69, 235), outline=(200, 165, 81, 255), width=2)
            cx = x - total / 2
            for i, word in enumerate(words):
                draw.text((cx, y), word, font=font, fill=(233, 203, 130, 255) if i == k else (242, 236, 221, 255))
                cx += widths[i] + 10
        im.convert("RGB").save(os.path.join(frame_dir, f)); n += 1
    return n


def ffmpeg_exe() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        raise SystemExit("ffmpeg not found (install ffmpeg or `pip install imageio-ffmpeg`)")


def encode(frame_dir: str, out: str, fps: int) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    subprocess.run([ffmpeg_exe(), "-y", "-loglevel", "error", "-framerate", str(fps), "-i", os.path.join(frame_dir, "f%04d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", out], check=True)
    print(f"[encode] {out}")


def upload_hf(path: str, repo_id: str, repo_type: str = "dataset") -> None:
    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGINGFACE_TOKEN")
    if not token:
        print("[hf] HF_TOKEN not set - upload skipped")
        return
    try:
        from huggingface_hub import HfApi
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "huggingface_hub"], check=True)
        from huggingface_hub import HfApi
    api = HfApi(token=token)
    api.create_repo(repo_id, repo_type=repo_type, exist_ok=True)
    api.upload_file(path_or_fileobj=path, path_in_repo=os.path.basename(path), repo_id=repo_id, repo_type=repo_type)
    print(f"[hf] uploaded {path} -> https://huggingface.co/{'datasets/' if repo_type == 'dataset' else ''}{repo_id}")


def configure(res: str, samples: int, motion_blur: bool) -> None:
    sc = bpy.context.scene
    w, h = (int(v) for v in res.lower().split("x"))
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "OPTIX" if any(d.type == "OPTIX" for d in _devices(prefs, "OPTIX")) else "CUDA"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type != "CPU"
        sc.cycles.device = "GPU" if any(d.use and d.type != "CPU" for d in prefs.devices) else "CPU"
    except Exception:
        sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.adaptive_threshold = 0.05
    sc.render.use_motion_blur = motion_blur
    sc.render.motion_blur_shutter = 0.4
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.use_nodes = True
    nt = sc.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new("CompositorNodeRLayers"); glare = nt.nodes.new("CompositorNodeGlare"); comp = nt.nodes.new("CompositorNodeComposite")
    glare.glare_type = "BLOOM"; glare.quality = "MEDIUM"; glare.threshold = 1.2; glare.size = 7; glare.mix = -0.75
    nt.links.new(rl.outputs["Image"], glare.inputs["Image"]); nt.links.new(glare.outputs["Image"], comp.inputs["Image"])
    print(f"[render] {sc.cycles.device} {w}x{h} {samples} spp blur={motion_blur}")


def _devices(prefs, kind):
    prefs.compute_device_type = kind
    prefs.get_devices()
    return prefs.devices


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="out/hook.mp4")
    ap.add_argument("--seconds", type=float, default=16.0)
    ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--res", default="1920x1080")
    ap.add_argument("--samples", type=int, default=64)
    ap.add_argument("--no-blur", action="store_true")
    ap.add_argument("--captions", action="store_true")
    ap.add_argument("--font", default=None)
    ap.add_argument("--hf-repo", default=None)
    ap.add_argument("--hf-type", default="dataset")
    ap.add_argument("--keep-frames", action="store_true")
    ap.add_argument("--stills", default=None, help="comma-separated seconds to render instead of the whole range")
    args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    out = os.path.abspath(args.out)
    frame_dir = out + "_frames"
    os.makedirs(frame_dir, exist_ok=True)
    t0 = time.time()
    build_and_bake(args.seconds, args.fps)
    configure(args.res, args.samples, not args.no_blur)
    sc = bpy.context.scene
    total = int(args.seconds * args.fps)
    done = 0
    frames = [int(float(x) * args.fps) + 1 for x in args.stills.split(",")] if args.stills else range(1, total + 1)
    for f in frames:
        path = os.path.join(frame_dir, f"f{f:04d}.png")
        if os.path.exists(path):          # resumable: Kaggle chunks re-run without re-rendering
            continue
        sc.frame_set(f)
        data3d.update_counters(f)
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        done += 1
    print(f"[render] {done} new frames in {time.time() - t0:.0f}s ({done / max(1, time.time() - t0):.2f} fps)")
    if args.captions:
        w, h = (int(v) for v in args.res.lower().split("x"))
        py = shutil.which("python3") or sys.executable
        r = subprocess.run([py, os.path.join(os.path.dirname(os.path.abspath(__file__)), "overlay.py"), frame_dir, str(args.fps), str(w), str(h), args.font or _find_font() or ""], capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr.strip()[-300:])
    if not args.stills:
        encode(frame_dir, out, args.fps)
    if not args.keep_frames:
        shutil.rmtree(frame_dir, ignore_errors=True)
    if args.hf_repo:
        upload_hf(out, args.hf_repo, args.hf_type)


if __name__ == "__main__":
    main()
