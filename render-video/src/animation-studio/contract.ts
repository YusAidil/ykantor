export type AnimationMedium = "auto" | "2d" | "2.5d" | "3d";

export type AnimationCreative = {
  mode: "auto" | "theme" | "custom";
  brief: string;
  medium: AnimationMedium;
  theme: { id: string; version: string } | null;
};

export type AnimationAssetKind =
  | "character"
  | "background"
  | "prop"
  | "illustration"
  | "icon"
  | "font"
  | "music"
  | "sfx"
  | "voiceover";

export type AnimationCharacter = {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  kind: "svg" | "png" | "webp" | "react" | "procedural";
  assetId: string | null;
  expressions: string[];
  poses: string[];
  bodyParts: Partial<Record<"head" | "eyes" | "brows" | "mouth" | "body" | "hands" | "legs" | "accessories", string>>;
  rotationCenter: { x: number; y: number };
  scale: number;
  position: { x: number; y: number };
  voiceRef: string | null;
};

export type AnimationDialogue = {
  id: string;
  characterId: string | null;
  text: string;
  start: number;
  end: number;
  expression: string | null;
  audioRef: string | null;
  action: string | null;
};

export type AnimationAssetRef = {
  id: string;
  hash: string;
  name: string;
  category: string;
  extension: string;
  url: string;
  src: string;
};

export type AnimationAudioTrack = {
  id: string;
  name: string;
  kind: "voiceover" | "dialogue" | "music" | "sfx";
  hash: string;
  extension: ".wav" | ".mp3" | ".m4a";
  url: string;
  src: string;
  volume: number;
  muted: boolean;
  fadeIn: number;
  fadeOut: number;
  startSeconds?: number;
};

export type AnimationProjectData = {
  id: string;
  name: string;
  title: string;
  format: { width: number; height: number; fps: 24 | 25 | 30 | 60; durationSeconds: number };
  story: string;
  storyboard: Array<{ id: string; start: number; end: number; description: string; camera: string }>;
  characters: AnimationCharacter[];
  dialogue: AnimationDialogue[];
  assets: Record<string, AnimationAssetRef>;
  audio: AnimationAudioTrack[];
  theme: { id: string; version: string; name: string; supportedModes: string[] } | null;
  creative?: AnimationCreative;
  mixer: Record<string, { volume: number; muted: boolean; fadeIn: number; fadeOut: number }>;
  request: string;
};

export type AnimationSceneProps = { project: AnimationProjectData };

export const ANIMATION_ASSET_CATEGORIES: AnimationAssetKind[] = [
  "character",
  "background",
  "prop",
  "illustration",
  "icon",
  "font",
  "music",
  "sfx",
  "voiceover",
];
