#!/usr/bin/env python3
"""Download official Hololive talent portraits into images/<member.id>.png.

Portraits come from the official talent pages (hololive.hololivepro.com/en/talents/):
each talent page ships a transparent full-body render (bg_<Name>_01.webp/png),
which this script crops into a square bust-up with a transparent background so
the card's theme color shows behind the member.

Usage:
    python fetch-images.py              # fetch every member found in data.js
    python fetch-images.py sora mio     # only re-fetch the given member ids
    python fetch-images.py --no-data    # do not rewrite image fields in data.js

Requires Pillow (pip install pillow).
"""

import argparse
import html
import io
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is required: pip install pillow")

ROOT = Path(__file__).resolve().parent
DATA_JS = ROOT / "data.js"
IMAGES_DIR = ROOT / "images"
LIST_URL = "https://hololive.hololivepro.com/en/talents/"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36"
)

OUTPUT_SIZE = 320        # square PNG edge length (2x the 96px card avatar)
MIN_BYTES = 1024         # anything smaller is treated as a failed download
HEAD_BAND_FRAC = 0.165   # top slice of the figure used to locate the head
BUST_SIDE_FRAC = 0.36    # crop side length relative to the figure height
TOP_PAD_FRAC = 0.03      # breathing room above the top of the figure
MIN_TRANSPARENT = 0.20   # renders with less transparency fall back to the thumb

# Per-member crop tweaks: "dx" shifts the crop horizontally as a fraction of the
# figure height (+ = crop moves right, centering a face that sits right of the
# figure's head-band centroid); "side" changes crop size relative to figure height.
OVERRIDES = {
    "miko": {"dx": 0.035},
    "iroha": {"dx": 0.035},
    "korone": {"dx": -0.06},
}

MEMBER_RE = re.compile(
    r'\{\s*id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*initials:\s*"[^"]*",\s*'
    r'color:\s*"[^"]*",\s*image:\s*"([^"]*)"\s*\}'
)
CARD_RE = re.compile(
    r'<li>\s*<a href="(https://hololive\.hololivepro\.com/en/talents/[^"]+)">\s*'
    r'<figure>\s*<img[^>]+src="([^"]+)"[^>]*>.*?<h3>\s*(.*?)<span',
    re.S,
)
BG_URL_RE = re.compile(
    r'https://hololive\.hololivepro\.com/wp-content/uploads/[^"\'\s]+?'
    r'(?:bg_[^"\'\s]+?\.(?:webp|png))'
)
PR_URL_RE = re.compile(
    r'https://hololive\.hololivepro\.com/wp-content/uploads/[^"\'\s]+?'
    r'(?:_pr-img_01\.(?:webp|png))'
)


def fetch(url, retries=2):
    last_err = None
    for attempt in range(retries + 1):
        try:
            req = Request(url, headers={"User-Agent": UA})
            with urlopen(req, timeout=30) as resp:
                return resp.read()
        except (HTTPError, URLError, TimeoutError) as err:
            last_err = err
            if attempt < retries:
                time.sleep(1 + attempt)
    raise last_err


def clean_name(name):
    name = html.unescape(name)
    name = re.sub(r"\[[^\]]*\]", " ", name)
    return " ".join(name.split())


def norm(name):
    return re.sub(r"[^a-z0-9]", "", clean_name(name).lower())


def load_members():
    text = DATA_JS.read_text(encoding="utf-8")
    return [
        {"id": mid, "name": name, "image": image}
        for mid, name, image in MEMBER_RE.findall(text)
    ]


def parse_talent_list(page_html):
    entries = {}
    for page_url, thumb_url, raw_name in CARD_RE.findall(page_html):
        name = clean_name(raw_name)
        entries[norm(name)] = {
            "name": name,
            "page_url": page_url,
            "thumb_url": thumb_url,
        }
    return entries


def parse_render_url(page_html):
    urls = [
        u for u in BG_URL_RE.findall(page_html)
        if not re.search(r"-\d+x\d+\.(?:webp|png)$", u)
    ]
    for u in urls:
        if "_01." in u:
            return u
    if urls:
        return urls[0]
    # Some pages (e.g. Akai Haato) ship the transparent render as _pr-img_01
    pr_urls = PR_URL_RE.findall(page_html)
    return pr_urls[0] if pr_urls else None


def bust_crop(im, side_frac=BUST_SIDE_FRAC, dx=0.0, pad_frac=TOP_PAD_FRAC):
    rgba = im.convert("RGBA")
    mask = rgba.getchannel("A").point(lambda v: 255 if v > 24 else 0)
    x0, y0, x1, y1 = mask.getbbox()
    cw, ch = x1 - x0, y1 - y0

    band_h = max(1, int(ch * HEAD_BAND_FRAC))
    band = mask.crop((x0, y0, x1, y0 + band_h))
    bw, bh = band.size
    px = band.load()
    sx = sy = n = 0
    for yy in range(0, bh, 2):
        for xx in range(0, bw, 2):
            if px[xx, yy]:
                sx += xx
                sy += yy
                n += 1
    cx = x0 + (sx / n if n else cw / 2) + dx * ch

    side = int(round(ch * side_frac))
    side = min(side, rgba.width, rgba.height)
    top = int(round(y0 - side * pad_frac))
    top = max(0, min(top, rgba.height - side))
    left = int(round(cx - side / 2))
    left = max(0, min(left, rgba.width - side))

    crop = rgba.crop((left, top, left + side, top + side))
    return crop.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.LANCZOS)


