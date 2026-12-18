import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, Flag } from "lucide-react";
import { bacaSesi, hapusSesi, simpanSesi, tambahRiwayat, type Sesi } from "../lib/penyimpanan";
import { alamatAset } from "../lib/aset";
import { ZoomImage } from "./zoom-image";
import { KATEGORI, NAMA_KATEGORI, acakUrutan, daftarGambar, formatWaktu, hitungHasil, sisaDetik, susunSoal, type Paket } from "../lib/ujian";

export function ExamScreen({ paket, onSelesai }: { paket: Paket; onSelesai: () => void }) {
  const [sesi, setSesi] = useState<Sesi | null>(null);
  const [sisa, setSisa] = useState<number | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const selesaiRef = useRef(false);
  const sesiRef = useRef<Sesi | null>(null);
  const soalRef = useRef<HTMLElement | null>(null);
  sesiRef.current = sesi;

  useEffect(() => {
    if (!konfirmasi) return;
    const tutup = (event: KeyboardEvent) => {
      if (event.key === "Escape") setKonfirmasi(false);
    };
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, [konfirmasi]);

  // Sesi dimuat dari penyimpanan lokal agar ujian berlanjut setelah halaman dimuat ulang.
  useEffect(() => {
    const lama = bacaSesi(paket.id);
    // Jawaban tersimpan yang tidak lagi cocok dengan bank soal (soal atau opsinya sudah berubah) dibuang.
    const tersimpan = lama && {
      ...lama,
      jawaban: Object.fromEntries(
        paket.soal.flatMap((soal) => {
          const kode = lama.jawaban[soal.id];
          return kode !== undefined && soal.opsi.some((opsi) => opsi.kode === kode) ? [[soal.id, kode]] : [];
        }),
      ),
      ragu: lama.ragu.filter((id) => paket.soal.some((soal) => soal.id === id)),
    };
    const awal: Sesi = tersimpan ?? {
      mulai: Date.now(),
      jawaban: {},
      ragu: [],
      aktif: 0,
      urutan: paket.acak ? acakUrutan(paket.soal) : paket.soal.map((soal) => soal.id),
    };
    if (!tersimpan) simpanSesi(paket.id, awal);
    setSesi(awal);
    setSisa(sisaDetik(awal.mulai, paket.durasiMenit, Date.now()));
  }, [paket]);

  const selesaikan = useCallback(() => {
    const sekarang = sesiRef.current;
    if (!sekarang || selesaiRef.current) return;
    selesaiRef.current = true;
    const selesai = Date.now();
    tambahRiwayat({
      id: `${paket.id}-${selesai}`,
      paketId: paket.id,
      namaPaket: paket.nama,
      selesai,
      lamaDetik: Math.min(paket.durasiMenit * 60, Math.round((selesai - sekarang.mulai) / 1000)),
      jawaban: sekarang.jawaban,
      urutan: susunSoal(paket, sekarang.urutan).map((soal) => soal.id),
      hasil: hitungHasil(paket, sekarang.jawaban),
    });
    hapusSesi(paket.id);
    onSelesai();
  }, [paket, onSelesai]);

  const mulai = sesi?.mulai;
  useEffect(() => {
    if (mulai === undefined) return;
    const tik = () => {
      const kini = sisaDetik(mulai, paket.durasiMenit, Date.now());
      setSisa(kini);
      if (kini === 0) selesaikan();
    };
    tik();
    const id = window.setInterval(tik, 1000);
    return () => window.clearInterval(id);
  }, [mulai, paket.durasiMenit, selesaikan]);

  const ubah = (perubahan: (lama: Sesi) => Sesi) => {
    setSesi((lama) => {
      if (!lama) return lama;
      const baru = perubahan(lama);
      simpanSesi(paket.id, baru);
      return baru;
    });
  };

  if (!sesi || sisa === null) {
    return <section className="section"><div className="wrap empty-state"><p>Menyiapkan ujian…</p></div></section>;
  }

  const daftar = susunSoal(paket, sesi.urutan);
  const total = daftar.length;
  const aktif = Math.min(sesi.aktif, total - 1);
  const soal = daftar[aktif];
  if (!soal) return null;
  const pilihan = sesi.jawaban[soal.id];
  const ragu = sesi.ragu.includes(soal.id);
  const terjawab = daftar.filter((item) => sesi.jawaban[item.id] !== undefined).length;
  const jumlahRagu = daftar.filter((item) => sesi.ragu.includes(item.id)).length;
  const pindah = (indeks: number) => {
    ubah((lama) => ({ ...lama, aktif: Math.max(0, Math.min(total - 1, indeks)) }));
    // Di HP daftar nomor berada di bawah soal: setelah memilih nomor, layar kembali ke soalnya.
    const kartu = soalRef.current;
    if (kartu && kartu.getBoundingClientRect().top < 0) kartu.scrollIntoView?.({ block: "start" });
  };

  return (
    <div className="exam">
      <div className="exam-bar">
        <div className="wrap exam-bar-inner">
          <div className="exam-title">
            <strong>{paket.nama}</strong>
            <span>{terjawab} dari {total} soal dijawab</span>
          </div>
          <div className={sisa <= 300 ? "exam-timer is-low" : "exam-timer"} role="timer" aria-label="Sisa waktu">
            <Clock size={17} aria-hidden="true" /> {formatWaktu(sisa)}
          </div>
          <button type="button" className="btn btn-primary exam-end" onClick={() => setKonfirmasi(true)}>Akhiri Ujian</button>
        </div>
      </div>

      <div className="wrap exam-grid">
        <article ref={soalRef} className="card exam-question" aria-labelledby="soal-judul">
          <div className="exam-question-head">
            <span className="tag">{soal.kategori} · {NAMA_KATEGORI[soal.kategori]}</span>
            <h1 id="soal-judul">Soal {aktif + 1} <small>dari {total}</small></h1>
          </div>
          {soal.pertanyaan && <p className="exam-text">{soal.pertanyaan}</p>}
          {daftarGambar(soal).map((jalur) => (
            <ZoomImage key={jalur} src={alamatAset(jalur)} alt={`Gambar soal ${aktif + 1}`} />
          ))}
          {soal.tanpaNilai && soal.catatan && <p className="status-banner status-warn">{soal.catatan}</p>}
          <fieldset className="option-list">
            <legend className="sr-only">Pilihan jawaban soal {aktif + 1}</legend>
            {soal.opsi.map((opsi) => (
              <label key={opsi.kode} className={pilihan === opsi.kode ? "option is-picked" : "option"}>
                <input
                  type="radio"
                  name={`soal-${soal.id}`}
                  value={opsi.kode}
                  checked={pilihan === opsi.kode}
                  onChange={() => ubah((lama) => ({ ...lama, jawaban: { ...lama.jawaban, [soal.id]: opsi.kode } }))}
                />
                <span className="option-code" aria-hidden="true">{opsi.kode}</span>
                <span className="option-text">
                  {opsi.teks}
                  {opsi.gambar && <img className="exam-image" src={alamatAset(opsi.gambar)} alt={`Gambar pilihan ${opsi.kode}`} />}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="exam-nav">
            <button type="button" className="btn btn-secondary" disabled={aktif === 0} onClick={() => pindah(aktif - 1)}>
              <ArrowLeft size={17} aria-hidden="true" /> Sebelumnya
            </button>
            <button
              type="button"
              className={ragu ? "btn btn-flag is-on" : "btn btn-flag"}
              aria-pressed={ragu}
              onClick={() =>
                ubah((lama) => ({
                  ...lama,
                  ragu: ragu ? lama.ragu.filter((id) => id !== soal.id) : [...lama.ragu, soal.id],
                }))
              }
            >
              <Flag size={16} aria-hidden="true" /> Tandai ragu-ragu
            </button>
            <button type="button" className="btn btn-secondary" disabled={aktif === total - 1} onClick={() => pindah(aktif + 1)}>
              Berikutnya <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </article>

        <aside className="card exam-panel" aria-label="Navigasi nomor soal">
          <div className="category-jump" role="group" aria-label="Pindah kategori">
            {KATEGORI.map((kode) => {
              const pertama = daftar.findIndex((item) => item.kategori === kode);
              if (pertama < 0) return null;
              const bagian = daftar.filter((item) => item.kategori === kode);
              const selesai = bagian.filter((item) => sesi.jawaban[item.id] !== undefined).length;
              return (
                <button
                  type="button"
                  key={kode}
                  className={soal.kategori === kode ? "category-btn is-current" : "category-btn"}
                  aria-pressed={soal.kategori === kode}
                  aria-label={`Kategori ${kode}, ${selesai} dari ${bagian.length} dijawab`}
                  onClick={() => pindah(pertama)}
                >
                  <strong>{kode}</strong>
                  <span>{selesai}/{bagian.length}</span>
                </button>
              );
            })}
          </div>
          {KATEGORI.map((kode) => {
            const bagian = daftar.map((item, indeks) => ({ item, indeks })).filter(({ item }) => item.kategori === kode);
            if (bagian.length === 0) return null;
            return (
              <div className="number-group" key={kode}>
                <h2>{kode}</h2>
                <div className="number-grid">
                  {bagian.map(({ item, indeks }) => {
                    const dijawab = sesi.jawaban[item.id] !== undefined;
                    const ditandai = sesi.ragu.includes(item.id);
                    const kelas = ["number", ditandai ? "is-flag" : dijawab ? "is-done" : "", indeks === aktif ? "is-current" : ""].join(" ").trim();
                    const ket = ditandai ? "ditandai ragu-ragu" : dijawab ? "sudah dijawab" : "belum dijawab";
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={kelas}
                        aria-label={`Soal ${indeks + 1}, ${ket}`}
                        aria-current={indeks === aktif ? "true" : undefined}
                        onClick={() => pindah(indeks)}
                      >
                        {indeks + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <ul className="legend">
            <li><span className="number is-done" aria-hidden="true" /> Sudah dijawab</li>
            <li><span className="number" aria-hidden="true" /> Belum dijawab</li>
            <li><span className="number is-flag" aria-hidden="true" /> Ragu-ragu</li>
          </ul>
        </aside>
      </div>

      {konfirmasi && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="konfirmasi-judul">
            <h2 id="konfirmasi-judul">Akhiri ujian sekarang?</h2>
            <p>Setelah diakhiri, jawaban tidak dapat diubah lagi dan hasil langsung ditampilkan.</p>
            <ul className="modal-stats">
              <li><strong>{terjawab}</strong> dijawab</li>
              <li><strong>{total - terjawab}</strong> belum dijawab</li>
              <li><strong>{jumlahRagu}</strong> ragu-ragu</li>
            </ul>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setKonfirmasi(false)}>Kembali ke Soal</button>
              <button type="button" className="btn btn-primary" onClick={selesaikan}>Ya, Akhiri Ujian</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
