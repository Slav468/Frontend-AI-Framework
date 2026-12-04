---
name: Canvas
description: Canvas 2D rendering done right — DPR-aware sizing, render loops, layering, hit-testing and when WebGL/OffscreenCanvas enters.
tier: extended
tags:
  - javascript
  - ui
---

# Canvas

Canvas is an immediate-mode raster: draw every frame, keep no scene. The
discipline is sizing, the render loop, and knowing when to step up to WebGL.

## When To Use

- Pixel-level drawing, charts/diagrams with thousands of marks, image
  manipulation, signatures/whiteboards, games with 2D scenes. Not for: static
  graphics (SVG/DOM is zoomable, accessible, CSS-animatable), or 3D (WebGL/
  Three.js directly).

## The mechanics that matter

- **Sizing/DPR**: canvas backing store sized to `cssSize × devicePixelRatio`,
  then `ctx.scale(dpr, dpr)` — otherwise blurry on HiDPI. Re-scale on resize;
  never stretch via CSS alone.
- **Render loop**: `requestAnimationFrame`, never `setInterval`. Redraw only
  dirty regions when the scene is big; stop the loop when nothing changes
  (cancel the next frame) — an always-on rAF burns battery.
- **Layering**: static background + dynamic foreground on separate stacked
  canvases beats redrawing everything per frame.
- **State hygiene**: `save()`/`restore()` around transforms and styles; a
  leaked `translate`/`rotate` compounds into invisible bugs.
- **Hit-testing**: canvas pixels are not DOM — implement hit tests
  (`isPointInPath`, spatial index) or keep an offscreen scene model;
  `pointer-events` fallbacks and an accessible DOM alternative (visually
  hidden table/text) for meaningful data (see `rules/ui/accessibility.md`).
- **Heavy work**: `OffscreenCanvas` + `transferControlToOffscreen()` moves
  rendering into a worker (`skills/javascript/web-workers`); WebGL for >5–10k
  animated objects or shader effects.

## Rules

- Resize/`visibilitychange` handled: re-scale on resize, pause the loop when
  the tab or canvas is hidden.
- Text on canvas: measure with `ctx.measureText` — no hardcoded glyph widths;
  fonts are loaded before first draw (`document.fonts.ready`).
- Export/security: `canvas.toBlob`/`captureStream` fail on tainted canvases —
  cross-origin images need `crossOrigin="anonymous"` + CORS before draw.
- Memory: ImageBitmaps, gradients and patterns are reused, not recreated per
  frame; large offscreen buffers are released on teardown.

## Checkpoints

- Backing store DPR-correct and re-scaled on resize; loop pauses when hidden.
- Transform/style state balanced (`save`/`restore`); no per-frame allocation
  storms.
- Interaction has hit-testing; meaningful data has a non-canvas fallback.
- Cross-origin draws planned for export (no taint surprises).

## Done-when

- Rendering is sharp at the device pixel ratio, the loop costs nothing when
  idle, interaction and accessibility fallbacks exist, and heavy scenes
  justify (or already use) the worker/WebGL escalation.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
