#!/usr/bin/env python3
"""
render_kaggle.py — the automated, free, headless pipeline for the 3D film:

  1. Node   : export the voice-timed timeline (Edge TTS, cached)      -> work/timeline.json
  2. Blender: render the beat(s) with architect_3d.py (Cycles CPU)   -> work/frames/beat_XX/f####.png
  3. ffmpeg : encode H.264 + build the voice-over track at the
              timeline's word timings (measured, natural pace)       -> out/beat_XX.mp4
  4. HF     : upload the MP4 with huggingface_hub (token from the
              HF_TOKEN environment variable only — never in code)

Kaggle notebook cell (CPU or GPU; Cycles here is CPU):
  !git clone https://github.com/<you>/<repo> architect && cd architect
  !pip install -q huggingface_hub
  !npm install -y canvas typescript mp4-muxer @andresaya/edge-tts --no-save
  !node tools/frame-dump.mjs --at 0 --out /tmp/warm.png      # compiles the engine once
  !python scripts/render_kaggle.py --repo . --beats c1-control --width 1920 --height 1080 --samples 48 \
        --hf-repo <user>/wealth-resilience-3d

Secrets on Kaggle: Settings -> Secrets -> add `HF_TOKEN` (a write token);
                  `google.cloud.secretmanager` is NOT needed — Kaggle injects
                  secrets as environment variables when "Attach to notebook" is on.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import wave

ap = argparse.ArgumentParser()
ap.add_argument('--repo', default='.')
ap.add_argument('--beats', default='', help='comma-separated sceneKeys to render (default: the demo beat sheet)')
ap.add_argument('--cut', action='store_true', help='use the first-upload cut timeline')
ap.add_argument('--width', type=int, default=1920)
ap.add_argument('--height', type=int, default=1080)
ap.add_argument('--samples', type=int, default=48)
ap.add_argument('--fps', type=int, default=30)
ap.add_argument('--no-tts', action='store_true', help='skip the voice fetch (estimate timeline)')
ap.add_argument('--hf-repo', default='', help='e.g. user/dataset-name (datasets/) or user/model-name')
ap.add_argument('--hf-private', action='store_true')
ap.add_argument('--dry-run', action='store_true', help='do everything except the actual upload')
ap.add_argument('--out', default='out')
a = ap.parse_args()

REPO = os.path.abspath(a.repo)
WORK = os.path.join(REPO, 'work')
OUT = os.path.abspath(a.out)
os.makedirs(WORK, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
BLENDER_SCRIPT = os.path.join(REPO, 'scripts', 'architect_3d.py')
FONT = os.path.join(REPO, 'public', 'fonts', 'Inter-600.ttf')


def run(cmd, **kw):
    print('$', ' '.join(str(c) for c in cmd), flush=True)
    return subprocess.run([str(c) for c in cmd], check=True, **kw)


# ── 1. timeline (voice-timed) ────────────────────────────────────────────────
timeline_path = os.path.join(WORK, 'timeline.json')
run(['node', os.path.join(REPO, 'scripts', 'export-timeline.mjs'), '--repo', REPO, '--out', timeline_path]
    + (['--cut'] if a.cut else []) + ([] if a.no_tts else ['--tts']))
tl = json.load(open(timeline_path))
beats = [b for b in tl['beats'] if b['sceneKey'] in (a.beats.split(',') if a.beats else ['c1-control'])]
if not beats:
    sys.exit('no beats matched')

# ── 2 + 3. render each beat and mux its voice ────────────────────────────────
produced = []
for beat in beats:
    key = f"{beat['chapter']}-{beat['beatIndex']}_{beat['sceneKey']}"
    frames_dir = os.path.join(WORK, 'frames', key)
    shutil.rmtree(frames_dir, ignore_errors=True)
    run(['blender', '-b', '--factory-startup', '--python', BLENDER_SCRIPT, '--',
         '--out', frames_dir, '--width', a.width, '--height', a.height, '--samples', a.samples,
         '--fps', a.fps, '--start', 0, '--end', int(round((beat['endMs'] - beat['startMs']) / 1000 * a.fps)) - 1,
         '--font', FONT, '--timeline', timeline_path, '--beat', beat['sceneKey'], '--no-encode'])

    # voice-over track: each cached sentence decoded to 48 kHz mono PCM and
    # placed at its measured timeline offset (natural pace, no time-stretch)
    sr = 48000
    total = int((beat['endMs'] - beat['startMs']) / 1000 * sr) + sr
    vo = bytearray(total * 2)
    placed = 0
    for s in beat['sentences']:
        if not s['mp3']:
            continue
        pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', s['mp3'], '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'],
                             capture_output=True, check=True).stdout
        off = int((s['startMs'] - beat['startMs']) / 1000 * sr) * 2
        n = min(len(pcm), len(vo) - off)
        vo[off:off + n] = pcm[:n]
        placed += 1
    vo_wav = os.path.join(WORK, f'{key}.vo.wav')
    with wave.open(vo_wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(bytes(vo))
    mp4 = os.path.join(OUT, f'{key}.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-start_number', '0',
         '-i', os.path.join(frames_dir, 'f%04d.png'), '-i', vo_wav,
         '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
         '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4])
    print(f'[kaggle] {mp4}: {placed} voice lines placed', flush=True)
    produced.append(mp4)

# ── 4. Hugging Face upload (token from the environment only) ─────────────────
if a.hf_repo:
    token = os.environ.get('HF_TOKEN') or os.environ.get('HUGGINGFACE_TOKEN')
    if not token and not a.dry_run:
        sys.exit('HF_TOKEN is not set — add it as a Kaggle secret and attach it to the notebook')
    from huggingface_hub import HfApi
    repo_type = 'dataset' if '/datasets/' in f'/{a.hf_repo}/' else 'model'
    repo_id = a.hf_repo.replace('datasets/', '')
    api = HfApi(token=token) if token else None
    for mp4 in produced:
        if a.dry_run:
            print(f'[hf:dry-run] would upload {mp4} -> {repo_type} {repo_id} ({os.path.getsize(mp4) / 1e6:.1f} MB)')
            continue
        api.create_repo(repo_id, repo_type=repo_type, private=a.hf_private, exist_ok=True)
        api.upload_file(path_or_fileobj=mp4, path_in_repo=os.path.basename(mp4),
                        repo_id=repo_id, repo_type=repo_type)
        print(f'[hf] uploaded {mp4} -> https://huggingface.co/{repo_type}s/{repo_id}')
else:
    print('[hf] --hf-repo not given; files stay in', OUT)
