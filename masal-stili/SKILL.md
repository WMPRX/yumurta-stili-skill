---
name: masal-stili
description: Make a short animated film (16:9 or vertical) in the "masal" style: about 4-heads-tall chibi characters with 2D drawn faces, black ball hands and stick legs, in a hand-painted, partly low-poly 3D world; every shape outlined in dark violet ink, warm practical lights (candles, lamps, lanterns) with broad bloom against a cool violet night, embedded 2D effects (spark streaks, comic sparkle stars, zigzag lightning), a hard cut about every 2 s and a camera that never stands still. three.js + Canvas 2D + puppeteer frame capture. Use when the user asks for "masal stili", "chibi büyücü animasyonu", "the witch-room style", or wants to recreate this reference look with their own characters.
---

# Masal stili (three.js + Canvas 2D, frame capture)

Sample: `stories/kazan/`, wordless, 17.5 s, 1920×1080, nine shots. The cast is in `CAST`.

The measured and observed style is in `STIL_KITABI.md`; read it before writing anything. The reference was watched by Gemini 4 Neon through the `agy-neon-medya` skill (full report: `analiz/neon.md`) and measured frame by frame with `tools/olc.py` (`analiz/veri/olcu_referans.json`).

## Rules

- **The style, not the content.** Never copy the reference's characters, story, sets or frames. Copy only proportions, line, light, colour, editing and camera. Every story gets its own cast.
- **Editing:** hard cuts only. Median shot 1.8 s (1.1-3.6). The climax is the longest shot. Structure: a three-shot hook in the first 5 s, a scale jump, a four-shot mini arc, a calm wide closing shot.
- **Camera:** no shot is static. Each shot is one smooth push or pull (about 0.28 % of image scale per frame; pushes and pulls about equally often), with a little truck, tilt or orbit. Dutch 4-8° for magic and chaos. Shake (`kick`) only on impacts. The climax push accelerates (`ease: 'accel'`).
- **Characters:** about 4 heads tall without the hat; soft, noseless ball head in pale lavender-white; the face is DRAWN (yuz.js); dark ball hands on thin wrists, no fingers; thin dark stick legs, optional chunky boots; huge hats (brim about twice the shoulder width); chunky hair locks; painted clothes with folds, stitches and patches.
- **Acting is in the face.** Every shot carries 2-3 expressions. Put a blink (`blinkAt(t, seed, [swaps])`) or a one-frame squash (`face.squash`) in front of each change, and hold reactions for 6-8 frames. Bodies move smoothly at 30 fps: no 12 fps stepping, no rubber squash on bodies.
- **Ink on everything** near and middle distance: characters heavier (`userData.ink` 1.6), the world 1, a monster 1.9. Dark violet-black (`#120a16`), never pure black. Far things lose their lines in the fog.
- **Shading:** soft painted light with real soft cast shadows. NEVER 2-tone cel. Shadows go violet, navy or burgundy, never grey. A motivated rim light on every character (`pose({ rim: { color, k } })`).
- **Light:** every set shows its sources (candle, lamp, lantern, window, string lights, a crystal). Warm sources against a cool fill. Only light sources glow: give them an HDR colour (`hdr(hex, k)` with k > 1). A lit white surface must stay under about 1.1 or it blooms too.
- **Colour per shot:** a room can change mood at a cut: warm amber, pink ritual, blood red, golden dusk. Full-screen colour flashes (4-6 frames) on the big moments (`look.flash`, `look.flashColor`). Heavy violet vignette (corners about half the centre).
- **Effects** are 2D graphics placed in the 3D world: `Streaks`, `Bursts` (✺), `lightning`, `twinkles`, `Debris`, `beam`, `shockLines`.
- **Low-poly where nature is:** rocks, island undersides, crystals and tree crowns are flat-shaded. Furniture and heads are smooth.
- **Sound and text are optional.** The reference is silent and has no captions. With a voice, use `voice/words.json` + `CAPTIONS` (tools as in the root yumurta stili).

## Pipeline

1. **Read** `STIL_KITABI.md`, then `analiz/neon.md` §2-5 for whatever you are about to build.
2. **Story.** Short, visual, wordless or nearly so. Write the nine (or so) shots as a table first: time, place, who, what happens, the faces (2-3 per shot), the camera move, the colour of the shot. Keep the measured shot lengths (sum ≈ 15-20 s for a teaser; for a longer short, repeat the arc).
3. **Cast.** In `stories/<name>/story.js` export `CAST = { key: options }` for `new Chibi(scene, options)`:
   - `hair: { color, style: 'spiky'|'bob'|'curly'|'none' }`, `ears: 'elf'`, `beard`, `glasses`, `iris`, `eyeH`
   - `hat: { type: 'witch'|'cap'|'hood'|'none', color, band, bend:[x,z], tall, goggles, patches, pattern, accent }`
   - `robe: { color, sleeve, len: 'long'|'short', width, pattern: 'stars'|'dots'|'swirls'|'stripes'|'checks', accent, trim, apron, patches, patchColor, tattered }`
   - `scarf`, `belt`, `bottles: [colours]`, `boots`, `gloves`, `rimColor`

   Check every face before rendering:
   ```bash
   cd engine && node render.mjs ifade-sayfasi --cast=<name> --stills=0
   ```
   This writes `stories/ifade-sayfasi/out/stills.jpg`: every character × ten expressions.
