import type { InfoVideo, PengaturanEdit } from "./tipe";

type Ukuran = Pick<InfoVideo, "lebar" | "tinggi">;
type PengaturanUkuran = Pick<PengaturanEdit, "lebar" | "tinggi">;

export function tentukanUkuran(info: Ukuran, atur: PengaturanUkuran): Ukuran {
  const lebar = atur.lebar ?? info.lebar;
  const tinggi = atur.tinggi ?? info.tinggi;
  const maksLebar = Math.max(3840, info.lebar);
  const maksTinggi = Math.max(3840, info.tinggi);
  if (!Number.isInteger(lebar) || !Number.isInteger(tinggi) ||
      lebar < 16 || tinggi < 16 || lebar % 2 !== 0 || tinggi % 2 !== 0 ||
      lebar > maksLebar || tinggi > maksTinggi) {
    throw new Error(`Lebar dan tinggi harus genap, minimal 16, dan maksimal ${maksLebar}x${maksTinggi} untuk video ini.`);
  }
  return { lebar, tinggi };
}
