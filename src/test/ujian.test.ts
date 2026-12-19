import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cariPaket, daftarPaket, grupPaket, totalSoalTersedia } from "../data/paket";
import { acakUrutan, daftarGambar, formatWaktu, hitungHasil, idSoal, siapkanPaket, sisaDetik, susunSoal, type Paket } from "../lib/ujian";

const opsi = (skor?: number[]) =>
  ["A", "B", "C", "D", "E"].map((kode, i) => ({ kode, teks: `Opsi uji ${kode}`, ...(skor ? { skor: skor[i] ?? 0 } : {}) }));

// Data khusus pengujian logika penilaian; bukan bank soal dan tidak dipakai situs.
const paketUji: Paket = siapkanPaket(
  { id: "uji", nama: "Paket uji", deskripsi: "", durasiMenit: 100, jumlahSoal: 5 },
  {
    soal: [
      { nomor: 1, kategori: "TWK", pertanyaan: "uji 1", opsi: opsi(), kunci: "A", pembahasan: "bahas 1", gambar: "soal/uji/1.png" },
      { nomor: 2, kategori: "TWK", pertanyaan: "uji 2", opsi: opsi(), kunci: "B", pembahasan: "bahas 2" },
      { nomor: 3, kategori: "TIU", pertanyaan: "uji 3", opsi: opsi(), kunci: "C", pembahasan: "bahas 3" },
      { nomor: 4, kategori: "TKP", pertanyaan: "uji 4", opsi: opsi([5, 4, 3, 2, 1]) },
      { nomor: 5, kategori: "TKP", pertanyaan: "uji 5", opsi: opsi([1, 2, 3, 4, 5]) },
    ],
  },
);
const id = (nomor: number) => idSoal("uji", nomor);

describe("Penilaian SKD", () => {
  it("menilai TWK dan TIU dengan kunci jawaban", () => {
    const hasil = hitungHasil(paketUji, { [id(1)]: "A", [id(2)]: "C", [id(3)]: "C" });
    expect(hasil.kategori.TWK.skor).toBe(5);
    expect(hasil.kategori.TIU.skor).toBe(5);
    expect(hasil.benar).toBe(2);
    expect(hasil.salah).toBe(1);
  });

  it("menilai TKP dengan bobot tiap opsi, bukan benar-salah", () => {
    const hasil = hitungHasil(paketUji, { [id(4)]: "C", [id(5)]: "E" });
    expect(hasil.kategori.TKP.skor).toBe(3 + 5);
    expect(hasil.kategori.TKP.maksimal).toBe(10);
    expect(hasil.benar).toBe(0);
    expect(hasil.salah).toBe(0);
  });

  it("menghitung soal kosong dan total skor", () => {
    const hasil = hitungHasil(paketUji, { [id(1)]: "A", [id(4)]: "A" });
    expect(hasil.kosong).toBe(3);
    expect(hasil.total).toBe(10);
    expect(hasil.maksimal).toBe(25);
  });
});

describe("Waktu ujian", () => {
  it("berjalan dari waktu mulai dalam satu sesi dan berhenti di nol", () => {
    const mulai = 1_000_000;
    expect(sisaDetik(mulai, 90, mulai)).toBe(5400);
    expect(sisaDetik(mulai, 90, mulai + 60_000)).toBe(5340);
    expect(sisaDetik(mulai, 90, mulai + 91 * 60_000)).toBe(0);
    expect(formatWaktu(5400)).toBe("01:30:00");
  });
});

