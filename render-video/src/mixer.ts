export type Channel = "sumber" | "musik" | "sfx";
export type Interval = [number, number];
export type Clip = {
  id: string;
  src: string;
  mulai: number;
  selesai: number;
  offset: number;
  masuk: number;
  keluar: number;
  ulang: boolean;
  volume: number;
  kanal: Channel;
};
export type Mix = {
  channels: Record<
    Channel | "master",
    { level: number; mute: boolean; solo?: boolean }
  >;
  duck: {
    db: number;
    attack: number;
    hold: number;
    release: number;
    ranges: Interval[];
  };
  clips: Clip[];
};
export type Mixer = {
  gain: (channel: Channel, original?: number, muted?: boolean) => number;
};

export function duckGain(duck: Mix["duck"], time: number) {
  let depth = 0;
  const attack = duck.attack / 1000,
    hold = duck.hold / 1000,
    release = duck.release / 1000;
  for (const [start, end] of duck.ranges) {
    if (time < start - attack) break;
    if (time > end + hold + release) continue;
    const value =
      time < start
        ? 1 - (start - time) / attack
        : time > end + hold
          ? 1 - (time - end - hold) / release
          : 1;
    depth = Math.max(depth, value);
  }
  return 1 - depth * (1 - 10 ** (-duck.db / 20));
}

export function gain(
  mix: Mix | undefined,
  channel: Channel,
  time: number,
  original = 1,
  muted = false,
) {
  if (muted) return 0;
  if (!mix) return original;
  const { master, ...tracks } = mix.channels;
  const track = tracks[channel];
  if (master.mute || track.mute) return 0;
  if (!master.solo && Object.values(tracks).some((t) => t.solo) && !track.solo)
    return 0;
  const duck = channel === "musik" ? duckGain(mix.duck, time) : 1;
  return (original * track.level * master.level * duck) / 10000;
}

export function clipGain(mix: Mix, clip: Clip, frame: number, fps: number) {
  const local = (frame - Math.round(clip.mulai * fps)) / fps;
  const length = clip.selesai - clip.mulai;
  if (local < 0 || local >= length) return 0;
  const scale = Math.min(1, length / (clip.masuk + clip.keluar || length));
  const envelope = Math.min(
    1,
    clip.masuk ? local / (clip.masuk * scale) : 1,
    clip.keluar ? (length - local) / (clip.keluar * scale) : 1,
  );
  return gain(mix, clip.kanal, frame / fps, clip.volume * envelope);
}
