// Kontrak untuk EditSaya.tsx buatan AI (mode "edit bebas" MP4 + kode).
// Kode AI mengimpor tipe/helper dari "../tipe".
import { Easing, interpolate } from "remotion";

export type InfoVideo = { durasiDtk: number; lebar: number; tinggi: number; fps: number; adaAudio: boolean };

export type AudioProyek = { src: string; durasiDtk: number };

export type EditProps = {
  /** Nama proyek edit. */
  nama: string;
  /** URL video sumber; pakai langsung sebagai src OffthreadVideo. */
  video: string;
  info: InfoVideo;
  /** Audio tambahan yang diunggah ke proyek, dengan nama file sebagai kunci (mis. "musik.mp3"). */
  audio: Record<string, AudioProyek>;
};

/** Opsional: ekspor `pengaturan` dari EditSaya.tsx untuk mengubah ukuran, fps, atau durasi hasil. */
export type PengaturanEdit = {
  lebar?: number;
  tinggi?: number;
  fps?: number;
  durasiDtk?: number | ((info: InfoVideo) => number);
};

/** Nilai beranimasi dari `dari` ke `ke` antara detik `mulai` dan `selesai`, dibatasi dan diperhalus. */
export function gerak(detik: number, mulai: number, selesai: number, dari: number, ke: number): number {
  if (selesai <= mulai) return detik >= selesai ? ke : dari;
  return interpolate(detik, [mulai, selesai], [dari, ke], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
}

/** True bila detik berada di rentang [mulai, selesai). */
export function antara(detik: number, mulai: number, selesai: number): boolean {
  return detik >= mulai && detik < selesai;
}
