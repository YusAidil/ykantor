# Animation Studio contract v1

Ykantor stores each Animation Studio project independently. The runner creates an entry in `src/animation-studio/<project-id>/entry.tsx`; it does not replace the episode `Root.tsx`, `VideoSaya.tsx`, or shared editor entry points.

## AI output

Upload one `.tsx` file that exports a React component named `AnimationScene`:

```tsx
export const AnimationScene: React.FC<{ project: AnimationProjectData }> = ({ project }) => {
  // Use Remotion frame hooks and deterministic values derived from the frame.
  return <div>{project.title}</div>;
};
```

The real shared type is `contract.ts`. The generated runner passes one `project` prop with `format`, `story`, `storyboard`, `characters`, `dialogue`, `assets`, `audio`, `theme`, optional `creative`, `mixer`, and `request` fields. Creative Core V2 stores `creative.medium` as `auto`, `2d`, `2.5d`, or `3d`; projects predating this field migrate to `auto`. This medium choice is independent from the visual direction (`auto`, `theme`, or `custom`).

Supported imports in uploaded code are limited to installed `react`, `react-dom`, `remotion`, `three`, `@remotion/three`, and `@react-three/fiber`; code must be a single TSX file. Relative imports, `require`, dynamic imports, browser/network APIs, Node globals, `eval`, and additional packages are rejected. Importing a ZIP or theme never executes its code. Uploaded animation code runs only after the user explicitly starts a local preview or render; use only code you trust.

## Data and media

- Character IDs and asset IDs are stable project references.
- `assets[id].src` and `audio[].src` are paths under Remotion `public/`; call `staticFile(src)` when a URL is required.
- Selected library assets continue to reference SHA-256-deduplicated files in `public/aset-v22`; the whole catalog is not copied into projects.
- Audio tracks provide `kind`, `volume`, `muted`, `fadeIn`, `fadeOut`, and optional `startSeconds`. Ykantor composes them with Remotion `Sequence` and `Audio`.
- Duration is selected or estimated by the project owner; the current runtime does not probe arbitrary audio duration or perform phoneme lip-sync.

## Limits

- 1 MiB maximum uploaded TSX source.
- 100 MiB per uploaded audio file; WAV, MP3, and M4A.
- Images already accepted by the shared library: SVG, PNG, WebP, JPEG.
- Project limits: 80 characters, 500 dialogue entries, 300 storyboard scenes, 100 assets, and 600 seconds.
- Output FPS: 24, 25, 30, or 60; dimensions: 240–3840 pixels per side.

The TSX gate checks syntax, the required export, import allow-list, and unsafe browser/Node entry points. It is not a formal sandbox or a guarantee of semantic correctness. For 3D, use one `ThreeCanvas` from `@remotion/three`, installed `three` geometries/materials, and deterministic values derived from `useCurrentFrame`; avoid timers, network assets, and frame-order-dependent simulation. Typecheck the generated runner and use the preview before rendering.
