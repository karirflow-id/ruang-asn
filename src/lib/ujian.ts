export type Kategori = "TWK" | "TIU" | "TKP";
export const KATEGORI: Kategori[] = ["TWK", "TIU", "TKP"];
export const NAMA_KATEGORI: Record<Kategori, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
};

/** Nilai untuk satu jawaban benar TWK dan TIU. */
export const SKOR_BENAR = 5;

export type Opsi = {
  kode: string;
  teks: string;
  gambar?: string;
  /** Bobot skor opsi, hanya untuk TKP. */
  skor?: number;
};

export type Soal = {
  /** ID unik soal di seluruh situs; jawaban, tanda, dan urutan tampil selalu merujuk ID ini. */
  id: string;
  nomor: number;
  kategori: Kategori;
  pertanyaan: string;
  /** Satu atau beberapa gambar soal, alamat relatif terhadap folder public/. */
  gambar?: string | string[];
  opsi: Opsi[];
  /** Kode opsi yang benar, untuk TWK dan TIU. */
  kunci?: string;
  pembahasan?: string;
  /** Soal tetap ditampilkan tetapi tidak ikut dinilai, karena data sumbernya bermasalah. */
  tanpaNilai?: boolean;
  /** Keterangan dari data sumber yang ditampilkan bersama soal dan pembahasannya. */
  catatan?: string;
  /** Keterangan untuk pengelola tentang asal data soal; tidak ditampilkan kepada peserta. */
  catatanInternal?: string;
  /** Gambar bagian pembahasan dari sumber, ditampilkan di bawah teks pembahasan. */
  pembahasanGambar?: string[];
  /** Susunan rumus, tabel, atau diagram pada teks pembahasan hilang saat diekstrak dari sumber. */
  pembahasanTidakUtuh?: boolean;
};

export function daftarGambar(soal: Pick<Soal, "gambar">): string[] {
  if (!soal.gambar) return [];
  return Array.isArray(soal.gambar) ? soal.gambar : [soal.gambar];
}

export type Paket = {
  id: string;
  nama: string;
  deskripsi: string;
  durasiMenit: number;
  /** Jumlah soal menurut dokumen sumber. */
  jumlahSoal: number;
  rincian?: Partial<Record<Kategori, number>>;
  soal: Soal[];
  /** Acak urutan soal di dalam tiap kategori setiap kali ujian dimulai. */
  acak?: boolean;
  /** Benar hanya bila bank soal sudah dimasukkan dan lolos pemeriksaan; selain itu ujian tidak dapat dimulai. */
  tersedia: boolean;
  /** Kekurangan data yang membuat paket belum dapat dipakai. */
  masalah: string[];
};

/** Isi berkas JSON satu paket; "id" soal boleh dikosongkan dan akan dibentuk dari ID paket dan nomor. */
export type BerkasPaket = {
  id?: string;
  jumlahSoal?: number;
  durasiMenit?: number;
  rincian?: Partial<Record<Kategori, number>>;
  acak?: boolean;
  soal?: (Omit<Soal, "id"> & { id?: string })[];
};

/** Jawaban peserta: ID soal → kode opsi. */
export type Jawaban = Record<string, string>;

export type SkorKategori = { skor: number; maksimal: number; jumlahSoal: number };

/** "belum-dinilai": soal tidak ikut dinilai, karena kunci atau bobotnya tidak ada atau soalnya ditandai tanpaNilai. */
export type StatusSoal = "benar" | "salah" | "kosong" | "berbobot" | "belum-dinilai";

export type RincianSoal = {
  id: string;
  nomor: number;
  status: StatusSoal;
  skor: number;
  maksimal: number;
};

export type Hasil = {
  total: number;
  maksimal: number;
  kategori: Record<Kategori, SkorKategori>;
  benar: number;
  salah: number;
  kosong: number;
  /** Jumlah soal yang tidak ikut dinilai: tanpa kunci atau bobot, atau ditandai tanpaNilai. */
  belumDinilai: number;
  rincian: RincianSoal[];
};

function skorMaksimal(soal: Soal): number {
  if (soal.tanpaNilai) return 0;
  if (soal.kategori !== "TKP") return soal.kunci ? SKOR_BENAR : 0;
  return soal.opsi.reduce((tertinggi, opsi) => Math.max(tertinggi, opsi.skor ?? 0), 0);
}

