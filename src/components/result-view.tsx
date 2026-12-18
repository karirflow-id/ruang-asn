import type { Riwayat } from "../lib/penyimpanan";
import { alamatAset } from "../lib/aset";
import { ZoomImage } from "./zoom-image";
import { KATEGORI, NAMA_KATEGORI, daftarGambar, evaluasi, formatWaktu, persen, susunSoal, type Paket } from "../lib/ujian";

export function ResultView({ paket, entri }: { paket: Paket; entri: Riwayat }) {
  const { hasil, jawaban } = entri;
  const daftar = susunSoal(paket, entri.urutan);
  const soalPerId = new Map(paket.soal.map((soal) => [soal.id, soal]));
  const urutan = new Map(daftar.map((soal, indeks) => [soal.id, indeks + 1]));
  // Yang ditinjau: TWK/TIU yang salah atau kosong, dan TKP yang belum mendapat bobot tertinggi.
  const ditinjau = hasil.rincian
    .filter((item) => item.status === "salah" || item.status === "kosong" || (item.status === "berbobot" && item.skor < item.maksimal))
    .sort((a, b) => (urutan.get(a.id) ?? 0) - (urutan.get(b.id) ?? 0));

  return (
    <div className="result">
      <div className="result-top">
        <div className="card result-total">
          <span className="tag">Total skor</span>
          <p className="result-number">{hasil.total} <small>/ {hasil.maksimal}</small></p>
          <p className="card-text">Waktu pengerjaan {formatWaktu(entri.lamaDetik)}</p>
        </div>
        <dl className="card result-counts">
          <div><dt>Benar</dt><dd>{hasil.benar}</dd></div>
          <div><dt>Salah</dt><dd>{hasil.salah}</dd></div>
          <div><dt>Kosong</dt><dd>{hasil.kosong}</dd></div>
          <p>Benar dan salah dihitung untuk TWK dan TIU. TKP dinilai menurut bobot jawaban.</p>
          {hasil.belumDinilai > 0 && <p>{hasil.belumDinilai} soal tidak dihitung dalam skor karena data sumbernya bermasalah.</p>}
        </dl>
      </div>

      <div className="result-cats">
        {KATEGORI.map((kode) => {
          const bagian = hasil.kategori[kode];
          if (bagian.jumlahSoal === 0) return null;
          return (
            <div className="card" key={kode}>
              <span className="tag">{kode}</span>
              <h2 className="card-title">{NAMA_KATEGORI[kode]}</h2>
              <p className="result-cat-score">{bagian.skor} <small>/ {bagian.maksimal}</small></p>
              <div className="meter" role="img" aria-label={`${persen(bagian.skor, bagian.maksimal)} persen dari skor maksimal`}>
                <span style={{ width: `${persen(bagian.skor, bagian.maksimal)}%` }} />
              </div>
              <p className="card-text">
                {bagian.maksimal === 0 ? "Belum dapat dinilai: kunci atau bobot belum tersedia." : evaluasi(bagian.skor, bagian.maksimal)}
              </p>
            </div>
          );
        })}
      </div>
      <p className="local-note">Evaluasi di atas adalah catatan capaian umum, bukan ambang batas kelulusan resmi. Ketentuan nilai ambang mengikuti aturan seleksi tahun berjalan.</p>

      <h2 className="sub-title">Soal yang perlu ditinjau dan pembahasannya</h2>
      {hasil.maksimal === 0 ? (
        <p className="status-banner">Pembahasan belum tersedia karena bank soal belum dimasukkan.</p>
      ) : ditinjau.length === 0 ? (
        <p className="status-banner">Tidak ada soal yang perlu ditinjau. Semua jawaban yang dinilai mendapat skor penuh.</p>
      ) : (
        <ol className="review-list">
          {ditinjau.map((item) => {
            const soal = soalPerId.get(item.id);
            if (!soal) return null;
            const pilihan = jawaban[item.id];
            const teks = (kode: string | undefined) => {
              const opsi = soal.opsi.find((calon) => calon.kode === kode);
              return opsi ? `${opsi.kode}. ${opsi.teks}` : "Tidak dijawab";
            };
            const terbaik = soal.opsi.find((opsi) => (opsi.skor ?? 0) === item.maksimal);
            return (
              <li className="card review" key={item.id}>
                <div className="review-head">
                  <span className="tag">{soal.kategori}</span>
                  <h3>Soal {urutan.get(item.id)}</h3>
                </div>
                {soal.pertanyaan && <p className="exam-text">{soal.pertanyaan}</p>}
                {daftarGambar(soal).map((jalur) => (
                  <ZoomImage key={jalur} src={alamatAset(jalur)} alt={`Gambar soal ${urutan.get(item.id)}`} />
                ))}
                <dl className="review-answers">
                  <div className={item.status === "salah" ? "is-wrong" : ""}>
                    <dt>Jawabanmu</dt>
                    <dd>{teks(pilihan)}</dd>
                  </div>
                  {soal.kategori === "TKP" ? (
                    <>
                      <div>
                        <dt>Skor jawabanmu</dt>
                        <dd>{item.skor} dari maksimal {item.maksimal}</dd>
                      </div>
                      {terbaik && (
                        <div className="is-right">
                          <dt>Pilihan dengan skor tertinggi</dt>
                          <dd>{teks(terbaik.kode)}</dd>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="is-right">
                      <dt>Jawaban benar</dt>
                      <dd>{soal.kunci ? teks(soal.kunci) : "Kunci jawaban belum tersedia"}</dd>
                    </div>
                  )}
                </dl>
                {soal.kategori === "TKP" && !soal.tanpaNilai ? (
                  <div className="review-explain">
                    <h4>Skor tiap pilihan</h4>
                    <ul className="score-list">
                      {soal.opsi.map((opsi) => (
                        <li key={opsi.kode} className={opsi.kode === terbaik?.kode ? "is-best" : opsi.kode === pilihan ? "is-mine" : ""}>
                          <span className="score-value">{opsi.skor ?? "–"}</span>
                          <span>
                            {opsi.kode}. {opsi.teks}
                            {opsi.kode === terbaik?.kode && <em> Skor tertinggi</em>}
                            {opsi.kode === pilihan && <em> Jawabanmu</em>}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="review-note">Sumber hanya menyediakan bobot skor tiap pilihan untuk soal TKP, tanpa uraian pembahasan.</p>
                  </div>
                ) : (
                  <div className="review-explain">
                    <h4>Pembahasan</h4>
                    {soal.pembahasanTidakUtuh && !soal.pembahasanGambar && (
                      <p className="review-note">Susunan rumus, tabel, atau gambar pada pembahasan ini tidak terbaca utuh dari sumber, sehingga pecahan dan pangkat bisa tampil tidak pada tempatnya.</p>
                    )}
                    {!soal.pembahasanGambar && <p>{soal.pembahasan ?? "Pembahasan untuk soal ini tidak tersedia pada sumber."}</p>}
                    {(soal.pembahasanGambar ?? []).map((jalur) => (
                      <ZoomImage key={jalur} src={alamatAset(jalur)} alt={`Gambar pembahasan soal ${urutan.get(item.id)}`} />
                    ))}
                    {soal.catatan && <p>{soal.catatan}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
