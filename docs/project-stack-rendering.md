# Project stack rendering

## Pinning and titles

The grid sizes every row to the tallest card. This gives the sticky cards a
shared release point at the footer, even when a launch film needs more room
than a screenshot. On short screens the pin position lets the bottom of the
card scroll into view.

A resize observer measures the rows and video offsets. During scrolling,
[ProjectStack](../components/ProjectStack.tsx) reads the stack position once
per frame. A 16px buffer on either side of the highlight line prevents rapid
switching on small reversals. Keep the gap inside each row as step padding.

The title and its accent copy share a grid cell. Crossfading their opacity
avoids repainting the text in a different color every frame. Assistive
technology reads the name once. Glee’s icon uses the same layout slot as
its neighbors and scales the artwork independently.

## Glow textures

The ambient glow is an image with a transparent center, painted outside the
card using a nine-slice border. The tighter glow is a box shadow. Neither layer
uses a live DOM blur, SVG filter graph, negative stacking order, or solid accent
fill behind the entire card. The accent colors, Gaussian fade distances, and
theme-specific opacity are derived from the existing glow design.

Generate glow images from the accents in `data/projects.ts` with this command.

```sh
node scripts/generate-project-glows.mjs
```

Run this when adding or changing an accent, then include the generated
`public/glows/` files. It uses Sharp, which is already installed with Next.js.
The PNGs retain fine deterministic dithering and fade to zero alpha at their
outer edge. Their interiors are transparent even if a card surface is briefly
not painted. Keep the 192px outset / 320px slicing geometry in sync between the
generator and `app/globals.css`.

## Video playback

Decorative loops hold the poster or last frame during scrolling and resume
after 140ms without significant movement. The zoom applies to the shared
poster and video wrapper. Interactive films can play while scrolling.

`data-covered` pauses playback when the next card obscures the video.
On reversal, 48px must reappear before the player can restart. This prevents
small movements at the pin from repeatedly seeking a film to the beginning.
Reduced motion keeps previews paused and leaves manual film controls available.

## Regression check

With Google Chrome installed, run `npm run build` and `npm start`. In a second
terminal run `npm run test:scroll`. The test scrolls down and back at five
viewport sizes, checking title position, highlight order, hidden playback
and the shared release at the footer. For frame timing, record a separate
performance trace with continuous wheel input on the target device.