def save_png(im, path):
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    path.write_bytes(data)
    return len(data)


def process_member(member, entry):
    mid = member["id"]
    out_path = IMAGES_DIR / f"{mid}.png"
    override = OVERRIDES.get(mid, {})
    notes = []

    try:
        page_html = fetch(entry["page_url"]).decode("utf-8", errors="replace")
        render_url = parse_render_url(page_html)
    except Exception as err:
        render_url = None
        notes.append(f"talent page failed: {err}")

    if render_url:
        try:
            raw = fetch(render_url)
            if len(raw) < MIN_BYTES:
                raise ValueError(f"render too small ({len(raw)} bytes)")
            im = Image.open(io.BytesIO(raw))
            im.load()
            alpha = im.convert("RGBA").getchannel("A")
            hist = alpha.histogram()
            transparent = sum(hist[:16]) / (im.width * im.height)
            if transparent < MIN_TRANSPARENT:
                raise ValueError(f"render not transparent ({transparent:.2f})")
            out = bust_crop(
                im,
                side_frac=override.get("side", BUST_SIDE_FRAC),
                dx=override.get("dx", 0.0),
                pad_frac=override.get("pad", TOP_PAD_FRAC),
            )
            size = save_png(out, out_path)
            return mid, "ok", f"{size} bytes <- {render_url}"
        except Exception as err:
            notes.append(f"render failed: {err}")

    # Fallback: official square list thumbnail (opaque background, still valid)
    try:
        raw = fetch(entry["thumb_url"])
        im = Image.open(io.BytesIO(raw))
        im.load()
        out = im.convert("RGBA").resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.LANCZOS)
        size = save_png(out, out_path)
        notes.insert(0, "used list thumbnail fallback")
        return mid, "fallback", f"{size} bytes <- {entry['thumb_url']} ({'; '.join(notes)})"
    except Exception as err:
        return mid, "failed", "; ".join(notes + [f"thumb failed: {err}"])


def verify(mid):
    path = IMAGES_DIR / f"{mid}.png"
    if not path.exists():
        return False, "missing file"
    if path.stat().st_size < MIN_BYTES:
        return False, f"file too small ({path.stat().st_size} bytes)"
    try:
        with Image.open(path) as im:
            im.verify()
        with Image.open(path) as im:
            if im.format != "PNG" or im.size != (OUTPUT_SIZE, OUTPUT_SIZE):
                return False, f"unexpected format/size {im.format} {im.size}"
    except Exception as err:
        return False, f"invalid image: {err}"
    return True, "ok"


def update_data_js(members):
    text = DATA_JS.read_text(encoding="utf-8")

    def repl(match):
        mid = match.group(1)
        image = f"images/{mid}.png" if (IMAGES_DIR / f"{mid}.png").exists() else ""
        return match.group(0).replace(
            f'image: "{match.group(3)}"', f'image: "{image}"'
        )

    updated = MEMBER_RE.sub(repl, text)
    if updated != text:
        DATA_JS.write_text(updated, encoding="utf-8")
        return True
    return False


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("ids", nargs="*", help="only fetch these member ids")
    parser.add_argument("--no-data", action="store_true", help="skip rewriting data.js")
    args = parser.parse_args()

    members = load_members()
    if not members:
        sys.exit(f"No members parsed from {DATA_JS}")

    known_ids = {m["id"] for m in members}
    if args.ids:
        unknown = [i for i in args.ids if i not in known_ids]
        if unknown:
            sys.exit(f"Unknown member id(s): {', '.join(unknown)}")
        members = [m for m in members if m["id"] in set(args.ids)]

    IMAGES_DIR.mkdir(exist_ok=True)

    print(f"Fetching official talent list: {LIST_URL}")
    try:
        entries = parse_talent_list(fetch(LIST_URL).decode("utf-8", errors="replace"))
    except Exception as err:
        sys.exit(f"Could not download talent list: {err}")
    print(f"Found {len(entries)} official talent entries\n")

    matched, unmatched = [], []
    for m in members:
        entry = entries.get(norm(m["name"]))
        if entry:
            matched.append((m, entry))
        else:
            unmatched.append(m)

    results = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(process_member, m, e) for m, e in matched]
        for fut in futures:
            results.append(fut.result())

    failed = []
    print("Results:")
    for mid, status, detail in sorted(results):
        ok, reason = verify(mid)
        if not ok:
            status, detail = "failed", f"verification: {reason}"
        label = {"ok": "OK      ", "fallback": "FALLBACK", "failed": "FAILED  "}[status]
        print(f"  [{label}] {mid:<12} {detail}")
        if status == "failed":
            failed.append(mid)

    for m in unmatched:
        print(f"  [FAILED  ] {m['id']:<12} no official talent page matched '{m['name']}'")
        failed.append(m["id"])

    if not args.no_data:
        changed = update_data_js(load_members())
        print(f"\ndata.js image fields {'updated' if changed else 'already up to date'}")

    print(f"\nDone: {len(results) - len(failed)}/{len(members)} portraits ready in {IMAGES_DIR}")
    if failed:
        print("Failed members (add manually to images/<id>.png):")
        for mid in failed:
            print(f"  - {mid}")
        sys.exit(1)


if __name__ == "__main__":
    main()
