# Shop-owner promo video (9:16, Arabic)

This folder holds an animated 1080×1920 video, synced to `voiceover-ar.mp3` (the ElevenLabs recording, 71 s).
`index.html` draws each frame from a time value, and `render.js` captures 30 frames per second with Playwright and sends them to ffmpeg.

## Render

```bash
cd marketing/video
node render.js "$PWD" "$PWD/out.mp4" 30
```

To check a few frames before a full render, save stills at chosen times (in seconds):

```bash
node render.js "$PWD" /tmp 30 9,29.5,52
```

## Bellante logo

The Bellante card shows a plain text wordmark until the official logo is added. To add it:

1. Put the official file in this folder, for example `bellante-logo.svg` or a high-resolution PNG.
2. Set `window.CFG = { bellanteLogo: 'bellante-logo.svg' };` in `config.js`.
3. Render again.

Show Bellante as an example of a well-known fabric brand, not as a partner, unless there is a written agreement. Get their approval before the video is published outside management.

## Timing

The scene start times are in `SCENES` and the subtitles are in `SUBS`, both in `index.html`. Both are matched to the pauses in the recording. If the voiceover is regenerated, update these times.

The app screens (`full-*.png`, `hdr.png`) are real screenshots taken at 390 px wide with sample data.