/**
 * TWK dan TIU dinilai dengan kunci jawaban (benar = 5, salah atau kosong = 0).
 * TKP dinilai dengan bobot tiap opsi, bukan benar-salah.
 */
export function hitungHasil(paket: Paket, jawaban: Jawaban): Hasil {
  const kategori: Record<Kategori, SkorKategori> = {
    TWK: { skor: 0, maksimal: 0, jumlahSoal: 0 },
    TIU: { skor: 0, maksimal: 0, jumlahSoal: 0 },
    TKP: { skor: 0, maksimal: 0, jumlahSoal: 0 },
  };
  let benar = 0;
  let salah = 0;
  let kosong = 0;
  let belumDinilai = 0;
  const rincian: RincianSoal[] = [];

  for (const soal of paket.soal) {
    const pilihan = jawaban[soal.id];
    const maksimal = skorMaksimal(soal);
    const bagian = kategori[soal.kategori];
    bagian.maksimal += maksimal;
    bagian.jumlahSoal += 1;

    let skor = 0;
    let status: StatusSoal;
    if (maksimal === 0) {
      // Tanpa kunci atau bobot dari data sumber, soal tidak dinilai sama sekali.
      belumDinilai += 1;
      status = pilihan === undefined && !soal.tanpaNilai ? "kosong" : "belum-dinilai";
      if (status === "kosong") kosong += 1;
    } else if (pilihan === undefined) {
      status = "kosong";
      kosong += 1;
    } else if (soal.kategori === "TKP") {
      skor = soal.opsi.find((opsi) => opsi.kode === pilihan)?.skor ?? 0;
      status = "berbobot";
    } else if (pilihan === soal.kunci) {
      skor = SKOR_BENAR;
      status = "benar";
      benar += 1;
    } else {
      status = "salah";
      salah += 1;
    }
    bagian.skor += skor;
    rincian.push({ id: soal.id, nomor: soal.nomor, status, skor, maksimal });
  }

  const total = kategori.TWK.skor + kategori.TIU.skor + kategori.TKP.skor;
  const maksimal = kategori.TWK.maksimal + kategori.TIU.maksimal + kategori.TKP.maksimal;
  return { total, maksimal, kategori, benar, salah, kosong, belumDinilai, rincian };
}

export function idSoal(paketId: string, nomor: number): string {
  return `${paketId}-${String(nomor).padStart(3, "0")}`;
}

/** Memeriksa kelengkapan bank soal; daftar kosong berarti paket siap dikerjakan dan dinilai. */
export function periksaPaket(paket: Pick<Paket, "jumlahSoal" | "rincian" | "soal">): string[] {
  const masalah: string[] = [];
  if (paket.soal.length !== paket.jumlahSoal) {
    masalah.push(`Jumlah soal ${paket.soal.length}, seharusnya ${paket.jumlahSoal}.`);
  }
  for (const kode of KATEGORI) {
    const harus = paket.rincian?.[kode];
    const ada = paket.soal.filter((soal) => soal.kategori === kode).length;
    if (harus !== undefined && ada !== harus) masalah.push(`Jumlah soal ${kode} ${ada}, seharusnya ${harus}.`);
  }
  const terpakai = new Set<string>();
  for (const soal of paket.soal) {
    const nama = `Soal ${soal.id}`;
    if (terpakai.has(soal.id)) masalah.push(`${nama}: ID dipakai lebih dari sekali.`);
    terpakai.add(soal.id);
    if (!KATEGORI.includes(soal.kategori)) masalah.push(`${nama}: kategori tidak dikenal.`);
    if (!soal.pertanyaan && !soal.gambar) masalah.push(`${nama}: pertanyaan kosong.`);
    const kode = soal.opsi.map((opsi) => opsi.kode);
    if (new Set(kode).size !== kode.length) masalah.push(`${nama}: kode pilihan jawaban kembar.`);
    if (soal.tanpaNilai) continue;
    if (kode.length < 2) masalah.push(`${nama}: pilihan jawaban kurang.`);
    if (soal.kategori === "TKP") {
      if (soal.opsi.some((opsi) => typeof opsi.skor !== "number")) masalah.push(`${nama}: bobot TKP belum lengkap.`);
    } else if (!soal.kunci || !kode.includes(soal.kunci)) {
      masalah.push(`${nama}: kunci jawaban tidak ada di pilihan.`);
    }
  }
  return masalah;
}

