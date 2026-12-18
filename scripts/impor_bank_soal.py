#!/usr/bin/env python3
"""Adapter bank soal RUANG ASN.

Mengubah folder hasil ekstrak ZIP bank soal (manifest.json, packages/*.json) beserta gambar yang dipotong dari PDF
sumber oleh scripts/potong_pembahasan.py (images/soal, images/pembahasan) menjadi berkas yang dibaca situs:
src/data/paket/<id>.json dan public/soal/*.png.

    python3 scripts/impor_bank_soal.py /jalur/ke/folder-zip

Adapter tidak pernah mengubah kunci, bobot, atau isi pembahasan. Yang disesuaikan hanya bentuk data:
- baris teks yang terpotong oleh lebar kolom sumber disambung kembali;
- soal figural dan semua soal hitungan TIU memakai gambar soalnya dari PDF sumber (images/soal/<id soal>-<urutan>.png),
  karena pecahan, pangkat, tabel, dan grafik hilang atau rusak pada teks hasil ekstraksi (keputusan pemilik);
- bacaan bersama yang pada sumber tercetak setelah soal sebelumnya dipasang pada soal yang memakainya (BACAAN);
- nomor halaman dan judul bagian PDF yang ikut terbawa ke teks soal atau pilihan (baris berisi angka saja) dibuang;
  setiap baris yang dibuang tercantum di laporan impor (sisa_halaman_dibuang);
- bacaan bersama yang menempel di pilihan terakhir soal sebelumnya dilepas dari pilihan itu (bacaannya tampil sebagai
  gambar pada soal yang memakainya);
- soal berstatus "excluded_from_scoring" atau tanpa pilihan jawaban ditandai tanpaNilai;
- pembahasan dirapikan tanpa mengubah isinya: nomor halaman, judul bagian, dan tabel bobot TKP yang ikut terbawa
  dibuang, penanda daftar disatukan dengan barisnya, pola deret dijadikan satu baris, "90o" menjadi "90°" dan
  "cm2" menjadi "cm²"; pembahasan soal berikutnya yang menempel dipindahkan ke soalnya;
- pembahasan soal hitungan, figural, dan yang teksnya tidak utuh memakai gambar pembahasan asli
  images/pembahasan/<id soal>-<urutan>.png.
Setiap kejanggalan lain menghentikan impor dengan daftar masalah.
"""
import json
import re
import shutil
import sys
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
TUJUAN_DATA = AKAR / "src" / "data" / "paket"
TUJUAN_GAMBAR = AKAR / "public" / "soal"
KODE = ["A", "B", "C", "D", "E"]

CATATAN_TABEL = "Soal ini tidak dihitung dalam skor karena tabel bobot pada sumbernya bermasalah."
CATATAN_TANPA_OPSI = "Pilihan jawaban soal ini tidak tersedia pada data sumber, sehingga soal tidak dapat dijawab dan tidak dihitung dalam skor."

# Bacaan bersama: pada sumber, bacaan untuk beberapa soal tercetak setelah soal sebelumnya, sehingga tidak ada di
# teks soal yang memakainya. potong_pembahasan.py menyimpannya sebagai <id soal sebelumnya>-bacaan-<urutan>.png.
# (paket, nomor soal yang memakai bacaan); bacaannya tercetak setelah soal bernomor satu sebelum yang pertama.
BACAAN = [
    ("tryout-01", [40, 41, 42]),
    ("tryout-04", [27, 28, 29, 30]),
    ("tryout-04", [41, 42]),
    ("tryout-05", [27, 28, 29, 30]),
    ("tryout-06", [27, 28, 29, 30]),
    ("prediksi-03", [40, 41, 42]),
    ("prediksi-06", [9, 10]),
    ("prediksi-07", [41, 42]),
    ("prediksi-08", [40, 41]),
]
# Soal figural yang pilihannya tidak ada pada data paket tetapi tercetak utuh (A–E) pada gambar soalnya di PDF sumber.
PILIHAN_PADA_GAMBAR = {"tryout-06-063", "prediksi-08-063"}
CATATAN_PILIHAN = "Pilihan soal ini tidak ada pada data paket; dibaca dari gambar soal pada PDF sumber."
# Pembahasan yang baris "Jawaban: <huruf>"-nya tercetak pada PDF sumber tetapi hilang pada data paket (terpotong judul bagian).
JAWABAN_TERCETAK = {"tryout-04-030": "A"}
CATATAN_INFERENSI = "Kunci soal ini disimpulkan dari pembahasan sumber; sumber tidak mencetak huruf jawabannya."

