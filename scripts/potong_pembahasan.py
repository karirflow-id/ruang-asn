#!/usr/bin/env python3
"""Memotong gambar soal TWK/TIU dan gambar pembahasan TIU dari PDF sumber RUANG ASN.

    python3 scripts/potong_pembahasan.py /jalur/ke/folder-zip /jalur/ke/folder-pdf   (memerlukan Pillow dan poppler-utils)

Untuk setiap paket, skrip mencari nomor soal dan nomor pembahasan 1–65 pada halaman PDF (dua kolom), lalu menyimpan
- daerah tiap soal TWK/TIU sebagai <folder-zip>/images/soal/<id soal>-<urutan>.png, dan bacaan bersama yang tercetak
  setelah sebuah soal sebagai <id soal itu>-bacaan-<urutan>.png;
- daerah tiap pembahasan TIU sebagai <folder-zip>/images/pembahasan/<id soal>-<urutan>.png.
Berkas itu dipasang oleh scripts/impor_bank_soal.py. Skrip tidak mengubah isi apa pun: gambar adalah potongan halaman
sumber apa adanya. Skrip berhenti dengan daftar masalah bila sebuah nomor tidak ditemukan, teks pada potongan soal
atau pembahasan tidak cocok dengan data paket, atau huruf "Jawaban" pada potongan berbeda dari kunci soal.
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

DPI = 144  # gambar pembahasan
DPI_SOAL = 216  # gambar soal: tetap tajam saat diperbesar dan di layar HP
KIRI = 56.7  # tepi kiri kolom kiri pada semua halaman, dalam poin
LEBAR_KOLOM = 221.1  # jarak tepi kiri kolom kiri ke tepi kiri kolom kanan, dalam poin
ATAS, BAWAH = 44.0, 694.0  # batas isi halaman; di luar itu kepala dan kaki halaman
BAWAH_LUAS = 724.0  # isi kolom yang meluber ke samping kaki halaman (deretan pilihan soal figural) ikut terpotong
KATA = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>')
AWAL_BACAAN = ("Soal", "Teks", "Perhatikan")  # kata pertama bacaan bersama, tercetak di tepi kiri kolom setelah sebuah soal
JUDUL_BAGIAN = ("Tes", "Wawasan", "Intelegensi", "Inteligensi", "Karakteristik", "Pembahasan")
HALAMAN = re.compile(r"<page [^>]*>(.*?)</page>", re.S)


def pita_gambar(gambar):
    """Daftar [awal, akhir) baris piksel yang berisi tinta; garis putus-putus pemisah kolom di tepi kanan diabaikan."""
    abu = gambar.convert("L")
    lebar, tinggi = abu.size
    piksel = abu.load()
    bertinta = [any(piksel[x, y] < 200 for x in range(lebar - 14)) for y in range(tinggi)]
    pita = []
    y = 0
    while y < tinggi:
        if bertinta[y]:
            awal = y
            while y < tinggi and bertinta[y]:
                y += 1
            pita.append([awal, y])
        else:
            y += 1
    return pita


def kata_per_halaman(pdf, awal, akhir):
    keluaran = subprocess.run(["pdftotext", "-f", str(awal), "-l", str(akhir), "-bbox", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    return {
        awal + i: [(float(a), float(b), float(c), float(d), t) for a, b, c, d, t in KATA.findall(isi)]
        for i, isi in enumerate(HALAMAN.findall(keluaran))
    }


def cari_letak(kata, awal, akhir, terakhir):
    """Letak (halaman, kolom, y) nomor 1..terakhir yang tercetak di tepi kiri kolom, berurutan."""
    penanda = []
    for h in range(awal, akhir + 1):
        for x0, y0, _, _, t in kata.get(h, []):
            if ATAS < y0 < BAWAH and re.fullmatch(r"\d{1,3}\.?", t):
                for kolom in (0, 1):
                    if abs(x0 - (KIRI + kolom * LEBAR_KOLOM)) < 2.5:
                        penanda.append((h, kolom, y0, int(t.rstrip("."))))
    letak = {}
    for h, kolom, y, nomor in sorted(penanda):
        if nomor == len(letak) + 1 and nomor <= terakhir:
            letak[nomor] = (h, kolom, y)
    return letak


def susun_ruas(mulai, selesai, puncak, dasar):
    """Ruas (halaman, kolom, y atas, y bawah) dari sebuah nomor sampai tepat sebelum nomor berikutnya."""
    h, kolom, y = mulai
    ruas = []
    while (h, kolom) < selesai[:2]:
        ruas.append((h, kolom, puncak(h, kolom, y) if not ruas else y, dasar(h, kolom)))
        h, kolom, y = (h, 1, ATAS) if kolom == 0 else (h + 1, 0, ATAS)
    ruas.append((h, kolom, puncak(h, kolom, y) if not ruas else y, puncak(*selesai) if selesai[2] < BAWAH else dasar(h, kolom)))
    return ruas


def di_kolom(x0, kolom):
    return (x0 < KIRI + LEBAR_KOLOM - 5) == (kolom == 0)


def belah(ruas, titik):
    """Membelah ruas pada titik (halaman, kolom, y): bagian sebelum dan bagian mulai titik itu."""
    sebelum, sesudah = [], []
    for h, kolom, y0, y1 in ruas:
        if (h, kolom) < titik[:2] or ((h, kolom) == titik[:2] and y1 <= titik[2]):
            sebelum.append((h, kolom, y0, y1))
        elif (h, kolom) == titik[:2] and y0 < titik[2]:
            sebelum.append((h, kolom, y0, titik[2] - 2))
            sesudah.append((h, kolom, titik[2] - 2, y1))
        else:
            sesudah.append((h, kolom, y0, y1))
    return sebelum, sesudah


def kata_ruas(ruas, kata):
    """Kata di dalam ruas, urut baca, sebagai (halaman, kolom, x, y atas, y bawah, teks)."""
    return [
        (h, kolom, x0, wy0, wy1, t)
        for h, kolom, y0, y1 in ruas
        for x0, wy0, _, wy1, t in sorted(kata.get(h, []), key=lambda w: (round(w[1]), w[0]))
        if y0 <= wy0 < y1 and di_kolom(x0, kolom)
    ]


def ringkas(teks):
    return re.sub(r"[^a-z0-9]", "", (teks or "").lower())


def simpan_ruas(pdf, ruas, tujuan, nama, kata, dpi=DPI, awal=0):
    """Menyimpan tiap ruas yang berisi sebagai <nama>-<urutan>.png; mengembalikan jumlah gambar."""
    tujuan.mkdir(parents=True, exist_ok=True)
    SKALA = dpi / 72
    urutan = awal
    for rh, rk, y0, y1 in ruas:
        if y1 - y0 < 6:
            continue
        x = KIRI + rk * LEBAR_KOLOM - 5
        # Baris terakhir kolom yang meluber ke tinggi kaki halaman: ikut dipotong, kaki halaman di sampingnya diputihkan.
        luber = [(x0, x1, wy1) for x0, wy0, x1, wy1, _ in kata.get(rh, []) if wy0 < y1 < wy1 and wy1 - wy0 < 12 and di_kolom(x0, rk)] if y1 < BAWAH_LUAS else []
        batas_kaki = y1
        if luber:
            y1 = max(b for _, _, b in luber) + 1.5
        with tempfile.TemporaryDirectory() as sementara:
            subprocess.run(
                ["pdftoppm", "-f", str(rh), "-l", str(rh), "-r", str(dpi), "-png", "-singlefile",
                 "-x", str(round(x * SKALA)), "-y", str(round(y0 * SKALA)), "-W", str(round((LEBAR_KOLOM - 6 + (10 if rk else 9.5)) * SKALA)), "-H", str(round((y1 - y0) * SKALA)),
                 str(pdf), f"{sementara}/p"],
                check=True,
            )
            warna = Image.open(f"{sementara}/p.png").convert("RGB")
        # Gambar berwarna (grafik, diagram) disimpan berwarna; selain itu abu-abu.
        berwarna = warna.convert("HSV").getchannel("S").getextrema()[1] > 90
        gambar = warna if berwarna else warna.convert("L")
        putih = (255, 255, 255) if berwarna else 255
        if luber:
            bawah = gambar.crop((0, round((batas_kaki - y0) * SKALA), gambar.width, gambar.height))
            gambar.paste(putih, (0, round((batas_kaki - y0) * SKALA), gambar.width, gambar.height))
            for x0, x1, _ in luber:
                kiri_px, kanan_px = max(0, round((x0 - x - 3) * SKALA)), min(gambar.width, round((x1 - x + 3) * SKALA))
                gambar.paste(bawah.crop((kiri_px, 0, kanan_px, bawah.height)), (kiri_px, round((batas_kaki - y0) * SKALA)))
        abu = gambar.convert("L")
        if rk == 0:
            # Kolom kiri dirender sampai tepi kolom kanan; bagian itu hanya dipakai bila gambar soal melewati garis pemisah kolom.
            lebar = round((LEBAR_KOLOM - 3) * SKALA)
            if not any(abu.getpixel((px, py)) < 140 for px in range(lebar - round(6.5 * SKALA), lebar - round(4 * SKALA)) for py in range(gambar.height)):
                lebar -= round(3 * SKALA)  # tanpa garis pemisah kolom
                gambar = gambar.crop((0, 0, lebar, gambar.height))
        else:
            # Titik ujung garis pemisah kolom yang menyentuh tepi kiri potongan kolom kanan diputihkan.
            strip, sela = round(2.2 * SKALA), round(3.6 * SKALA)
            for py in range(gambar.height):
                if any(abu.getpixel((px, py)) < 200 for px in range(strip)) and not any(abu.getpixel((px, py)) < 200 for px in range(strip, sela)):
                    gambar.paste(putih, (0, py, strip, py + 1))
        pita = pita_gambar(gambar.crop((0, 0, lebar, gambar.height)) if rk == 0 else gambar)
        # Garis hias di atas judul bagian berikutnya: pita tipis yang terpisah di akhir potongan.
        while len(pita) > 1 and pita[-1][1] - pita[-1][0] < 1.5 * SKALA and pita[-1][0] - pita[-2][1] > 3 * SKALA:
            pita.pop()
        if not pita or pita[-1][1] - pita[0][0] < 5 * SKALA:
            continue  # kosong, atau hanya garis hias
        urutan += 1
        ruang = round(SKALA * 4)
        gambar.crop((0, max(0, pita[0][0] - ruang), gambar.width, min(gambar.height, pita[-1][1] + ruang))).quantize(64 if berwarna else 16).save(tujuan / f"{nama}-{urutan}.png", optimize=True)
    return urutan - awal


def potong_paket(folder, folder_pdf, info, masalah):
    data = json.loads((folder / "packages" / f"{info['id']}.json").read_text(encoding="utf-8"))
    pdf = folder_pdf / data["source"]["file"]
    awal, akhir = data["source"]["pages"]
    kata = kata_per_halaman(pdf, awal, akhir)
    mulai = next((h for h in sorted(kata) if any(t == "Pembahasan" and y1 - y0 > 15 for _, y0, _, y1, t in kata[h])), None)
    if mulai is None:
        masalah.append(f"{info['id']}: halaman pembahasan tidak ditemukan.")
        return 0

    def puncak(h, kolom, y):
        """Batas atas pembahasan: sedikit di atas nomornya agar pembilang pecahan ikut, tanpa menyentuh baris sebelumnya."""
        # Pangkat dan pembilang nomor itu sendiri (huruf kecil, lebih dekat dari jarak baris) bukan baris sebelumnya.
        di_atas = [y1 for x0, y0, _, y1, _ in kata.get(h, []) if y1 <= y and not (y1 > y - 3.2 and y1 - y0 < 9) and di_kolom(x0, kolom)]
        return max(y - 14, max(di_atas, default=0) + 0.5)

    def dasar(h, kolom):
        """Batas bawah kolom: diperluas bila kaki halaman (nomor halaman dan judul) tidak berada di bawah kolom itu."""
        kaki = [y0 for x0, y0, _, y1, t in kata.get(h, []) if y0 > BAWAH and di_kolom(x0, kolom) and (t in ("Seleksi", "Kompetensi", "Dasar") or (y1 - y0 > 15 and t.isdigit()))]
        return min(kaki) - 1.5 if kaki else BAWAH_LUAS

    letak_soal = cari_letak(kata, awal, mulai - 1, 110)
    tujuan_soal = folder / "images" / "soal"
    for q in data["questions"]:
        nomor = q["sourceNumber"]
        if q["category"] == "TKP":
            continue
        if nomor not in letak_soal or nomor + 1 not in letak_soal:
            masalah.append(f"{q['id']}: nomor soal tidak ditemukan pada PDF.")
            continue
        ruas = susun_ruas(letak_soal[nomor], letak_soal[nomor + 1], puncak, dasar)
        isi = kata_ruas(ruas, kata)
        # Judul bagian berikutnya (setelah soal terakhir TWK dan TIU) tidak ikut.
        judul = next(((h, k, y0) for h, k, _, y0, y1, t in isi if y1 - y0 > 12 and t in JUDUL_BAGIAN), None)
        if judul:
            ruas = belah(ruas, judul)[0]
        # Bacaan bersama untuk soal-soal berikutnya: mulai dari baris di tepi kiri kolom setelah pilihan soal ini.
        mula = next(((h, k, y0) for h, k, x0, y0, _, t in isi if t in AWAL_BACAAN and abs(x0 - KIRI - k * LEBAR_KOLOM) < 3 and (h, k, y0) > (*letak_soal[nomor][:2], letak_soal[nomor][2] + 5)), None)
        bacaan = []
        if mula:
            ruas, bacaan = belah(ruas, mula)
        tercetak = ringkas(" ".join(w[5] for w in kata_ruas(ruas, kata)))
        # Enam kata pertama soal (rumus pada data paket rusak, katanya tidak) harus tercetak pada potongan.
        kunci_kata = re.findall(r"[a-z]{4,}", q["question"].lower())[:6]
        if any(k not in tercetak for k in kunci_kata):
            masalah.append(f"{q['id']}: teks potongan soal pada PDF tidak cocok dengan data paket.")
            continue
        if not simpan_ruas(pdf, ruas, tujuan_soal, q["id"], kata, DPI_SOAL):
            masalah.append(f"{q['id']}: potongan soal kosong.")
        if bacaan and not simpan_ruas(pdf, bacaan, tujuan_soal, f"{q['id']}-bacaan", kata, DPI_SOAL):
            masalah.append(f"{q['id']}: potongan bacaan kosong.")
    letak = cari_letak(kata, mulai, akhir, 65)
    # Akhir pembahasan nomor 65: judul bagian TKP, bila ada di kolom yang sama atau sesudahnya.
    if 65 in letak:
        judul = sorted((h, 0 if di_kolom(x0, 0) else 1, y0) for h in range(letak[65][0], akhir + 1) for x0, y0, _, y1, t in kata.get(h, []) if t == "Karakteristik" and y1 - y0 > 12)
        judul = [j for j in judul if j > letak[65]]
        letak[66] = judul[0] if judul else (letak[65][0], letak[65][1], BAWAH)
    tujuan = folder / "images" / "pembahasan"
    jumlah = 0
    for q in data["questions"]:
        nomor = q["sourceNumber"]
        if q["category"] != "TIU":
            continue
        if nomor not in letak or nomor + 1 not in letak:
            masalah.append(f"{q['id']}: nomor pembahasan tidak ditemukan pada PDF.")
            continue
        ruas = susun_ruas(letak[nomor], letak[nomor + 1], puncak, dasar)
        teks = " ".join(w[5] for w in kata_ruas(ruas, kata))
        huruf = re.findall(r"Jawaban:\s*([A-E])\b", teks)
        if huruf and huruf[-1] != q["correctAnswer"]:
            masalah.append(f"{q['id']}: potongan pembahasan berjawaban {huruf[-1]}, kunci soal {q['correctAnswer']}.")
            continue
        urutan = simpan_ruas(pdf, ruas, tujuan, q["id"], kata)
        if urutan == 0:
            masalah.append(f"{q['id']}: potongan pembahasan kosong.")
        jumlah += urutan
    return jumlah


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    folder, folder_pdf = Path(sys.argv[1]), Path(sys.argv[2])
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    masalah = []
    for info in manifest["packages"]:
        print(info["id"], potong_paket(folder, folder_pdf, info, masalah), "gambar pembahasan")
    if masalah:
        print("\nMASALAH:", *masalah, sep="\n- ")
        sys.exit(1)


if __name__ == "__main__":
    main()
