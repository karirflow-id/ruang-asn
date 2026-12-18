import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHead } from "../site-layout";
import { SupportButton } from "../support-button";
import { CATATAN_DONASI, DISCLAIMER, PESAN_DUKUNGAN } from "../../data/site";

export function TentangPage() {
  return (
    <>
      <PageHead
        eyebrow="Tentang Kami"
        title="Tempat berlatih mandiri menuju ASN"
        lead="RUANG ASN merupakan platform belajar dan latihan mandiri untuk persiapan seleksi ASN."
      />
      <section className="section section-tight">
        <div className="wrap prose-grid">
          <div className="prose">
            <h2>Apa yang kami sediakan</h2>
            <p>
              Simulasi SKD dengan sistem CAT: TWK, TIU, dan TKP dikerjakan dalam satu sesi, dengan hitung mundur, navigasi soal, hasil per bagian, dan pembahasan.
            </p>
            <h2>Gratis dan tanpa akun</h2>
            <p>
              Semua fitur dapat dipakai tanpa biaya dan tanpa mendaftar. Jawaban, hasil, dan riwayat latihan hanya tersimpan di browser perangkatmu, dan dapat hilang ketika data browser dihapus.
            </p>
            <Link to="/simulasi" className="btn btn-primary">
              Lihat Paket Tryout <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <aside className="card card-accent">
            <span className="tag">Disclaimer</span>
            <p className="card-quote">{DISCLAIMER}</p>
          </aside>
        </div>
      </section>
    </>
  );
}

export function DukungPage() {
  return (
    <>
      <PageHead eyebrow="Dukung Kami" title="Bantu RUANG ASN Terus Berjalan." />
      <section className="section section-tight">
        <div className="wrap">
          <div className="support-panel">
            <div>
              <p>{PESAN_DUKUNGAN}</p>
              <p className="support-small">{CATATAN_DONASI}</p>
            </div>
            <div className="support-action">
              <SupportButton />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
