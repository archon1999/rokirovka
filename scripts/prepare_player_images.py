"""Create faithful responsive encodings; keep the original credited portraits."""

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
players = root / "frontend/public/players"
output = players / "responsive"
output.mkdir(exist_ok=True)
manifest = {}
for source in sorted(players.iterdir()):
    if source.suffix.lower() not in {".jpg", ".png"}:
        continue
    fingerprint = hashlib.sha256(source.read_bytes()).hexdigest()[:10]
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        variants = []
        for width in sorted({min(width, image.width) for width in (64, 160, 320, 640)}):
            height = round(image.height * width / image.width)
            filename = f"{source.stem}-{fingerprint}-{width}.webp"
            target = output / filename
            image.resize((width, height), Image.Resampling.LANCZOS).save(target, "WEBP", quality=84, method=6)
            variants.append({"url": "/players/responsive/" + filename, "width": width, "bytes": target.stat().st_size})
        manifest["/players/" + source.name] = {"width": image.width, "height": image.height, "variants": variants}
(root / "frontend/src/modules/archive/player-images.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
print(f"Generated responsive encodings for {len(manifest)} original portraits.")
