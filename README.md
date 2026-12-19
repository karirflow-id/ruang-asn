# RUANG ASN

Teman Persiapan Menuju ASN. Platform belajar dan simulasi SKD CPNS gratis dengan React, TypeScript, dan Tailwind CSS. Sepenuhnya statis: tanpa akun, database, Supabase, atau Lovable Cloud. Jawaban dan riwayat peserta hanya tersimpan di LocalStorage. Huruf disertakan dalam keluaran, tanpa layanan huruf dari luar.

## Jalankan secara mandiri

Pasang Bun, lalu jalankan:

```sh
bun install
bun run dev:static
```

## Keluaran statis

```sh
bun run build:static
bun run preview:static
```

Folder `dist-static` berisi HTML, CSS, JavaScript, dan ikon. Unggah isi folder ini ke hosting statis apa pun. Tidak memerlukan server aplikasi, variabel rahasia, atau layanan Lovable saat dijalankan. Alamat aset relatif mendukung GitHub Pages pada domain utama maupun subfolder repositori.

## GitHub Pages

1. Simpan source code di repositori GitHub.
2. Buka **Settings → Pages → Build and deployment → Source**, pilih **GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` menerbitkan halaman setiap kali ada push ke `main`, atau lewat **Actions → Publikasikan GitHub Pages → Run workflow**. Jika cabang utama memakai nama lain, sesuaikan `branches` pada workflow.
4. Alamat website muncul di Settings → Pages setelah workflow selesai.

## Bank soal

Katalog berisi **9 Try Out (100 soal/90 menit)** dan **5 Prediksi SKD (110 soal/100 menit)**. Nama dan nomor tampilan baru dipakai di katalog, petunjuk, ujian, hasil, serta riwayat. ID internal tidak berubah agar sesi dan hasil lama tetap terbaca. Urutan dalam kelompok mengikuti urutan sumber (Tryout asal dahulu, lalu Prediksi asal). ID internal bank soal: `tryout-01` … `tryout-03` dan `prediksi-01` … `prediksi-02` (110 soal, 100 menit, TWK 30 / TIU 35 / TKP 45), serta `tryout-04` … `tryout-06` dan `prediksi-03` … `prediksi-08` (100 soal, 90 menit, TWK 30 / TIU 35 / TKP 35).

Berkas `src/data/paket/<id>.json` dan gambar `public/soal/*.png` dihasilkan oleh adapter dari folder hasil ekstrak ZIP bank soal (berisi `manifest.json`, `packages/`, `images/`). Jangan menyunting berkas itu dengan tangan; untuk memperbarui bank soal, jalankan ulang adapternya:

```sh
python3 scripts/potong_pembahasan.py /jalur/ke/folder-zip /jalur/ke/folder-pdf   # Pillow dan poppler-utils; sebelum impor
python3 scripts/impor_bank_soal.py /jalur/ke/folder-zip
bun run test
```

`potong_pembahasan.py` memotong gambar soal TWK/TIU (`images/soal/`, 216 dpi) dan gambar pembahasan TIU (`images/pembahasan/`) langsung dari kedua PDF sumber, sehingga gambar tajam dan tidak terpotong. Skrip itu berhenti bila teks pada potongan tidak cocok dengan data paket atau huruf "Jawaban" pada potongan berbeda dari kunci soal.

Adapter tidak mengubah kunci, bobot, atau isi pembahasan, dan berhenti dengan daftar masalah bila data tidak cocok dengan manifest. Yang dilakukannya:

- Menyambung baris teks yang terpotong lebar kolom sumber.
- Membuang nomor halaman dan judul bagian PDF yang ikut terbawa ke teks soal atau pilihan; setiap baris yang dibuang tercantum di laporan impor (`sisa_halaman_dibuang`).
- Memakai gambar soal dari PDF untuk soal figural (`hasVisualContent`) dan untuk semua soal hitungan TIU, karena pecahan, pangkat, tabel, dan grafik hilang atau rusak pada teks hasil ekstraksi. Pada soal itu `pertanyaan` kosong dan pilihannya berlabel "Pilihan A" … "Pilihan E".
- Memasang bacaan bersama pada soal yang memakainya. Di sumber, bacaan itu tercetak setelah soal sebelumnya (`<id soal itu>-bacaan-<urutan>.png`); daftar pemakainya ada di `BACAAN` pada adapter, dan impor berhenti bila ada bacaan yang belum terdaftar.
- Menandai `tanpaNilai` pada soal berstatus `excluded_from_scoring…` (TKP nomor 91 di `prediksi-02` dan `tryout-06`). Soal itu tetap tampil dengan `catatan`, tetapi tidak ikut skor. Soal tanpa pilihan jawaban juga ditandai demikian, kecuali yang pilihannya terbukti tercetak pada gambar soalnya (`PILIHAN_PADA_GAMBAR`: kedua soal nomor 63).
- Menambahkan `catatanInternal` (tidak ditampilkan kepada peserta) pada kunci hasil inferensi (`prediksi-07` nomor 34) dan pada soal yang pilihannya dibaca dari gambar.
- Merapikan teks pembahasan tanpa mengubah isinya (nomor halaman dan judul bagian yang terbawa dibuang, penanda daftar disatukan dengan barisnya, pembahasan yang menempel di soal sebelumnya dikembalikan ke soalnya, baris "Jawaban" yang tercetak di PDF tetapi hilang di data paket dikembalikan lewat `JAWABAN_TERCETAK`).
- Memasang gambar pembahasan asli (`pembahasanGambar`) pada soal hitungan dan figural TIU.

Bentuk berkas yang dibaca situs:

```json
{
  "id": "tryout-01",
  "jumlahSoal": 110,
  "durasiMenit": 100,
  "rincian": { "TWK": 30, "TIU": 35, "TKP": 45 },
  "soal": [
    {
      "id": "tryout-01-059",
      "nomor": 59,
      "kategori": "TIU",
      "pertanyaan": "Teks soal",
      "gambar": ["soal/tryout-01-059-1.png"],
      "opsi": [{ "kode": "A", "teks": "Pilihan A" }, { "kode": "B", "teks": "Pilihan B" }],
      "kunci": "A",
      "pembahasan": "Teks pembahasan"
    },
    {
      "id": "tryout-01-066",
      "nomor": 66,
      "kategori": "TKP",
      "pertanyaan": "Teks soal",
      "opsi": [{ "kode": "A", "teks": "Pilihan A", "skor": 5 }, { "kode": "B", "teks": "Pilihan B", "skor": 3 }]
    }
  ]
}
```

- Jawaban, tanda ragu-ragu, dan urutan tampil selalu merujuk `id` soal, sehingga kunci, bobot, pembahasan, dan gambar selalu ikut soalnya. `acak: true` pada berkas paket mengacak urutan soal di dalam tiap kategori.
- TWK dan TIU memakai `kunci` (benar = 5, salah atau kosong = 0). TKP memakai `skor` pada setiap opsi, tanpa `kunci`.
- `gambar` adalah satu alamat atau daftar alamat relatif terhadap folder `public/`.
- Paket hanya berstatus **Tersedia** bila jumlah soal dan komposisinya cocok, semua ID unik, setiap soal TWK/TIU yang dinilai punya `kunci` yang ada di pilihannya, dan setiap opsi TKP yang dinilai punya `skor`. Selain itu paket berstatus **Belum tersedia** dan ujiannya tidak dapat dimulai; kekurangannya ditulis di konsol browser.

## Struktur

- `src/components/pages/`, `src/components/landing-page.tsx`: isi tiap halaman, dipakai bersama oleh pratinjau dan keluaran statis.
- `src/components/site-layout.tsx`: menu dan kaki halaman.
- `src/components/exam-screen.tsx`, `result-view.tsx`: layar ujian dan hasil.
- `src/lib/ujian.ts`: penilaian dan hitung waktu; `src/lib/penyimpanan.ts`: LocalStorage.
- `src/data/`: paket soal dan teks tetap; `scripts/impor_bank_soal.py`: adapter bank soal. Tautan dukungan SociaBuzz ada di `src/data/site.ts`, dibuka di tab baru tanpa widget melayang.
- `src/static-router.tsx`, `static/`: titik masuk mandiri (alamat memakai `#/`), tanpa server.
- `vite.static.config.ts`: konfigurasi keluaran GitHub Pages.
- `src/routes/`: pembungkus untuk pratinjau editor; tidak disertakan dalam keluaran statis.

`bun run dev` tetap menjalankan pratinjau TanStack Start bawaan editor. Untuk penggunaan tanpa server aplikasi dan penerbitan mandiri, gunakan perintah `*:static` di atas.
