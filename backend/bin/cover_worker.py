"""One private, offline MFLUX request at a time, on the Apple Silicon host."""
import json
import os
from pathlib import Path
import subprocess
import time
import uuid

ROOT = Path(__file__).resolve().parents[2]
QUEUE = ROOT / "backend/var/editorial"
REFERENCE = ROOT / "frontend/apps/web/public/nha-trang.webp"


def render(request):
    from PIL import Image

    stem = request.stem
    if request.is_symlink() or str(uuid.UUID(stem)) != stem:
        raise ValueError("invalid request")
    data = json.loads(request.read_text())
    if data["id"] != stem or time.time() - request.stat().st_mtime > 540:
        raise ValueError("stale request")
    prompt = (
        "Make one new wide 2.4:1 travel print. Borrow only the reference's dry gouache, "
        "paper grain, teal, mint and orange palette. Calm cream left third for UI, three "
        "depth planes, one foreground action on the right. No letters, logos, signs, "
        "or people with recognizable faces. Only confirmed details from this brief: "
        + data["city"] + ". " + data["scene"]
    )
    master = request.with_suffix(".png")
    subprocess.run(
        ["mflux-generate-flux2-edit", "--model", "flux2-klein-4b",
         "--image-paths", str(REFERENCE), "--steps", "4", "--quantize", "4",
         "--width", "2016", "--height", "848", "--seed", "42",
         "--prompt", prompt, "--output", str(master)],
        env={**os.environ, "HF_HUB_OFFLINE": "1"}, check=True, timeout=530,
    )
    with Image.open(master) as source:
        if source.size != (2016, 848):
            raise ValueError("wrong master dimensions")
        image = source.convert("RGB").crop((0, 4, 2016, 844))
        image.info.clear()
        temp = request.with_suffix(".partial")
        for quality in (88, 82, 76, 70):
            image.save(temp, "WEBP", quality=quality, method=6)
            if temp.stat().st_size <= 300 * 1024:
                temp.replace(request.with_suffix(".webp"))
                return
    raise ValueError("preview exceeds size limit")


if __name__ == "__main__":
    os.umask(0o077)
    QUEUE.mkdir(exist_ok=True, parents=True)
    while True:
        for item in sorted(QUEUE.glob("*.request")):
            try:
                work = item.rename(item.with_suffix(".running"))
            except FileNotFoundError:
                continue
            try:
                render(work)
            except Exception as error:
                print(work.stem, type(error).__name__, flush=True)
                work.rename(work.with_suffix(".failed"))
            else:
                work.unlink()
        time.sleep(1)