AWAL_BACAAN = re.compile(r"^(Soal \d|Teks (berikut|untuk)|Perhatikan bacaan)")  # kalimat pembuka bacaan bersama
AWAL_BARIS_BARU = re.compile(r"^\s*(\(?\d+[.)]|\(?[a-eA-E][.)]\s|[-•=–]|Jawaban\s*:)")


def sambung(teks):
    """Menyambung baris yang terpotong lebar kolom sumber; baris pendek (hitungan, daftar) tetap terpisah."""
    if not teks:
        return teks
    teks = re.sub(r"[\x00-\x08\x0b-\x1f\x7f-\x9f]", "", teks)  # sisa karakter kendali dari ekstraksi
    hasil = []
    sebelum = ""
    for baris in teks.split("\n"):
        baris = baris.rstrip()
        isi = baris.strip()
        gabung = (
            bool(hasil and hasil[-1] and isi)
            and len(sebelum) >= 28
            and "=" not in sebelum
            and "=" not in isi
            and not AWAL_BARIS_BARU.match(baris)
            and not (sebelum[-1:] in ".?!:" and len(isi) < 20)
        )
        if gabung:
            hasil[-1] = hasil[-1] + ("" if hasil[-1].endswith("-") else " ") + isi
        else:
            hasil.append(baris)
        sebelum = baris
    return re.sub(r"\n{3,}", "\n\n", "\n".join(hasil)).strip()


SISA_HALAMAN_SOAL = re.compile(r"^(\d{1,3}|Tes (Inteligensi|Intelegensi|Inteligensia|Intelegensia)|Umum \(TIU\)|Tes Karakteristik|Pribadi \(TKP\)|Tes Wawasan|Kebangsaan \(TWK\))$")


def buang_sisa_halaman(teks, tempat, laporan):
    """Membuang nomor halaman dan judul bagian PDF yang ikut terbawa ke teks soal atau pilihan.

    Nomor halaman tercetak sendirian pada satu baris, di tengah atau di akhir teks. Teks yang hanya satu baris
    (misalnya pilihan berisi satu angka) tidak disentuh. Setiap baris yang dibuang dicatat di laporan impor.
    """
    baris = (teks or "").split("\n")
    if sum(1 for b in baris if b.strip()) < 2:
        return teks
    hasil = []
    for b in baris:
        if SISA_HALAMAN_SOAL.match(b.strip()):
            laporan["sisa_halaman_dibuang"].append(f"{tempat}: {b.strip()}")
        else:
            hasil.append(b)
    return "\n".join(hasil)


OPERASI = re.compile(r"^[+\-–−×:÷]\s?\d+(?:[.,]\d+)?$")
PENANDA = re.compile(r"^(•|\d{1,2}[.)]|\(?[a-zA-Z][.)])$")
SISA_HALAMAN = re.compile(r"^(\d{1,3}|\.|Jawaban\s*:|Tes (Inteligensi|Intelegensi|Inteligensia|Intelegensia)|Umum \(TIU\))$")
SATU_TANDA = re.compile(r"^[=+\-–−×:÷⇒/()]$")
AWAL_TABEL_TKP = re.compile(r"\nTes Karakteristik\s*\nPribadi \(TKP\)")


def rapikan_pembahasan(teks, kategori):
    """Merapikan pembahasan tanpa mengubah isinya; lihat keterangan di awal berkas."""
    teks = re.sub(r"[\x00-\x08\x0b-\x1f\x7f-\x9f\uf8eb-\uf8f8]", "", teks)  # karakter kendali dan potongan kurung besar
    teks = AWAL_TABEL_TKP.split(teks)[0]
    baris = [b.rstrip() for b in teks.split("\n")]
    while baris and (not baris[-1].strip() or SISA_HALAMAN.match(baris[-1].strip())):
        baris.pop()
    hasil = []
    i = 0
    while i < len(baris):
        isi = baris[i].strip()
        if kategori == "TWK" and i > 0 and re.fullmatch(r"\d{1,3}", isi):
            i += 1  # nomor halaman yang terselip di tengah kalimat
            continue
        if kategori == "TIU" and re.fullmatch(r"\d{2,3}", isi) and 0 < i < len(baris) - 1 and min(len(baris[i - 1].strip()), len(baris[i + 1].strip())) >= 25:
            i += 1  # nomor halaman di antara dua baris kalimat pembahasan verbal
            continue
        if re.fullmatch(r"\d{1,3}\.", isi) and hasil and len(hasil[-1].strip()) >= 28 and (i + 1 == len(baris) or not baris[i + 1].strip()):
            hasil[-1] = hasil[-1].rstrip() + " " + isi  # angka penutup kalimat ("... ayat 4.") yang turun baris
            i += 1
            continue
        if OPERASI.match(isi):
            j = i
            while j < len(baris) and OPERASI.match(baris[j].strip()):
                j += 1
            if j - i >= 2:
                hasil.append("   ".join(b.strip() for b in baris[i:j]))
                i = j
                continue
        if PENANDA.match(isi) and i + 1 < len(baris) and len(baris[i + 1].strip()) > 2:
            hasil.append(isi + " " + baris[i + 1].strip())
            i += 2
            continue
        hasil.append(baris[i])
        i += 1
    teks = re.sub(r"(?<=\d)o(?=[\s.,;)]|$)", "°", "\n".join(hasil), flags=re.M)
    teks = re.sub(r"\b(mm|cm|dm|m|km)([23])\b", lambda m: m.group(1) + {"2": "²", "3": "³"}[m.group(2)], teks)
    return sambung(teks)


