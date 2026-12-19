import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CircleCheck, CircleDashed, Clock, FileText, Layers, PencilLine } from "lucide-react";
import { PageHead } from "../site-layout";
import { ExamScreen } from "../exam-screen";
import { ResultView } from "../result-view";
import { cariPaket, daftarPaket, grupPaket } from "../../data/paket";
import { bacaRiwayat, bacaSesi, riwayatTerakhir, statusPaket, type Riwayat, type StatusPaket } from "../../lib/penyimpanan";
import { KATEGORI, type Paket } from "../../lib/ujian";

const CATATAN_BELUM_TERSEDIA =
  "Paket ini belum tersedia. Bank soalnya belum dimasukkan, sehingga ujian belum dapat dimulai.";

const CATATAN_LOKAL =
  "Jawaban dan riwayat hanya tersimpan di browser perangkat ini, dan dapat hilang ketika data browser dihapus.";

function usePaket(): Paket | undefined {
  const { paketId } = useParams({ strict: false });
  return cariPaket(paketId);
}

function PaketTidakAda() {
  return (
    <section className="section">
      <div className="wrap empty-state">
        <h1>Paket tidak ditemukan</h1>
        <p>Paket tryout yang kamu cari tidak tersedia.</p>
        <Link to="/simulasi" className="btn btn-secondary"><ArrowLeft size={17} aria-hidden="true" /> Kembali ke daftar paket</Link>
      </div>
    </section>
  );
}

function rincianTeks(paket: Paket): string {
  if (!paket.rincian) return "TWK, TIU, dan TKP";
  return KATEGORI.map((kode) => `${kode} ${paket.rincian?.[kode] ?? 0}`).join(" · ");
}

const tanggal = (waktu: number) =>
  new Date(waktu).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

const PENANDA_STATUS = {
  selesai: { teks: "Sudah dikerjakan", kelas: "tag tag-done", Ikon: CircleCheck },
  berjalan: { teks: "Sedang dikerjakan", kelas: "tag tag-progress", Ikon: PencilLine },
  belum: { teks: "Belum dikerjakan", kelas: "tag tag-idle", Ikon: CircleDashed },
} as const;

