import type { Hasil, Jawaban } from "./ujian";

/** "ragu" dan "urutan" berisi ID soal; "aktif" adalah posisi soal yang sedang dibuka menurut "urutan". */
export type Sesi = { mulai: number; jawaban: Jawaban; ragu: string[]; aktif: number; urutan: string[] };

export type Riwayat = {
  id: string;
  paketId: string;
  namaPaket: string;
  selesai: number;
  lamaDetik: number;
  jawaban: Jawaban;
  /** Urutan soal saat dikerjakan, agar nomor di pembahasan sama dengan saat ujian. */
  urutan: string[];
  hasil: Hasil;
};

const KUNCI_SESI = "ruangasn:v2:sesi:";
const KUNCI_RIWAYAT = "ruangasn:v2:riwayat";

function baca<T>(kunci: string): T | null {
  try {
    const isi = window.localStorage.getItem(kunci);
    return isi ? (JSON.parse(isi) as T) : null;
  } catch {
    return null;
  }
}

function tulis(kunci: string, nilai: unknown) {
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    // Penyimpanan penuh atau diblokir: ujian tetap berjalan tanpa simpan sementara.
  }
}

const semuaTeks = (nilai: unknown): nilai is string[] => Array.isArray(nilai) && nilai.every((isi) => typeof isi === "string");

/** Sesi yang rusak atau bentuknya tidak dikenal diabaikan agar ujian tidak macet saat dibuka kembali. */
export function bacaSesi(paketId: string): Sesi | null {
  const sesi = baca<Partial<Sesi>>(KUNCI_SESI + paketId);
  if (!sesi || typeof sesi.mulai !== "number" || !Number.isFinite(sesi.mulai)) return null;
  if (typeof sesi.jawaban !== "object" || sesi.jawaban === null || Array.isArray(sesi.jawaban)) return null;
  if (!semuaTeks(sesi.ragu) || !semuaTeks(sesi.urutan) || !semuaTeks(Object.values(sesi.jawaban))) return null;
  const aktif = typeof sesi.aktif === "number" && Number.isInteger(sesi.aktif) && sesi.aktif >= 0 ? sesi.aktif : 0;
  return { mulai: sesi.mulai, jawaban: sesi.jawaban, ragu: sesi.ragu, aktif, urutan: sesi.urutan };
}
export const simpanSesi = (paketId: string, sesi: Sesi) => tulis(KUNCI_SESI + paketId, sesi);
export function hapusSesi(paketId: string) {
  try {
    window.localStorage.removeItem(KUNCI_SESI + paketId);
  } catch {
    // Abaikan.
  }
}

export const bacaRiwayat = (): Riwayat[] => baca<Riwayat[]>(KUNCI_RIWAYAT) ?? [];

export function tambahRiwayat(entri: Riwayat) {
  tulis(KUNCI_RIWAYAT, [entri, ...bacaRiwayat()].slice(0, 50));
}

export function riwayatTerakhir(paketId: string): Riwayat | undefined {
  return bacaRiwayat().find((entri) => entri.paketId === paketId);
}

export type StatusPaket = "selesai" | "berjalan" | "belum";

/** Penanda di katalog: ujian yang belum diakhiri "berjalan"; paket yang pernah diselesaikan "selesai"; selain itu "belum". */
export function statusPaket(paketId: string, riwayat: Riwayat[] = bacaRiwayat()): StatusPaket {
  if (bacaSesi(paketId)) return "berjalan";
  return riwayat.some((entri) => entri.paketId === paketId) ? "selesai" : "belum";
}