describe("Paket tryout", () => {
  it("mengelompokkan 100 soal sebagai Try Out dan 110 soal sebagai Prediksi SKD tanpa mengganti ID sumber", () => {
    expect(grupPaket.map((grup) => [grup.id, grup.paket.length])).toEqual([["tryout", 9], ["prediksi", 5]]);
    expect(daftarPaket.map((paket) => paket.nama)).toEqual([
      ...Array.from({ length: 9 }, (_, i) => `Try Out ${i + 1}`),
      ...Array.from({ length: 5 }, (_, i) => `Prediksi SKD ${i + 1}`),
    ]);
    expect(daftarPaket.map((paket) => paket.id)).toEqual([
      "tryout-04", "tryout-05", "tryout-06", "prediksi-03", "prediksi-04", "prediksi-05", "prediksi-06", "prediksi-07", "prediksi-08",
      "tryout-01", "tryout-02", "tryout-03", "prediksi-01", "prediksi-02",
    ]);
    for (const paket of grupPaket[0].paket) expect(paket).toMatchObject({ jumlahSoal: 100, durasiMenit: 90 });
    for (const paket of grupPaket[1].paket) expect(paket).toMatchObject({ jumlahSoal: 110, durasiMenit: 100 });
  });

  it.each([
    [1, 110, 100, 45], [2, 110, 100, 45], [3, 110, 100, 45],
    [4, 100, 90, 35], [5, 100, 90, 35], [6, 100, 90, 35],
  ])("menggunakan format yang ditetapkan untuk Tryout %i", (nomor, jumlahSoal, durasiMenit, tkp) => {
    const paket = cariPaket(`tryout-0${nomor}`);
    expect(paket).toMatchObject({ jumlahSoal, durasiMenit, rincian: { TWK: 30, TIU: 35, TKP: tkp } });
    if (!paket) throw new Error("Paket tidak ditemukan");
    expect(paket.rincian?.TKP).toBe(jumlahSoal - 65);
    expect(sisaDetik(1_000_000, paket.durasiMenit, 1_000_000)).toBe(durasiMenit * 60);
  });

  it.each([
    [1, 110, 100, 45], [2, 110, 100, 45],
    [3, 100, 90, 35], [4, 100, 90, 35], [5, 100, 90, 35],
    [6, 100, 90, 35], [7, 100, 90, 35], [8, 100, 90, 35],
  ])("menggunakan format yang dikonfirmasi untuk Prediksi %i", (nomor, jumlahSoal, durasiMenit, tkp) => {
    const paket = cariPaket(`prediksi-0${nomor}`);
    expect(paket).toMatchObject({ jumlahSoal, durasiMenit, rincian: { TWK: 30, TIU: 35, TKP: tkp } });
    if (!paket) throw new Error("Paket tidak ditemukan");
    expect(sisaDetik(1_000_000, paket.durasiMenit, 1_000_000)).toBe(durasiMenit * 60);
  });

  it("tidak membuat soal sendiri: paket tanpa bank soal berstatus belum tersedia", () => {
    for (const paket of daftarPaket) {
      expect(paket.tersedia).toBe(paket.soal.length === paket.jumlahSoal && paket.masalah.length === 0);
      expect(paket.soal.every((soal) => !soal.pertanyaan.includes("PLACEHOLDER"))).toBe(true);
    }
    const kosong = siapkanPaket({ id: "kosong", nama: "Kosong", deskripsi: "", durasiMenit: 90, jumlahSoal: 100 }, { soal: [] });
    expect(kosong.tersedia).toBe(false);
    expect(siapkanPaket({ id: "tanpa-berkas", nama: "x", deskripsi: "", durasiMenit: 90, jumlahSoal: 100 }).tersedia).toBe(false);
    const tersedia = daftarPaket.filter((paket) => paket.tersedia).reduce((n, paket) => n + paket.soal.length, 0);
    expect(totalSoalTersedia).toBe(tersedia);
  });

  it("menolak bank soal yang belum lengkap: jumlah kurang, tanpa kunci, atau tanpa bobot TKP", () => {
    const dasar = { id: "cek", nama: "Cek", deskripsi: "", durasiMenit: 10 };
    expect(paketUji.tersedia).toBe(true);
    expect(siapkanPaket({ ...dasar, jumlahSoal: 2 }, { soal: [{ nomor: 1, kategori: "TWK", pertanyaan: "uji", opsi: opsi(), kunci: "A" }] }).tersedia).toBe(false);
    expect(siapkanPaket({ ...dasar, jumlahSoal: 1 }, { soal: [{ nomor: 1, kategori: "TWK", pertanyaan: "uji", opsi: opsi() }] }).tersedia).toBe(false);
    expect(siapkanPaket({ ...dasar, jumlahSoal: 1 }, { soal: [{ nomor: 1, kategori: "TIU", pertanyaan: "uji", opsi: opsi(), kunci: "Z" }] }).tersedia).toBe(false);
    expect(siapkanPaket({ ...dasar, jumlahSoal: 1 }, { soal: [{ nomor: 1, kategori: "TKP", pertanyaan: "uji", opsi: opsi() }] }).tersedia).toBe(false);
  });

  it("memberi ID unik pada setiap soal", () => {
    const semua = paketUji.soal.map((soal) => soal.id);
    expect(new Set(semua).size).toBe(semua.length);
    expect(semua[0]).toBe("uji-001");
    const kembar = siapkanPaket(
      { id: "k", nama: "k", deskripsi: "", durasiMenit: 10, jumlahSoal: 2 },
      { soal: [1, 1].map((nomor) => ({ nomor, kategori: "TWK" as const, pertanyaan: "uji", opsi: opsi(), kunci: "A" })) },
    );
    expect(kembar.tersedia).toBe(false);
  });
});

