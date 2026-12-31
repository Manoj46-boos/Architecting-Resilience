# Kaggle notebook cell (CPU or GPU, free tier). No secrets in code: the token comes from Kaggle Secrets -> env HF_TOKEN.
import os, subprocess, sys, urllib.request
!pip install -q bpy==4.3.0 huggingface_hub pillow imageio-ffmpeg      # Blender as a Python module (Kaggle Python 3.11)
!apt-get -qq install -y ffmpeg >/dev/null 2>&1 || True
REPO = "/kaggle/working/resilience3d"                                  # upload the resilience3d folder as a Kaggle Dataset, or git clone it
os.environ.setdefault("HF_TOKEN", "")                                  # set from Kaggle Secrets:
try:
    from kaggle_secrets import UserSecretsClient
    os.environ["HF_TOKEN"] = UserSecretsClient().get_secret("HF_TOKEN")  # attach the secret named HF_TOKEN in Add-ons > Secrets
except Exception as e:
    print("no Kaggle secret:", e)
cmd = [sys.executable, f"{REPO}/render.py", "--out", "/kaggle/working/hook.mp4", "--seconds", "16",
       "--res", "1920x1080", "--samples", "64", "--captions", "--hf-repo", "your-name/resilience3d"]   # <-- change repo id
subprocess.run(cmd, check=True)
print(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate", "-of", "default=nw=1", "/kaggle/working/hook.mp4"], capture_output=True, text=True).stdout)
