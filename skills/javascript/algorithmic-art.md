---
name: Algorithmic Art
description: Creating generative art and algorithmic visuals using JavaScript Canvas, SVG, or TypeScript. Covers canvas configuration, color palettes, animation loops, and reproducible random generation.
tier: core
tags:
    - javascript
    - art
    - generative
    - canvas
    - typescript
    - creative
category: javascript
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT use Math.random() without seed — unreproducible results.'
    - 'Do NOT skip cleanup — canvas memory leaks crash long-running animations.'
    - 'Do NOT ignore accessibility — provide text alternatives for generative art.'
examples:
    - label: 'Generative art with seeded randomness'
      input: 'Create animated geometric pattern with seed 42'
      output: 'Canvas component with seeded random, animation loop, seed-based reproduction, accessibility label'
---

# Algorithmic Art

## Purpose

Create generative art and algorithmic visuals using JavaScript Canvas, SVG, or TypeScript with reproducible randomness, animation loops, and accessibility considerations.

## When To Use

- Creating generative art or visualizations
- Building data visualizations with artistic elements
- Creating interactive visual experiences
- Designing background animations or visual effects
- Needing resolution-independent graphics (SVG) or pixel art (Canvas)

## Method

### Canvas Configuration

```typescript
interface CanvasConfig {
    width: number;
    height: number;
    pixelRatio?: number;
    backgroundColor?: string;
    resize?: 'contain' | 'cover' | 'stretch';
}
```

### Color Palette

```typescript
interface Palette {
    primary: string; // hex or CSS color
    secondary: string;
    accent: string;
    background: string;
}
```

### Common Parameters

- **frames** — Number of animation frames (0 = static)
- **duration** — Animation duration in seconds
- **fps** — Frames per second (default 60)
- **seed** — Random seed for reproducibility
- **format** — Output format: 'svg' | 'canvas'

### React Component Example

```tsx
function AlgorithmicArt({ width = 800, height = 600 }: { width?: number; height?: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isRunning, setIsRunning] = useState(false);

    useEffect(() => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d')!;
        canvas.width = width * (pixelRatio || 1);
        canvas.height = height * (pixelRatio || 1);

        // Drawing logic here...

        setIsRunning(true);
    }, [width, height]);

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className='art-canvas'
        />
    );
}
```

### Animation Loop

```typescript
const animate = (time: number) => {
    // Update state based on time
    requestAnimationFrame(animate);
};

requestAnimationFrame(animate);
```

### Seeded Random

```typescript
function createSeededRandom(seed: number) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}
```

### Color Utilities

```typescript
function hexToRgb(hex: string): [number, number, number] {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
        : [0, 0, 0];
}

function rgbToHex(r: number, g: number, b: number): string {
    return (
        '#' +
        [r, g, b]
            .map((x) => {
                const h = x.toString(16);
                return h.length === 1 ? '0' + h : h;
            })
            .join('')
    );
}
```

## Checkpoints

- Canvas initializes without errors on mount
- Art is resolution-independent or properly scaled
- Animation runs at target FPS (or gracefully degrades)
- Random seed produces reproducible results when specified
- Color palette is consistent and harmonious
- No memory leaks in long-running animations
- Types are explicit, no `any` types in examples
- Accessibility: provides text alternative or ARIA label
- Component responsive at breakpoints (320/768/1024/1440)
- No console errors in browser

## Done-when

- Generative art piece is visually satisfying and original
- Interactive controls work smoothly (play/pause/reset/download)
- Seed-based reproduction works correctly
- Art works on mobile and desktop breakpoints
- No `any` types in TypeScript examples
- Performance acceptable (60fps on typical devices)
- Tested with at least 3 different algorithmic approaches
- Documentation updated in skills/README.md

## See also

- `skills/design/image-to-code.md` — Design to code
- `skills/design/frontend-design.md` — Frontend design
- `skills/javascript/vanilla-patterns.md` — Vanilla JS patterns