describe("Pengacakan soal", () => {
  it("hanya mengubah urutan di dalam kategori dan tidak memisahkan soal dari kunci, pembahasan, dan gambar", () => {
    let benih = 7;
    const acak = () => {
      benih = (benih * 16807) % 2147483647;
      return benih / 2147483647;
    };
    const urutan = acakUrutan(paketUji.soal, acak);
    const tersusun = susunSoal(paketUji, urutan);
    expect(tersusun.map((soal) => soal.kategori)).toEqual(["TWK", "TWK", "TIU", "TKP", "TKP"]);
    expect([...urutan].sort()).toEqual(paketUji.soal.map((soal) => soal.id).sort());
    for (const soal of tersusun) {
      expect(soal).toBe(paketUji.soal.find((asli) => asli.id === soal.id));
    }
    // Skor tidak bergantung pada urutan tampil.
    const jawaban = { [id(1)]: "A", [id(3)]: "C", [id(5)]: "E" };
    expect(hitungHasil({ ...paketUji, soal: tersusun }, jawaban).total).toBe(hitungHasil(paketUji, jawaban).total);
  });

  it("mengabaikan urutan tersimpan yang tidak cocok dengan paket", () => {
    expect(susunSoal(paketUji, ["uji-001"])).toBe(paketUji.soal);
    expect(susunSoal(paketUji, ["x", "uji-002", "uji-003", "uji-004", "uji-005"])).toBe(paketUji.soal);
  });
});