def tidak_utuh(teks):
    """Benar bila pembahasan memuat sisa rumus bertumpuk, tabel, atau diagram yang susunannya hilang saat diekstrak."""
    if re.search(r"Perhatikan (pembahasan|diagram|gambar|tabel)|[Dd]iagram", teks):
        return True  # merujuk gambar pembahasan yang tidak ikut dalam data
    beruntun = 0
    for baris in teks.split("\n")[1:]:
        isi = baris.strip()
        if not isi:
            continue
        if len(isi) <= 2 and isi != "…":
            return True
        beruntun = beruntun + 1 if len(isi) <= 12 else 0
        if beruntun >= 6:
            return True
    return False


def pisah_pembahasan(daftar):
    """Memindahkan pembahasan soal berikutnya yang pada sumber menempel di akhir pembahasan sebuah soal."""
    hasil = [q.get("explanation") or "" for q in daftar]
    for i in range(len(daftar) - 1):
        if hasil[i + 1]:
            continue
        cocok = re.search(rf"(Jawaban\s*:\s*[A-E])\s*\n({i + 2}\.? .*Jawaban\s*:\s*{daftar[i + 1].get('correctAnswer')})\s*$", hasil[i], flags=re.S)
        if cocok:
            hasil[i], hasil[i + 1] = hasil[i][: cocok.end(1)], cocok.group(2)
    return hasil


def rusak(teks):
    """Benar bila teks berisi tumpukan baris sangat pendek, tanda rumus yang hancur saat diekstrak."""
    if not teks:
        return False
    beruntun = terpanjang = 0
    for baris in teks.split("\n"):
        if len(baris.strip()) <= 2:
            beruntun += 1
            terpanjang = max(terpanjang, beruntun)
        else:
            beruntun = 0
    return terpanjang >= 4


TANDA_HITUNGAN = re.compile(r"[0-9<>+×÷√%]")


def hitungan(q, nomor):
    """Soal TIU non-verbal: memuat angka atau tanda hitung, deret, atau teksnya rusak saat diekstrak."""
    opsi = (q["options"] or {}).values()
    teks = q["question"] + " " + " ".join(v or "" for v in opsi)
    return bool(
        TANDA_HITUNGAN.search(teks)
        or rusak(q["question"])
        or any(rusak(v) or not (v or "").strip() for v in opsi)
        or (nomor >= 43 and "..." in q["question"])
    )


