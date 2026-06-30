# Misty Mushroom — Website

A single-page site for Misty Mushroom (Visakhapatnam): naturally grown, chemical-free,
in-house mushrooms with live temperature & humidity monitoring.

## Run locally
From this folder:

```bash
python3 -m http.server 8765
```

Then open **http://localhost:8765/**

## What's inside
- `index.html` — the page
- `styles.css` — styling
- `script.js` — scroll-scrubbed hero + animations
- `assets/frames/` — 79 image frames of your video (the hero scrubs through these as you scroll;
  the slow, zoomed middle stretch — frames 35–60 — is the key growth moment)
- `assets/img/` — logos (icon, white versions, full logo)

## The hero (scroll-synced video)
Your 4.6s clip was HEVC, which doesn't play in Chrome/Firefox. So it was converted to an
**image sequence** that a `<canvas>` scrubs through on scroll — smooth on every browser and phone.
Captions fade in/out in sync with the mushroom growing.

### If you ever change the video
Re-extract frames (needs ffmpeg):

```bash
ffmpeg -y -i YOUR_VIDEO.mp4 -vf "fps=24,scale=1100:-2" -q:v 4 assets/frames/frame_%03d.jpg
```

Then update `FRAME_COUNT` at the top of `script.js` to the new frame count.

## Contact details (used across the site)
- Phone / WhatsApp: **+91 73828 32007**
- Address: **Visakhapatnam, 530027**

## Deploy (free options)
Drag this folder onto **Netlify Drop** (app.netlify.com/drop) or **Vercel**, or use GitHub Pages.
It's fully static — no build step needed.
