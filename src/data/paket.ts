import { siapkanPaket, type BerkasPaket, type Kategori, type Paket } from "../lib/ujian";

/**
 * Katalog 14 paket. Bank soal tiap paket berada di berkas JSON sendiri, `src/data/paket/<id>.json`
 * (lihat README, bagian "Format bank soal"). Paket yang berkasnya masih kosong atau belum lolos
 * pemeriksaan berstatus "belum tersedia" dan tidak dapat dikerjakan; situs tidak pernah membuat soal sendiri.
 */
const berkas = import.meta.glob<BerkasPaket>("./paket/*.json", { eager: true, import: "default" });

const DESKRIPSI_PAKET = "Simulasi SKD terpadu dengan TWK, TIU, dan TKP dalam satu sesi ujian.";

type Format = { jumlahSoal: number; durasiMenit: number; rincian: Record<Kategori, number> };
const FORMAT_PANJANG: Format = { jumlahSoal: 110, durasiMenit: 100, rincian: { TWK: 30, TIU: 35, TKP: 45 } };
const FORMAT_STANDAR: Format = { jumlahSoal: 100, durasiMenit: 90, rincian: { TWK: 30, TIU: 35, TKP: 35 } };
/** Jumlah paket pertama tiap kelompok yang memakai format 110 soal / 100 menit; sisanya 100 soal / 90 menit. */
const PAKET_PANJANG = { Tryout: 3, Prediksi: 2 } as const;

function buatKelompok(jenis: "Tryout" | "Prediksi", jumlah: number): Paket[] {
  return Array.from({ length: jumlah }, (_, index) => {
    const nomor = index + 1;
    // ID paket mengikuti ID internal bank soal: tryout-01 … tryout-06, prediksi-01 … prediksi-08.
    const id = `${jenis.toLowerCase()}-${String(nomor).padStart(2, "0")}`;
    const formatPaket = nomor <= PAKET_PANJANG[jenis] ? FORMAT_PANJANG : FORMAT_STANDAR;
    const paket = siapkanPaket({ id, nama: `${jenis} ${nomor}`, deskripsi: DESKRIPSI_PAKET, ...formatPaket }, berkas[`./paket/${id}.json`]);
    if (paket.masalah.length > 0) console.warn(`Bank soal ${id} belum dapat dipakai:`, paket.masalah);
    return paket;
  });
}

// ID sumber tetap: mengganti nama tampilan tidak memutus sesi, hasil, atau gambar.
const paketSumber = [...buatKelompok("Tryout", 6), ...buatKelompok("Prediksi", 8)];
const tryout = paketSumber.filter((paket) => paket.jumlahSoal === 100)
  .map((paket, index) => ({ ...paket, nama: `Try Out ${index + 1}` }));
const prediksiSkd = paketSumber.filter((paket) => paket.jumlahSoal === 110)
  .map((paket, index) => ({ ...paket, nama: `Prediksi SKD ${index + 1}` }));

/** Try Out 100 soal lebih dahulu, kemudian Prediksi SKD 110 soal. */
export const grupPaket = [
  {
    id: "tryout",
    nama: "TRY OUT",
    deskripsi: "Sembilan paket latihan: 100 soal dalam 90 menit, dengan TWK, TIU, dan TKP dalam satu sesi.",
    paket: tryout,
  },
  {
    id: "prediksi",
    nama: "PREDIKSI SKD",
    deskripsi: "Lima paket prediksi: 110 soal dalam 100 menit, dengan TWK, TIU, dan TKP dalam satu sesi.",
    paket: prediksiSkd,
  },
] as const;

export const daftarPaket: Paket[] = [...tryout, ...prediksiSkd];

export function cariPaket(id: string | undefined): Paket | undefined {
  return daftarPaket.find((paket) => paket.id === id);
}

/** Hanya menghitung soal dari paket yang sudah tersedia. */
export const totalSoalTersedia = daftarPaket.reduce(
  (jumlah, paket) => jumlah + (paket.tersedia ? paket.soal.length : 0),
  0,
);
