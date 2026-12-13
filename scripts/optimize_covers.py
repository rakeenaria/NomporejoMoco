"""
Generate lightweight WebP copies of the book covers for the website.

The originals in public/images/covers are up to 800px wide and 60-520 KB each,
while the catalog shows them at roughly 170-230px. The frontend
(src/utils/covers.ts) automatically serves these copies instead:

  public/images/covers/webp/book-<id>-320.webp   catalog cards, regular screens
  public/images/covers/webp/book-<id>-480.webp   catalog cards, phones / retina
  public/images/covers/webp/book-<id>-800.webp   3D book (hero & detail), retina

Run it again after adding or replacing a cover (only changed covers are redone):
  python scripts/optimize_covers.py
Requires Pillow: pip install pillow
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
COVERS_DIR = ROOT / "public" / "images" / "covers"
OUT_DIR = COVERS_DIR / "webp"
SOURCE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

# width -> WebP quality. Keep the widths in sync with src/utils/covers.ts.
VARIANTS = {320: 75, 480: 75, 800: 80}


def flatten_to_rgb(image: Image.Image) -> Image.Image:
    """Put transparent covers on white, otherwise they would turn black."""
    if image.mode == "RGB":
        return image
    rgba = image.convert("RGBA")
    background = Image.new("RGB", rgba.size, (255, 255, 255))
    background.paste(rgba, mask=rgba.getchannel("A"))
    return background


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sources = sorted(
        p for p in COVERS_DIR.iterdir() if p.is_file() and p.suffix.lower() in SOURCE_EXTENSIONS
    )

    processed = 0
    for source in sources:
        targets = {width: OUT_DIR / f"{source.stem}-{width}.webp" for width in VARIANTS}
        source_mtime = source.stat().st_mtime
        if all(t.exists() and t.stat().st_mtime >= source_mtime for t in targets.values()):
            continue

        with Image.open(source) as original:
            image = flatten_to_rgb(original)
            for width, quality in VARIANTS.items():
                target_width = min(width, image.width)  # never upscale small originals
                target_height = round(image.height * target_width / image.width)
                resized = (
                    image
                    if target_width == image.width
                    else image.resize((target_width, target_height), Image.LANCZOS)
                )
                resized.save(targets[width], "WEBP", quality=quality, method=6)
        processed += 1

    original_bytes = sum(p.stat().st_size for p in sources)
    webp_bytes = sum(p.stat().st_size for p in OUT_DIR.glob("*.webp"))
    print(
        f"{processed} of {len(sources)} covers (re)generated. "
        f"Originals: {original_bytes / 1048576:.1f} MB, "
        f"WebP copies ({len(VARIANTS)} sizes each): {webp_bytes / 1048576:.1f} MB"
    )


if __name__ == "__main__":
    main()
