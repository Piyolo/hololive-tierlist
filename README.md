# Hololive Tier List (Static HTML / CSS / JS)

A minimalist dark-mode drag-and-drop Hololive tier list with pre-made **S–F** tiers and members grouped by generation/unit. Every member card shows a square bust-up portrait over the member's theme color, with all images stored locally in `images/` so the site works offline.

## How to Use
1. Open `index.html` in any modern browser (or serve the folder with a local HTTP server).
2. **Manual ordering:** Drag members from the grouped pool into any tier row, and drag cards inside or across tiers to set the exact order.
   - Hover the **left half** of a card to drop **before** it, or the **right half** to drop **after** it (a thin blue bar marks the insertion point).
   - Drop on empty space in a tier to append the member to the end of that tier.
   - Drop on the Member Pool to remove the member from its tier — it returns to its original group.
   - Card order is never auto-sorted; the exact drop order persists across refreshes.
3. **Quick remove:** Hover a ranked card and click the small **×** in its top-right corner to send it straight back to its original group in the Member Pool. On touch devices the × is shown dimly at all times.
4. **Auto-wrapping tiers:** When a row fills up, it automatically expands vertically to 2+ lines without splitting the tier.
5. **Tier controls:**
   - Click any tier label (e.g. `S`, `A`) to **rename** it inline.
   - Use **▲ / ▼** on the right side of a row to **reorder** tiers.
   - Use **✕** to delete a tier (members return to the pool).
   - Click **+ Add Tier** to append a new tier row.
6. **Pool tools:** Search filters by member or group name; the **Show Alumni** toggle hides/shows the Alumni / Affiliates group.
7. Changes save automatically in your browser's `localStorage` (`hololive_tierlist_v1`) as ordered `members` arrays per tier. Boards saved by older versions (which used a `placements` object) are migrated automatically on load without losing their current arrangement.

## Mobile & Touch
The layout adapts down to small phones (cards shrink at ≤640px and ≤480px, tier controls stay reachable, the search field goes full-width). Because browsers don't support HTML5 drag-and-drop with touch, touch devices use a tap-to-place flow instead:

1. **Tap a member card** to pick it up (it gets a blue outline and a hint bar appears at the bottom).
2. Then tap a destination:
   - Empty space in a **tier** row → adds the member to the end of that tier.
   - The **left or right half** of a card inside a tier → inserts before or after that card.
   - The **Member Pool** → returns a ranked member to its original group (tapping another pool card while a pool card is selected switches the selection).
3. Tap the selected card again, press **Cancel**, or press `Esc` to cancel.

On touch devices the quick **×** remove button is larger and always dimly visible on ranked cards. The tap-to-place flow only activates for touch/pen input — mouse users keep drag-and-drop.

## Member Portraits (`images/`)
All portraits in `images/` were downloaded from the official Hololive talent pages (`hololive.hololivepro.com/en/talents/`). Each file is a 320×320 transparent PNG cropped to a square bust-up, saved as `images/<member.id>.png`, and referenced by the member's `image` field in `data.js`. The member's `color` shows behind the transparent background, and if an image ever fails to load the card falls back to the member's initials over that color.

### Re-running the fetch script
Requires Python 3 and Pillow (`pip install pillow`).

```bash
python fetch-images.py            # refresh every member in data.js and update image fields
python fetch-images.py sora mio   # re-fetch only the given member ids
python fetch-images.py --no-data  # download images without touching data.js
```

The script matches each member name in `data.js` against the official talent list, downloads the transparent full-body render from the talent's page, auto-crops it to a square bust-up, validates every saved file (> 1 KB, valid PNG), and prints any members that failed so they can be filled in manually. If a member's face sits off-center after a re-fetch, add a crop tweak for that id to `OVERRIDES` at the top of the script (e.g. `"miko": {"dx": 0.035}`).

### Replacing an individual portrait manually
1. Drop your own portrait into `images/` using the member's id as the filename, e.g. `images/sora.png` (PNG/WebP with a transparent background works best; a square image around 320×320 is ideal).
2. If you use a different filename or format, update that member's `image` field in `data.js`, e.g. `image: "images/sora.webp"`.
3. Reload `index.html` — cards use `object-fit: cover; object-position: top center`, so keep the head near the top of the image.