4. **Sets.** One group per set, far apart in x (`BX = 100`); show only the current one in `frame()`. Build from `props.js`:
   - `candle`, `cauldron`, `shelf`, `plant`, `books`, `table`, `deskLamp`, `crystal`, `rock`, `chalkCircle`
   - `windowSky`, `wallPoster`, `stringLights`, `herbs`, `island`, `tower`, `tree`, `staff`, `spoon`

   And from the textures of `boya.js`: `planks`, `plaster`, `stones`, `fabric`, `painted`, `poster`, `nightSky`, `duskSky`.

   Every big wall carries something (shelves with jars, posters, herbs, a window). Lights per set:
   - a cool `HemisphereLight` (about 0.8, blue-violet sky, violet-burgundy ground)
   - one shadow-casting warm key (`SpotLight`, decay 0, about 4)
   - small warm `PointLight`s on candles and lamps (0.7-1.1)
   - the window's cool `SpotLight`
5. **Shots.** `new Shots([...])` from `kamera.js`, one entry per shot. Add `kick(t, amp, dur)` on impacts.
6. **Per-shot look** (returned by `frame()`): `{ focus, coc, range, sat, vignette, vigColor, lift, tint, flash, flashColor, bloom, bloomAt, ink, inkPx }`.
   - Close-ups: `coc` 6-8 px with the focus on the face.
   - A red room: `tint`, a dark red `vigColor` and a red key; switch it at the cut.
7. **Acting.** Each frame, for each character, call `pose({ x, y, z, yaw, lean, tilt, hover, squash, head:[yaw,pitch,roll], armR:[fwd,out,twist], armL, legR, legL, rim, face })`.
   - `face` takes `{ eyes, mouth, brows, lid, gx, gy, open, blush, sweat, stress, anger, tears, squash }`.
   - Its right hand is `hold(0, obj)` and is on -x. Pin hand-held props with `hold()`, never by hand-typed positions.
8. **Stills, then a draft.**
   ```bash
   cd engine
   node render.mjs <name> --stills=<one second per shot> --scale=.5
   node render.mjs <name> --scale=.5
   python ../tools/olc.py ../stories/<name>/out/<name>_x0.5.mp4 ../analiz/veri/olcu_<name>.json
   python ../tools/karsilastir.py ../analiz/veri/olcu_referans.json ../analiz/veri/olcu_<name>.json
   ```
   The second command prints both measurements side by side (STIL_KITABI §2, §6, §10). Too static a camera, thin ink, a vignette darker than 0.45 or too little violet are the usual misses. Note that a full-frame colour flash or a face swap in a big close-up can count as an extra cut. Then watch the draft from start to end.
9. **Final.** `node render.mjs <name>` writes `stories/<name>/out/<name>.mp4` (crf 16; with `audio/mix.wav`, AAC 256k).

Setup: `cd engine && npm install`; ffmpeg; Chrome or Chromium (`CHROME_PATH`). Python 3 with numpy for `tools/olc.py`. As root (containers) the renderer adds `--no-sandbox` itself; without a GPU Chrome uses SwiftShader (about 1 s per frame at half size, 4 s at full).

## Checks for every still

- A face that reads: eyes not hidden by bangs or a hat brim, no glare on the head (head brighter than ~0.9 = lights too strong).
- Only light sources bloom: if clothes or walls glow, lower the lights or raise `bloomAt`.
- Shadows violet or navy, not grey or brown. The darkest pixels are violet-black, not neutral black.
- Lines on characters thicker than on the world; no lines on far islands in the fog.
- A foreground object past the lens is soft (lens `coc`) and does not cover the face (shot 3 of Kazan hit this).
- A character standing in a heap or behind a prop still shows head and hands (Kazan's shot 7 first buried Fındık).

## Gotchas (all hit while making Kazan)

- **No sRGB encode = everything red and dark.** The targets are linear; `post.js` encodes at the end (`pow(c, 1/2.2)`), then grades. Textures are painted as display colours.
- **Heads blow out.** Several warm lights add up above 1 on a pale head, which then blooms. Keep the key about 4, candles under 1, and the skin `#ecdff0` rather than white.
- **Hair locks over the eyes.** Locks are aimed from the crown down the forehead with a right-handed basis (x, −dir, normal). A left-handed matrix turns them into a band across the eyes.
- **A beard that covers the mouth.** Start the beard BELOW the drawn mouth (mouth at −0.48 head radii).
- **Instanced meshes in the ink pass.** The normal pass must apply `instanceMatrix`, or every chip of a debris cloud is drawn at the origin and erases the lines there.
- **The face never gets a line.** The face shell lives on layer 2 (colour only), with `depthWrite: false`. Put it on layer 0 and the ink pass outlines the face disc.
- **A huge foreground candle.** Place foreground objects off the line between the lens and the face, toward a frame edge.
