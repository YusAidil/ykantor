# Example: Sapa di Ruang Kerja

A 12.5-second portrait Animation Studio example at 30 FPS. It uses two original procedural SVG characters (Moka and Lumi), timed dialogue, expressions, typing/entry gestures, a subtle camera-scale move, and a short sound effect stored as a SHA-256-addressed shared audio asset.

The visual source is `AnimationProject.tsx`. It exports the same `AnimationScene` contract accepted by the upload validator. Use the dashboard's **Buat proyek contoh** action to create a user project with the example metadata and sound effect; no MP4 source is needed.

The example is intentionally lightweight: it uses React, SVG, and Remotion only. Lip movement is a simple deterministic amplitude-like motion cue while dialog timing is active; it is not phoneme-based lip sync.