describe("Bank soal dari pemilik", () => {
  it("tidak menyisakan nomor halaman atau judul bagian sumber pada teks soal dan pilihan", () => {
    const sisa = daftarPaket.flatMap((paket) =>
      paket.soal.flatMap((soal) =>
        [soal.pertanyaan ?? "", ...soal.opsi.map((opsi) => opsi.teks)]
          .filter((teks) => teks.includes("\n") && teks.split("\n").some((baris) => /^\s*\d{1,3}\s*$|^Tes Intel|^Umum \(TIU\)$/.test(baris)))
          .map(() => soal.id),
      ),
    );
    expect(sisa).toEqual([]);
    // Bacaan bersama untuk soal berikutnya tidak boleh menempel di pilihan terakhir soal sebelumnya.
    const panjang = daftarPaket.flatMap((paket) => paket.soal.flatMap((item) => item.opsi.filter((opsi) => /Teks berikut digunakan|Perhatikan bacaan berikut|berdasarkan informasi berikut/.test(opsi.teks)).map(() => item.id)));
    expect(panjang).toEqual([]);
    expect(cariPaket("tryout-04")?.soal.find((item) => item.id === "tryout-04-026")?.opsi.at(-1)?.teks).toBe("aktivitas");
    const soal = cariPaket("tryout-02")?.soal.find((item) => item.id === "tryout-02-067");
    expect(soal?.pertanyaan.trimEnd().endsWith("Saya akan ….")).toBe(true);
  });

  const paket = (id: string) => {
    const hasil = cariPaket(id);
    if (!hasil) throw new Error(`Paket ${id} tidak ditemukan`);
    return hasil;
  };
  const soal = (paketId: string, nomor: number) => {
    const hasil = paket(paketId).soal.find((item) => item.nomor === nomor);
    if (!hasil) throw new Error(`Soal ${paketId} nomor ${nomor} tidak ditemukan`);
    return hasil;
  };
  const kunciSempurna = (id: string) =>
    Object.fromEntries(
      paket(id).soal.flatMap((item) => {
        const terbaik = item.kategori === "TKP" ? item.opsi.find((opsi) => opsi.skor === 5)?.kode : item.kunci;
        return terbaik ? [[item.id, terbaik]] : [];
      }),
    );

  it("mengaktifkan seluruh 14 paket dengan TWK 30, TIU 35, dan TKP sisanya", () => {
    expect(daftarPaket.filter((item) => item.tersedia)).toHaveLength(14);
    for (const item of daftarPaket) {
      expect(item.masalah).toEqual([]);
      expect(item.soal).toHaveLength(item.jumlahSoal);
      const jumlah = (kode: string) => item.soal.filter((butir) => butir.kategori === kode).length;
      expect([jumlah("TWK"), jumlah("TIU"), jumlah("TKP")]).toEqual([30, 35, item.jumlahSoal - 65]);
    }
    expect(totalSoalTersedia).toBe(1450);
  });

  it("mempertahankan ID internal paket dan soal", () => {
    for (const item of daftarPaket) {
      item.soal.forEach((butir, indeks) => {
        expect(butir.id).toBe(`${item.id}-${String(indeks + 1).padStart(3, "0")}`);
        expect(butir.nomor).toBe(indeks + 1);
      });
    }
  });

  it("menyertakan berkas gambar untuk setiap soal bergambar, termasuk tujuh soal figural tiap paket", () => {
    for (const item of daftarPaket) {
      const bergambar = item.soal.filter((butir) => daftarGambar(butir).length > 0);
      expect(bergambar.filter((butir) => butir.nomor >= 59 && butir.nomor <= 65)).toHaveLength(7);
      for (const butir of bergambar) {
        for (const jalur of daftarGambar(butir)) expect(existsSync(`public/${jalur}`), jalur).toBe(true);
      }
    }
  });

  it("tidak punya rujukan gambar yang hilang atau berkas gambar yang tidak dipakai di seluruh 14 paket", () => {
    const dirujuk = new Set<string>();
    for (const item of daftarPaket) {
      for (const butir of item.soal) {
        for (const jalur of [...daftarGambar(butir), ...(butir.pembahasanGambar ?? []), ...butir.opsi.flatMap((opsi) => (opsi.gambar ? [opsi.gambar] : []))]) dirujuk.add(jalur);
        // Soal tanpa teks pertanyaan atau dengan pilihan "Pilihan A" hanya terbaca lewat gambarnya.
        if (!butir.pertanyaan || butir.opsi.some((opsi) => /^Pilihan [A-E]$/.test(opsi.teks))) expect(daftarGambar(butir).length, butir.id).toBeGreaterThan(0);
      }
    }
    const berkas = readdirSync("public/soal").map((nama) => `soal/${nama}`);
    expect([...dirujuk].filter((jalur) => !berkas.includes(jalur))).toEqual([]);
    expect(berkas.filter((jalur) => !dirujuk.has(jalur))).toEqual([]);
  });

  it("memakai gambar soal yang dipotong dari PDF sumber, tanpa mengubah kunci", () => {
    for (const [id, nomor, kunci] of [["tryout-06", 63, "C"], ["prediksi-08", 63, "D"], ["prediksi-04", 60, "D"], ["prediksi-07", 60, "C"], ["prediksi-03", 42, "B"], ["tryout-02", 46, "D"]] as const) {
      const butir = soal(id, nomor);
      expect(butir.kunci).toBe(kunci);
      expect(daftarGambar(butir)).toContain(`soal/${id}-0${nomor}-1.png`);
      expect(butir.catatan).toBeUndefined();
      expect(butir.tanpaNilai).toBeUndefined();
    }
    // Pilihan kedua soal nomor 63 tidak ada pada data paket; tercetak pada gambar soalnya di PDF sumber.
    for (const id of ["tryout-06", "prediksi-08"]) expect(soal(id, 63).catatanInternal).toMatch(/dibaca dari gambar soal pada PDF sumber/);
    // Setiap soal bergambar memakai potongan soalnya sendiri, bukan potongan soal lain.
    for (const item of daftarPaket) {
      for (const butir of item.soal) {
        for (const jalur of daftarGambar(butir)) if (!jalur.includes("-bacaan-")) expect(jalur).toContain(`soal/${butir.id}-`);
      }
    }
    expect(soal("tryout-02", 46).kunci).toBe(soal("prediksi-04", 46).kunci);
  });

  it("merapikan pembahasan tanpa mengubah jawabannya dan memakai gambar pembahasan asli untuk soal hitungan dan figural", () => {
    for (const item of daftarPaket) {
      for (const butir of item.soal) {
        if (butir.kategori === "TKP") {
          expect(butir.pembahasan, butir.id).toBeUndefined();
          continue;
        }
        if (butir.tanpaNilai) continue;
        expect(butir.pembahasan, butir.id).toBeTruthy();
        const tertulis = butir.pembahasan?.match(/Jawaban\s*:\s*([A-E])/g)?.at(-1)?.slice(-1);
        if (tertulis) expect(tertulis, butir.id).toBe(butir.kunci);
        expect(butir.pembahasan, butir.id).not.toMatch(/Tes Karakteristik|Umum \(TIU\)|\d°?o\b/);
        // Tidak ada pembahasan yang rumusnya rusak tanpa gambar pembahasan aslinya.
        expect(butir.pembahasanTidakUtuh, butir.id).toBeUndefined();
        const hanyaGambar = butir.pertanyaan === "" && butir.opsi.some((opsi) => /^Pilihan [A-E]$/.test(opsi.teks));
        if (butir.kategori === "TIU" && hanyaGambar) expect(butir.pembahasanGambar?.length, butir.id).toBeGreaterThan(0);
        if (butir.kategori === "TWK") expect(butir.pembahasanGambar, butir.id).toBeUndefined();
        for (const jalur of butir.pembahasanGambar ?? []) expect(jalur).toContain(`soal/pembahasan-${butir.id}-`);
      }
    }
    expect(soal("tryout-01", 46).pembahasan).toContain("×6   –7   ×6   –7   ×6   –7");
    expect(soal("prediksi-02", 63).pembahasan).toContain("90° searah jarum jam");
    expect(soal("tryout-01", 31).pembahasanGambar).toBeUndefined();
    // Pembahasan yang pada sumber menempel di soal sebelumnya dikembalikan ke soalnya.
    expect(soal("prediksi-07", 61).pembahasan).toMatch(/^61 Perhatikan[\s\S]*Jawaban: E$/);
    expect(soal("prediksi-07", 60).pembahasan).toMatch(/Jawaban: C$/);
    expect(soal("prediksi-03", 63).pembahasan).toMatch(/^63 Perhatikan[\s\S]*Jawaban: B$/);
    // Baris jawaban yang tercetak pada PDF sumber tetapi hilang pada data paket dikembalikan, sesuai kuncinya.
    expect(soal("tryout-04", 30).pembahasan).toMatch(/Jawaban: A$/);
    expect(soal("tryout-04", 30).kunci).toBe("A");
  });

  it("memakai gambar sumber untuk soal hitungan TIU dan memasang bacaan bersama pada soal yang memakainya", () => {
    const pangkat = soal("tryout-01", 57);
    expect(pangkat.pertanyaan).toBe("");
    expect(daftarGambar(pangkat)).toEqual(["soal/tryout-01-057-1.png"]);
    expect(pangkat.opsi.map((opsi) => opsi.teks)).toEqual(["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D", "Pilihan E"]);
    expect(soal("prediksi-04", 54).gambar).toHaveLength(2);
    for (const [id, nomor, bacaan] of [
      ["tryout-01", [40, 41, 42], "soal/tryout-01-039-bacaan-1.png"],
      ["tryout-04", [27, 28, 29, 30], "soal/tryout-04-026-bacaan-1.png"],
      ["tryout-04", [41, 42], "soal/tryout-04-040-bacaan-1.png"],
      ["tryout-05", [27, 28, 29, 30], "soal/tryout-05-026-bacaan-1.png"],
      ["tryout-06", [27, 28, 29, 30], "soal/tryout-06-026-bacaan-1.png"],
      ["prediksi-03", [40, 41, 42], "soal/prediksi-03-039-bacaan-1.png"],
      ["prediksi-06", [9, 10], "soal/prediksi-06-008-bacaan-1.png"],
      ["prediksi-07", [41, 42], "soal/prediksi-07-040-bacaan-1.png"],
      ["prediksi-08", [40, 41], "soal/prediksi-08-039-bacaan-1.png"],
    ] as const) {
      for (const n of nomor) {
        const gambar = daftarGambar(soal(id, n));
        expect(gambar[0]).toBe(bacaan);
        expect(gambar).toContain(`soal/${id}-${String(n).padStart(3, "0")}-1.png`);
        expect(gambar.some((jalur) => jalur.includes("030-2"))).toBe(false);
      }
    }
    // Soal verbal tanpa bacaan tetap berupa teks.
    expect(soal("tryout-01", 31).pertanyaan).not.toBe("");
    expect(daftarGambar(soal("tryout-01", 31))).toEqual([]);
  });

  it("tidak menghitung TKP nomor 91 pada Prediksi 2 dan Tryout 6 dalam skor", () => {
    for (const [id, maksimalTkp] of [["prediksi-02", 44 * 5], ["tryout-06", 34 * 5]] as const) {
      const butir = soal(id, 91);
      expect(butir.tanpaNilai).toBe(true);
      expect(butir.opsi.every((opsi) => opsi.skor === undefined)).toBe(true);
      const sempurna = kunciSempurna(id);
      const tanpa = hitungHasil(paket(id), sempurna);
      const dengan = hitungHasil(paket(id), { ...sempurna, [butir.id]: "A" });
      expect(tanpa.kategori.TKP.maksimal).toBe(maksimalTkp);
      expect(dengan.total).toBe(tanpa.total);
      expect(dengan.kategori.TKP.skor).toBe(maksimalTkp);
    }
  });

  it("mempertahankan kunci hasil inferensi Prediksi 7 nomor 34 dan menandainya", () => {
    const butir = soal("prediksi-07", 34);
    expect(butir.kunci).toBe("A");
    expect(butir.catatanInternal).toMatch(/disimpulkan/);
    expect(butir.catatan).toBeUndefined();
    expect(hitungHasil(paket("prediksi-07"), { [butir.id]: "A" }).total).toBe(5);
  });

  it("menilai kedua soal nomor 63 dengan pilihan aslinya dari PDF sumber dan kuncinya sendiri", () => {
    for (const [id, kunci] of [["prediksi-08", "D"], ["tryout-06", "C"]] as const) {
      const butir = soal(id, 63);
      expect(butir.kunci).toBe(kunci);
      expect(butir.opsi.map((opsi) => opsi.teks)).toEqual(["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D", "Pilihan E"]);
      expect(daftarGambar(butir)).toEqual([`soal/${id}-063-1.png`]);
      expect(hitungHasil(paket(id), {}).kategori.TIU.maksimal).toBe(35 * 5);
      expect(hitungHasil(paket(id), { [butir.id]: kunci }).total).toBe(5);
    }
  });

  it("memberi skor penuh pada jawaban sesuai kunci dan bobot tertinggi di paket 100 dan 110 soal", () => {
    expect(hitungHasil(paket("tryout-04"), kunciSempurna("tryout-04"))).toMatchObject({ total: 150 + 175 + 175, benar: 65, salah: 0, kosong: 0 });
    expect(hitungHasil(paket("tryout-01"), kunciSempurna("tryout-01"))).toMatchObject({ total: 150 + 175 + 225, benar: 65, salah: 0, kosong: 0 });
  });

  it("tidak memisahkan soal dari kunci, bobot, pembahasan, dan gambarnya saat diacak", () => {
    const asli = paket("prediksi-01");
    const tersusun = susunSoal(asli, acakUrutan(asli.soal));
    expect(tersusun).toHaveLength(110);
    for (const butir of tersusun) expect(butir).toBe(asli.soal.find((item) => item.id === butir.id));
    const jawaban = kunciSempurna("prediksi-01");
    expect(hitungHasil({ ...asli, soal: tersusun }, jawaban).total).toBe(hitungHasil(asli, jawaban).total);
  });
});