def ubah_paket(folder, info, masalah, laporan):
    pid = info["id"]
    data = json.loads((folder / "packages" / f"{pid}.json").read_text(encoding="utf-8"))
    soal_keluar = []
    hitung = {"TWK": 0, "TIU": 0, "TKP": 0}
    if data["id"] != pid or data["totalQuestions"] != info["totalQuestions"] or data["durationMinutes"] != info["durationMinutes"]:
        masalah.append(f"{pid}: berkas paket tidak cocok dengan manifest.")
    pembahasan_semua = pisah_pembahasan(data["questions"])
    for urut, q in enumerate(data["questions"], 1):
        qid = q["id"]
        if qid != f"{pid}-{urut:03d}" or q["sourceNumber"] != urut:
            masalah.append(f"{qid}: ID atau nomor tidak berurutan.")
        kategori = q["category"]
        hitung[kategori] = hitung.get(kategori, 0) + 1
        opsi_sumber = q["options"] or {}
        catatan_internal = []
        sumber_gambar = sorted((folder / "images" / "soal").glob(f"{qid}-[0-9]*.png"))
        if not opsi_sumber and qid in PILIHAN_PADA_GAMBAR and q.get("correctAnswer") in KODE and sumber_gambar:
            opsi_sumber = {kode: f"Pilihan {kode}" for kode in KODE}
            catatan_internal.append(CATATAN_PILIHAN)
            laporan["pilihan_pada_gambar"].append(qid)
        tanpa_opsi = len(opsi_sumber) == 0
        dikecualikan = str(q.get("scoringStatus", "")).startswith("excluded")
        if not tanpa_opsi and sorted(opsi_sumber) != KODE:
            masalah.append(f"{qid}: pilihan jawaban bukan A–E.")
        visual = bool(q["hasVisualContent"])
        # Soal yang seluruh isinya dibaca dari gambar sumber, bukan dari teks hasil ekstraksi.
        pakai_gambar = kategori == "TIU" and not visual and not tanpa_opsi and hitungan(q, urut)
        bacaan = [asal for paket_bacaan, nomor_bacaan in BACAAN if paket_bacaan == pid and urut in nomor_bacaan for asal in sorted((folder / "images" / "soal").glob(f"{pid}-{nomor_bacaan[0] - 1:03d}-bacaan-*.png"))]
        if any(paket_bacaan == pid and urut in nomor_bacaan for paket_bacaan, nomor_bacaan in BACAAN) and not bacaan:
            masalah.append(f"{qid}: gambar bacaan bersama tidak ada.")
        if list((folder / "images" / "soal").glob(f"{qid}-bacaan-*.png")) and not any(paket_bacaan == pid and nomor_bacaan[0] - 1 == urut for paket_bacaan, nomor_bacaan in BACAAN):
            masalah.append(f"{qid}: bacaan setelah soal ini belum terdaftar di BACAAN.")

        gambar = []
        if visual or pakai_gambar or bacaan:
            if not sumber_gambar:
                masalah.append(f"{qid}: soal bergambar tanpa gambar.")
            for asal in bacaan + sumber_gambar:
                shutil.copyfile(asal, TUJUAN_GAMBAR / asal.name)
                gambar.append(f"soal/{asal.name}")

        soal = {"id": qid, "nomor": urut, "kategori": kategori, "pertanyaan": "" if pakai_gambar or bacaan or visual else sambung(buang_sisa_halaman(q["question"], qid, laporan))}
        if gambar:
            soal["gambar"] = gambar
        opsi = []
        for kode in sorted(opsi_sumber):
            teks = f"Pilihan {kode}" if pakai_gambar else sambung(buang_sisa_halaman(opsi_sumber[kode], f"{qid} pilihan {kode}", laporan))
            butir = {"kode": kode, "teks": teks}
            if kategori == "TKP" and not dikecualikan:
                bobot = (q.get("weights") or {}).get(kode)
                if not isinstance(bobot, int):
                    masalah.append(f"{qid}: bobot pilihan {kode} tidak ada.")
                else:
                    butir["skor"] = bobot
            opsi.append(butir)
        # Bacaan bersama untuk soal berikutnya tercetak tepat setelah pilihan terakhir soal ini, sehingga pada data paket
        # menempel di pilihan itu. Bacaannya sendiri sudah dipasang sebagai gambar pada soal yang memakainya (BACAAN).
        if opsi and any(paket_bacaan == pid and nomor_bacaan[0] - 1 == urut for paket_bacaan, nomor_bacaan in BACAAN) and not pakai_gambar:
            baris = (opsi_sumber[opsi[-1]["kode"]] or "").split("\n")
            awal = next((i for i, b in enumerate(baris) if i > 0 and AWAL_BACAAN.match(b.strip())), None)
            if awal is None:
                masalah.append(f"{qid}: awal bacaan bersama pada pilihan terakhir tidak ditemukan.")
            else:
                opsi[-1]["teks"] = sambung(buang_sisa_halaman("\n".join(baris[:awal]), f"{qid} pilihan {opsi[-1]['kode']}", laporan))
                laporan["bacaan_dipisah_dari_pilihan"].append(f"{qid}: {baris[awal].strip()}")
        soal["opsi"] = opsi

        if kategori == "TKP":
            if not dikecualikan and sorted((q.get("weights") or {}).values(), key=str) != [1, 2, 3, 4, 5]:
                masalah.append(f"{qid}: bobot TKP bukan 1–5.")
        elif not tanpa_opsi:
            if q["correctAnswer"] not in opsi_sumber:
                masalah.append(f"{qid}: kunci tidak ada di pilihan.")
            soal["kunci"] = q["correctAnswer"]
        if pembahasan_semua[urut - 1]:
            soal["pembahasan"] = rapikan_pembahasan(pembahasan_semua[urut - 1], kategori)
            if qid in JAWABAN_TERCETAK:
                if JAWABAN_TERCETAK[qid] != q["correctAnswer"] or "Jawaban" in soal["pembahasan"]:
                    masalah.append(f"{qid}: baris jawaban tercetak tidak cocok dengan data paket.")
                soal["pembahasan"] += f"\nJawaban: {JAWABAN_TERCETAK[qid]}"
            if not q.get("explanation"):
                laporan["pembahasan_dipindahkan"].append(qid)
            if kategori == "TIU" and tidak_utuh(soal["pembahasan"]):
                soal["pembahasanTidakUtuh"] = True
            elif tidak_utuh(soal["pembahasan"]):
                laporan["pembahasan_lain_diperiksa"].append(qid)
        elif kategori != "TKP":
            laporan["tanpa_pembahasan"].append(qid)
        # Pembahasan soal hitungan, figural, dan yang teksnya tidak utuh memakai potongan PDF sumber bila tersedia.
        gambar_pembahasan = []
        if kategori == "TIU" and (pakai_gambar or visual or soal.get("pembahasanTidakUtuh")):
            for asal in sorted((folder / "images" / "pembahasan").glob(f"{qid}-*.png")):
                shutil.copyfile(asal, TUJUAN_GAMBAR / f"pembahasan-{asal.name}")
                gambar_pembahasan.append(f"soal/pembahasan-{asal.name}")
        if gambar_pembahasan:
            soal["pembahasanGambar"] = gambar_pembahasan
            soal.pop("pembahasanTidakUtuh", None)
            laporan["pembahasan_pakai_gambar"].append(qid)

        if dikecualikan:
            soal["tanpaNilai"] = True
            soal["catatan"] = CATATAN_TABEL
            laporan["tanpa_nilai"].append(qid)
        elif tanpa_opsi:
            soal["tanpaNilai"] = True
            soal["catatan"] = CATATAN_TANPA_OPSI
            laporan["tanpa_opsi"].append(qid)
        elif str((q.get("answerValidation") or {}).get("status", "")).startswith("inferred"):
            catatan_internal.append(CATATAN_INFERENSI)
            laporan["kunci_inferensi"].append(qid)
        if catatan_internal:
            soal["catatanInternal"] = " ".join(catatan_internal)
        if soal.get("pembahasanTidakUtuh"):
            laporan["pembahasan_tidak_utuh"].append(qid)
        if pakai_gambar:
            laporan["hitungan_pakai_gambar"].append(qid)
        if bacaan:
            laporan["bacaan_bersama"].append(qid)
        soal_keluar.append(soal)

    if hitung != info["categoryCounts"] or len(soal_keluar) != info["totalQuestions"]:
        masalah.append(f"{pid}: komposisi {hitung} tidak cocok dengan manifest {info['categoryCounts']}.")
    keluar = {
        "id": pid,
        "jumlahSoal": info["totalQuestions"],
        "durasiMenit": info["durationMinutes"],
        "rincian": info["categoryCounts"],
        "soal": soal_keluar,
    }
    (TUJUAN_DATA / f"{pid}.json").write_text(json.dumps(keluar, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    for tujuan in (TUJUAN_DATA, TUJUAN_GAMBAR):
        shutil.rmtree(tujuan, ignore_errors=True)
        tujuan.mkdir(parents=True)
    masalah = []
    laporan = {k: [] for k in ("tanpa_nilai", "tanpa_opsi", "kunci_inferensi", "hitungan_pakai_gambar", "bacaan_bersama", "tanpa_pembahasan", "pembahasan_dipindahkan", "pembahasan_tidak_utuh", "pembahasan_lain_diperiksa", "pembahasan_pakai_gambar", "pilihan_pada_gambar", "sisa_halaman_dibuang", "bacaan_dipisah_dari_pilihan")}
    if [p["id"] for p in manifest["packages"]] != manifest["displayOrder"]:
        masalah.append("Urutan paket di manifest tidak konsisten.")
    for info in manifest["packages"]:
        ubah_paket(folder, info, masalah, laporan)
    print(json.dumps({"paket": len(manifest["packages"]), "gambar": len(list(TUJUAN_GAMBAR.glob("*.png"))), **laporan}, ensure_ascii=False, indent=1))
    if masalah:
        print("\nMASALAH:", *masalah, sep="\n- ")
        sys.exit(1)


if __name__ == "__main__":
    main()
