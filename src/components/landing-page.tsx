import { Link } from "@tanstack/react-router";
import { ArrowRight, Info } from "lucide-react";
import { SupportButton } from "./support-button";
import { daftarPaket } from "../data/paket";
import { CATATAN_DONASI, PESAN_DUKUNGAN } from "../data/site";

const komponenSkd = [
  { code: "TWK", name: "Tes Wawasan Kebangsaan" },
  { code: "TIU", name: "Tes Intelegensia Umum" },
  { code: "TKP", name: "Tes Karakteristik Pribadi" },
];

// Angka dihitung dari paket yang bank soalnya benar-benar tersedia di situs.
const stats = [
  { value: String(daftarPaket.filter((paket) => paket.tersedia).length), label: "paket try out" },
  { value: "3", label: "komponen SKD" },
  { value: "100%", label: "gratis" },
];

const advantages = [
  {
    title: "Satu sesi yang utuh",
    text: "TWK, TIU, dan TKP dikerjakan bersama dalam satu hitung mundur. Kamu bebas berpindah nomor dan menandai soal yang masih ragu.",
  },
  {
    title: "Hasil yang mudah dibaca",
    text: "Setelah ujian berakhir, lihat skor tiap komponen, jawaban yang perlu ditinjau, dan pembahasan ketika bank soal telah tersedia.",
  },
  {
    title: "Tanpa akun, tanpa biaya",
    text: "Langsung berlatih dari ponsel atau komputer. Jawaban dan riwayat hanya tersimpan di perangkatmu, bukan dikirim ke layanan lain.",
  },
];

export function LandingPage() {
  return (
    <>
      <section className="hero" aria-labelledby="page-title">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Teman Persiapan Menuju ASN</p>
            <h1 id="page-title">
              Persiapkan Dirimu. <em>Taklukkan Ujian CPNS.</em>
            </h1>
            <p className="hero-description">
              Simulasi CAT SKD CPNS gratis dengan TWK, TIU, dan TKP dalam satu sesi terpadu. Berlatih dengan hitung mundur, hasil per komponen, dan pembahasan.
            </p>
            <div className="hero-actions">
              <Link to="/simulasi" className="btn btn-cta">
                Mulai Simulasi <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/tentang" className="btn btn-secondary">
                <Info size={17} aria-hidden="true" /> Tentang Kami
              </Link>
            </div>
          </div>
          <div className="hero-outline" aria-label="Komponen simulasi SKD">
            <p className="hero-outline-kicker">Simulasi CAT · SKD CPNS</p>
            <p className="hero-outline-title">Satu sesi.<br />Tiga komponen.</p>
            <ol className="hero-outline-list">
              {komponenSkd.map((item, index) => (
                <li className="hero-outline-item" key={item.code}>
                  <span aria-hidden="true">0{index + 1}</span>
                  <div>
                    <strong>{item.code}</strong>
                    <p>{item.name}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="stats" aria-label="Ringkasan RUANG ASN">
        <div className="wrap">
          <div className="stat-card">
            {stats.map((stat) => (
              <p className="stat" key={stat.label}>
                <span className="stat-value">{stat.value}</span>
                <span className="stat-label">{stat.label}</span>
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="keunggulan-title">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Keunggulan RUANG ASN</p>
            <h2 id="keunggulan-title">Lebih tenang untuk belajar. Lebih fokus saat berlatih.</h2>
            <p className="section-lead">
              Semua yang dibutuhkan untuk mengenal alur SKD, tanpa pendaftaran dan tanpa tampilan yang mengalihkan perhatian.
            </p>
          </div>
          <div className="advantage-grid">
            {advantages.map((advantage, index) => (
              <article className="advantage-card" key={advantage.title}>
                <span className="advantage-number" aria-hidden="true">0{index + 1}</span>
                <h3>{advantage.title}</h3>
                <p>{advantage.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section support-section" aria-labelledby="dukung-title">
        <div className="wrap">
          <div className="support-panel">
            <div>
              <p className="eyebrow">Dukung Kami</p>
              <h2 id="dukung-title">Bantu RUANG ASN Terus Berjalan.</h2>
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