/** Menggabungkan data katalog dengan berkas bank soal dan menentukan apakah paket boleh dikerjakan. */
export function siapkanPaket(
  dasar: Pick<Paket, "id" | "nama" | "deskripsi" | "durasiMenit" | "jumlahSoal"> & { rincian?: Partial<Record<Kategori, number>> },
  berkas?: BerkasPaket,
): Paket {
  const soal: Soal[] = (berkas?.soal ?? []).map((item) => ({ ...item, id: item.id ?? idSoal(dasar.id, item.nomor) }));
  const rincian = berkas?.rincian ?? dasar.rincian;
  const paket = {
    ...dasar,
    jumlahSoal: berkas?.jumlahSoal ?? dasar.jumlahSoal,
    durasiMenit: berkas?.durasiMenit ?? dasar.durasiMenit,
    ...(rincian ? { rincian } : {}),
    ...(berkas?.acak ? { acak: true } : {}),
    soal,
  };
  const masalah = soal.length === 0 ? [] : periksaPaket(paket);
  return { ...paket, tersedia: soal.length > 0 && masalah.length === 0, masalah };
}

/**
 * Urutan tampil acak: hanya ID soal yang ditukar, dan hanya di dalam kategorinya (TWK, lalu TIU, lalu TKP).
 * Isi soal tidak disentuh, sehingga kunci, bobot, pembahasan, dan gambar selalu ikut soalnya.
 */
export function acakUrutan(soal: Soal[], acak: () => number = Math.random): string[] {
  return KATEGORI.flatMap((kode) => {
    const id = soal.filter((item) => item.kategori === kode).map((item) => item.id);
    for (let i = id.length - 1; i > 0; i -= 1) {
      const j = Math.floor(acak() * (i + 1));
      const a = id[i];
      const b = id[j];
      if (a !== undefined && b !== undefined) {
        id[i] = b;
        id[j] = a;
      }
    }
    return id;
  });
}

/** Soal utuh menurut urutan ID; urutan yang tidak cocok dengan paket diabaikan dan urutan asli dipakai. */
export function susunSoal(paket: Pick<Paket, "soal">, urutan?: string[]): Soal[] {
  if (!urutan || urutan.length !== paket.soal.length || new Set(urutan).size !== urutan.length) return paket.soal;
  const perId = new Map(paket.soal.map((soal) => [soal.id, soal]));
  const hasil = urutan.map((id) => perId.get(id)).filter((soal): soal is Soal => soal !== undefined);
  return hasil.length === paket.soal.length ? hasil : paket.soal;
}

/** Sisa waktu satu sesi; dihitung dari waktu mulai, sehingga tidak berubah saat pindah soal atau kategori. */
export function sisaDetik(mulai: number, durasiMenit: number, sekarang: number): number {
  const sisa = durasiMenit * 60 - Math.floor((sekarang - mulai) / 1000);
  return Math.max(0, sisa);
}

export function formatWaktu(detik: number): string {
  const jam = Math.floor(detik / 3600);
  const menit = Math.floor((detik % 3600) / 60);
  const sisa = detik % 60;
  const dua = (nilai: number) => String(nilai).padStart(2, "0");
  return `${dua(jam)}:${dua(menit)}:${dua(sisa)}`;
}

export function persen(skor: number, maksimal: number): number {
  return maksimal === 0 ? 0 : Math.round((skor / maksimal) * 100);
}

/** Catatan capaian umum per bagian; bukan ambang batas kelulusan resmi. */
export function evaluasi(skor: number, maksimal: number): string {
  const nilai = persen(skor, maksimal);
  if (nilai >= 80) return "Penguasaan sudah kuat. Pertahankan dengan latihan rutin.";
  if (nilai >= 60) return "Sudah cukup baik. Tinjau kembali soal yang belum tepat.";
  return "Masih perlu diperkuat. Pelajari ulang materinya, lalu coba lagi.";
}
