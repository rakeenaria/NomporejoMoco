"""
Upgrade sampul buku beresolusi rendah (< 550 px) menjadi resolusi HD (~800 px)
dengan mengekstrak Halaman 1 dari file PDF cetak resmi di portal BUDI Kemendikdasmen.
"""

import json
import re
import struct
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parent.parent
ENRICHED_PATH = ROOT / "src" / "data" / "enriched_books.json"
COVERS_DIR = ROOT / "public" / "images" / "covers"
MIN_TARGET_WIDTH = 550
RENDER_WIDTH = 800


def get_image_width(path: Path) -> int:
    if not path.exists():
        return 0
    data = path.read_bytes()
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        w, _ = struct.unpack(">II", data[16:24])
        return w
    if data[:2] == b"\xff\xd8":
        i = 2
        while i < len(data):
            while i < len(data) and data[i] != 0xFF:
                i += 1
            while i < len(data) and data[i] == 0xFF:
                i += 1
            if i >= len(data):
                break
            marker = data[i]
            i += 1
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                _, w = struct.unpack(">HH", data[i + 3 : i + 7])
                return w
            if i + 2 > len(data):
                break
            length = struct.unpack(">H", data[i : i + 2])[0]
            i += length
    return 0


def upgrade_single(book_id: str, entry: dict):
    source_url = entry.get("source_url")
    if not source_url or "budi.kemendikdasmen.go.id" not in source_url:
        return book_id, False, "no BUDI source_url", None

    try:
        req = urllib.request.Request(source_url, headers={"User-Agent": "Mozilla/5.0"})
        html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
        pdfs = re.findall(
            r'https?://budi\.kemendikdasmen\.go\.id/storage/(?:book|content)/[^\s"\'<>]+\.pdf',
            html,
            re.I,
        )
        if not pdfs:
            return book_id, False, "no PDF link on page (possibly audio/video only)", None

        pdf_req = urllib.request.Request(pdfs[0], headers={"User-Agent": "Mozilla/5.0"})
        pdf_bytes = urllib.request.urlopen(pdf_req, timeout=45).read()

        pdf = pdfium.PdfDocument(pdf_bytes)
        try:
            page = pdf[0]
            pw, ph = page.get_size()
            # If PDF page 1 is a double-page cover spread (width > 1.35 * height), render higher and crop right half
            is_spread = pw > ph * 1.35
            scale = (RENDER_WIDTH * 2 if is_spread else RENDER_WIDTH) / max(1.0, pw)
            bitmap = page.render(scale=scale)
            pil_img = bitmap.to_pil().convert("RGB")
            if is_spread:
                w, h = pil_img.size
                pil_img = pil_img.crop((w // 2, 0, w, h))
        finally:
            pdf.close()

        COVERS_DIR.mkdir(parents=True, exist_ok=True)
        out_path = COVERS_DIR / f"book-{book_id}.jpg"
        pil_img.save(out_path, "JPEG", quality=88, optimize=True, progressive=True)

        # Clean up superseded PNG in covers dir if we switched extension
        old_url = entry.get("cover_url") or ""
        if old_url.startswith("/images/covers/") and old_url.endswith(".png"):
            old_file = ROOT / "public" / old_url.lstrip("/")
            if old_file.exists() and old_file != out_path:
                old_file.unlink()

        new_url = f"/images/covers/book-{book_id}.jpg"
        kb = round(out_path.stat().st_size / 1024, 1)
        return book_id, True, f"{pil_img.size[0]}x{pil_img.size[1]} ({kb} KB){' [spread-cropped]' if is_spread else ''}", new_url
    except Exception as exc:
        return book_id, False, str(exc), None


def main():
    enriched = json.loads(ENRICHED_PATH.read_text(encoding="utf-8"))
    targets = []

    for bid in sorted(enriched.keys(), key=int):
        cover_url = enriched[bid].get("cover_url")
        if not cover_url:
            continue
        p = ROOT / "public" / cover_url.lstrip("/")
        w = get_image_width(p)
        if w < MIN_TARGET_WIDTH:
            targets.append((bid, enriched[bid], w))

    print(f"Found {len(targets)} covers with width < {MIN_TARGET_WIDTH}px to upgrade...")

    upgraded = 0
    skipped = []
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {pool.submit(upgrade_single, bid, entry): (bid, old_w) for bid, entry, old_w in targets}
        for fut in as_completed(futures):
            bid, old_w = futures[fut]
            _, ok, info, new_url = fut.result()
            if ok and new_url:
                enriched[bid]["cover_url"] = new_url
                upgraded += 1
                print(f"  [OK]   ID {bid:>2}: {old_w}px -> {info}")
            else:
                skipped.append((bid, old_w, info))
                print(f"  [SKIP] ID {bid:>2} ({old_w}px): {info}")

    ENRICHED_PATH.write_text(json.dumps(enriched, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDone! Upgraded {upgraded}/{len(targets)} covers to HD.")
    if skipped:
        print("Skipped:", skipped)


if __name__ == "__main__":
    main()
