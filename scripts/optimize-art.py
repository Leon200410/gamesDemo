"""Batch-optimize shared/art images into responsive WebP files and 128x128 game icons.

Usage:
    python scripts/optimize-art.py
"""

from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "shared" / "art"
ICON_DIR = ART_DIR / "icons"

ICON_STEMS = [
    "cover-merge",
    "luna-idol",
    "victoria-boss",
    "story-suwan",
    "cover-tycoon",
    "cover-party",
    "exam-rush-cover",
]

MAX_LANDSCAPE_W = 960
MAX_PORTRAIT_W = 640
ICON_SIZE = 128
WEBP_QUALITY = 80
WEBP_METHOD = 6


def make_square_icon(img: Image.Image, size: int = ICON_SIZE, focus_y: float = 0.26) -> Image.Image:
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    max_top = h - side
    top = int(round(max_top * focus_y))
    top = max(0, min(max_top, top))
    cropped = img.crop((left, top, left + side, top + side))
    return cropped.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    if not ART_DIR.exists():
        raise SystemExit(f"Missing art directory: {ART_DIR}")
    ICON_DIR.mkdir(parents=True, exist_ok=True)

    sources = sorted(
        p for p in ART_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png"}
    )
    if not sources:
        print("No source JPG/PNG files found in shared/art.")
        return

    total_before = 0
    total_after = 0
    total_icons = 0

    print(f"{'File':<24} {'Before':>9} {'After':>9} {'Dim':>11} {'Ratio':>8}")
    print("-" * 66)

    for src in sources:
        before_bytes = src.stat().st_size
        total_before += before_bytes

        with Image.open(src) as raw:
            img = ImageOps.exif_transpose(raw).convert("RGB")
            w, h = img.size
            max_w = MAX_LANDSCAPE_W if w >= h else MAX_PORTRAIT_W
            if w > max_w:
                new_h = int(round(h * (max_w / w)))
                resized = img.resize((max_w, new_h), Image.Resampling.LANCZOS)
            else:
                resized = img

            out_path = ART_DIR / f"{src.stem}.webp"
            resized.save(out_path, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
            after_bytes = out_path.stat().st_size
            total_after += after_bytes
            ratio = (1.0 - after_bytes / before_bytes) * 100.0 if before_bytes else 0.0
            print(
                f"{out_path.name:<24} {before_bytes/1024:>7.1f}KB {after_bytes/1024:>7.1f}KB "
                f"{resized.width:>4}x{resized.height:<4} {-ratio:>6.1f}%"
            )

            if src.stem in ICON_STEMS:
                icon = make_square_icon(img, ICON_SIZE, focus_y=0.26)
                icon_path = ICON_DIR / f"{src.stem}.webp"
                icon.save(icon_path, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
                icon_bytes = icon_path.stat().st_size
                total_icons += icon_bytes
                print(
                    f"  └─ icons/{icon_path.name:<15} {'':>9} {icon_bytes/1024:>7.1f}KB "
                    f"{icon.width:>4}x{icon.height:<4}"
                )

    print("-" * 66)
    overall = (1.0 - total_after / total_before) * 100.0 if total_before else 0.0
    print(
        f"Main images: {total_before/1024:.1f}KB -> {total_after/1024:.1f}KB "
        f"({-overall:.1f}%) | 7 icons: {total_icons/1024:.1f}KB | "
        f"Combined: {(total_after + total_icons)/1024:.1f}KB"
    )


if __name__ == "__main__":
    main()