export function SimulasiPage() {
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  // Status dibaca dari penyimpanan browser setelah halaman tampil; sebelum itu penanda belum ditampilkan.
  const [status, setStatus] = useState<Record<string, StatusPaket> | null>(null);
  useEffect(() => {
    const semua = bacaRiwayat();
    setRiwayat(semua);
    setStatus(Object.fromEntries(daftarPaket.map((paket) => [paket.id, statusPaket(paket.id, semua)])));
  }, []);
  const bisaDikerjakan = daftarPaket.filter((paket) => paket.tersedia);
  const sudah = bisaDikerjakan.filter((paket) => riwayat.some((entri) => entri.paketId === paket.id)).length;

  return (
    <>
      <PageHead
        eyebrow="Simulasi CAT"
        title="Pilih paket simulasi SKD"
        lead="Setiap paket adalah satu sesi SKD terpadu: TWK, TIU, dan TKP dikerjakan bersama dengan satu hitung mundur."
      />
      <section className="section section-tight">
        <div className="wrap">
          {daftarPaket.some((paket) => !paket.tersedia) && (
            <p className="status-banner status-warn">
              Paket berstatus "Belum tersedia" belum memiliki bank soal dan belum dapat dikerjakan. Kamu tetap bisa melihat petunjuk dan format ujiannya.
            </p>
          )}

          {status && (
            <div className="progress-summary" role="status">
              <div>
                <strong>{sudah} dari {bisaDikerjakan.length} paket sudah dikerjakan</strong>
                <span>{sudah === 0 ? "Belum ada paket yang kamu selesaikan di perangkat ini." : sudah === bisaDikerjakan.length ? "Semua paket sudah pernah kamu selesaikan." : `${bisaDikerjakan.length - sudah} paket lagi belum kamu selesaikan.`}</span>
              </div>
              <div className="progress-track" aria-hidden="true">
                <span style={{ width: `${bisaDikerjakan.length ? (sudah / bisaDikerjakan.length) * 100 : 0}%` }} />
              </div>
            </div>
          )}

          <div className="catalog">
            {grupPaket.map((grup) => (
              <section className="catalog-group" aria-labelledby={`${grup.id}-title`} key={grup.id}>
                <div className="catalog-head">
                  <div>
                    <h2 id={`${grup.id}-title`}>{grup.nama}</h2>
                    <p>{grup.deskripsi}</p>
                  </div>
                  <span>{grup.paket.length} paket</span>
                </div>
                <div className="paket-grid">
                  {grup.paket.map((paket, index) => {
                    const keadaan = paket.tersedia ? status?.[paket.id] : undefined;
                    const penanda = keadaan ? PENANDA_STATUS[keadaan] : undefined;
                    const terakhir = riwayat.find((entri) => entri.paketId === paket.id);
                    return (
                    <article className={keadaan && keadaan !== "belum" ? `card paket-card is-${keadaan}` : "card paket-card"} key={paket.id} data-status={keadaan}>
                      <div className="paket-top">
                        <span className="paket-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                        {!paket.tersedia ? (
                          <span className="tag tag-warn">Belum tersedia</span>
                        ) : penanda ? (
                          <span className={penanda.kelas}><penanda.Ikon size={14} aria-hidden="true" /> {penanda.teks}</span>
                        ) : (
                          <span className="tag">Tersedia</span>
                        )}
                      </div>
                      <h3 className="card-title">{paket.nama}</h3>
                      {paket.tersedia && terakhir && (
                        <p className="paket-last">
                          Skor terakhir <strong>{terakhir.hasil.total}</strong> / {terakhir.hasil.maksimal} · {tanggal(terakhir.selesai)}
                        </p>
                      )}
                      <div className="paket-facts">
                        <span><FileText size={16} aria-hidden="true" /> {paket.jumlahSoal} soal</span>
                        <span><Clock size={16} aria-hidden="true" /> {paket.durasiMenit} menit</span>
                      </div>
                      <ul className="composition-list" aria-label={`Komposisi ${paket.nama}`}>
                        {KATEGORI.map((kode) => (
                          <li key={kode}>
                            <span>{kode}</span>
                            <strong>{paket.rincian?.[kode] ?? 0} soal</strong>
                          </li>
                        ))}
                      </ul>
                      <Link to="/simulasi/$paketId" params={{ paketId: paket.id }} className="btn btn-secondary paket-btn">
                        {keadaan === "berjalan" ? "Lanjutkan" : keadaan === "selesai" ? "Kerjakan Lagi" : "Lihat Petunjuk"} <ArrowRight size={17} aria-hidden="true" />
                      </Link>
                    </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {riwayat.length > 0 && (
            <div className="history">
              <h2 className="sub-title">Riwayat latihan</h2>
              <ul className="history-list">
                {riwayat.map((entri) => (
                  <li key={entri.id}>
                    <div>
                      <strong>{cariPaket(entri.paketId)?.nama ?? entri.namaPaket}</strong>
                      <span>{tanggal(entri.selesai)}</span>
                    </div>
                    <span className="history-score">{entri.hasil.total} <small>/ {entri.hasil.maksimal}</small></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="local-note">{CATATAN_LOKAL}</p>
        </div>
      </section>
    </>
  );
}

export function PetunjukPage() {
  const paket = usePaket();
  const [adaSesi, setAdaSesi] = useState(false);
  const [adaHasil, setAdaHasil] = useState(false);
  const paketId = paket?.id;
  useEffect(() => {
    if (!paketId) return;
    setAdaSesi(bacaSesi(paketId) !== null);
    setAdaHasil(riwayatTerakhir(paketId) !== undefined);
  }, [paketId]);

  if (!paket) return <PaketTidakAda />;

  return (
    <>
      <PageHead eyebrow="Petunjuk Ujian" title={paket.nama} lead={paket.deskripsi} />
      <section className="section section-tight">
        <div className="wrap prose-grid">
          <div className="card">
            <h2 className="card-title">Sebelum mulai</h2>
            <ol className="rule-list">
              <li>Ujian terdiri dari {paket.jumlahSoal} soal ({rincianTeks(paket)}) dalam satu sesi selama {paket.durasiMenit} menit.</li>
              <li>Hitung mundur berjalan sejak ujian dimulai dan tidak berhenti atau diulang saat kamu berpindah bagian.</li>
              <li>Kamu bebas berpindah ke nomor mana pun, dari bagian mana pun, lewat daftar nomor soal.</li>
              <li>Gunakan "Tandai ragu-ragu" untuk soal yang ingin ditinjau kembali.</li>
              <li>TWK dan TIU dinilai benar atau salah. TKP dinilai menurut bobot tiap pilihan jawaban.</li>
              <li>Ujian berakhir saat kamu menekan "Akhiri Ujian", atau otomatis ketika waktu habis.</li>
              <li>{CATATAN_LOKAL}</li>
            </ol>
          </div>
          <aside className="card card-accent">
            <ul className="meta-list meta-list-lg">
              <li><FileText size={18} aria-hidden="true" /> {paket.jumlahSoal} soal</li>
              <li><Clock size={18} aria-hidden="true" /> {paket.durasiMenit} menit</li>
              <li><Layers size={18} aria-hidden="true" /> {rincianTeks(paket)}</li>
            </ul>
            {paket.tersedia ? (
              <Link to="/simulasi/$paketId/ujian" params={{ paketId: paket.id }} className="btn btn-primary paket-btn">
                {adaSesi ? "Lanjutkan Ujian" : "Mulai Ujian"} <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <>
                <p className="status-banner status-warn">{CATATAN_BELUM_TERSEDIA}</p>
                <button type="button" className="btn btn-primary paket-btn" disabled>Mulai Ujian</button>
              </>
            )}
            {paket.tersedia && adaHasil && (
              <Link to="/simulasi/$paketId/hasil" params={{ paketId: paket.id }} className="btn btn-secondary paket-btn">
                Lihat Hasil Terakhir
              </Link>
            )}
            <Link to="/simulasi" className="text-link"><ArrowLeft size={15} aria-hidden="true" /> Paket lain</Link>
          </aside>
        </div>
      </section>
    </>
  );
}

export function UjianPage() {
  const paket = usePaket();
  const navigate = useNavigate();
  if (!paket) return <PaketTidakAda />;
  if (!paket.tersedia) {
    return (
      <section className="section">
        <div className="wrap empty-state">
          <h1>Paket belum tersedia</h1>
          <p>Bank soal {paket.nama} belum dimasukkan, sehingga ujian belum dapat dimulai.</p>
          <Link to="/simulasi" className="btn btn-secondary"><ArrowLeft size={17} aria-hidden="true" /> Kembali ke daftar paket</Link>
        </div>
      </section>
    );
  }
  return (
    <ExamScreen
      paket={paket}
      onSelesai={() => void navigate({ to: "/simulasi/$paketId/hasil", params: { paketId: paket.id } })}
    />
  );
}

export function HasilPage() {
  const paket = usePaket();
  const [entri, setEntri] = useState<Riwayat | null | undefined>(undefined);
  const paketId = paket?.id;
  useEffect(() => {
    if (paketId) setEntri(riwayatTerakhir(paketId) ?? null);
  }, [paketId]);

  if (!paket) return <PaketTidakAda />;
  if (entri === undefined) return <section className="section"><div className="wrap empty-state"><p>Memuat hasil…</p></div></section>;
  if (entri === null || !paket.tersedia) {
    return (
      <section className="section">
        <div className="wrap empty-state">
          <h1>Belum ada hasil</h1>
          <p>Kamu belum menyelesaikan {paket.nama} di perangkat ini.</p>
          <Link to="/simulasi/$paketId" params={{ paketId: paket.id }} className="btn btn-secondary">Ke Petunjuk Ujian</Link>
        </div>
      </section>
    );
  }
  return (
    <>
      <PageHead eyebrow="Hasil Ujian" title={paket.nama} lead={`Diselesaikan pada ${tanggal(entri.selesai)}.`} />
      <section className="section section-tight">
        <div className="wrap">
          <ResultView paket={paket} entri={entri} />
          <div className="result-actions">
            <Link to="/simulasi/$paketId" params={{ paketId: paket.id }} className="btn btn-primary">Ulangi Paket Ini</Link>
            <Link to="/simulasi" className="btn btn-secondary">Paket Lain</Link>
          </div>
          <p className="local-note">{CATATAN_LOKAL}</p>
        </div>
      </section>
    </>
  );
}
