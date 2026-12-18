import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Menu, X } from "lucide-react";
import { DISCLAIMER } from "../data/site";

const navItems = [
  { label: "Beranda", to: "/" },
  { label: "Simulasi CAT", to: "/simulasi" },
  { label: "Tentang Kami", to: "/tentang" },
] as const;

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 20V11a6 6 0 0 1 12 0v9" />
        <path d="M3.5 20h17" />
        <path d="M12 20v-6" />
      </svg>
    </span>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const sedangUjian = pathname.endsWith("/ujian");

  useEffect(() => setReady(true), []);
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="wrap header-inner">
          <Link to="/" className="brand" aria-label="RUANG ASN, ke Beranda">
            <BrandMark />
            <span className="brand-name">RUANG ASN</span>
          </Link>
          {!sedangUjian && (
            <>
              <nav id="menu-utama" className={menuOpen ? "site-nav is-open" : "site-nav"} aria-label="Navigasi utama">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="nav-link"
                    activeProps={{ className: "nav-link is-active" }}
                    activeOptions={{ exact: item.to === "/" }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="header-actions">
                <Link to="/dukung" className="support-link">
                  <Heart size={15} aria-hidden="true" /> Dukung Kami
                </Link>
                <button
                  type="button"
                  className="menu-toggle"
                  aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
                  aria-expanded={menuOpen}
                  aria-controls="menu-utama"
                  disabled={!ready}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main>{children}</main>

      {!sedangUjian && (
        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-top">
              <div className="footer-brand">
                <span className="brand"><BrandMark /><span className="brand-name">RUANG ASN</span></span>
                <p>Teman Persiapan Menuju ASN.</p>
              </div>
              <nav className="footer-nav" aria-label="Navigasi kaki halaman">
                {navItems.map((item) => (
                  <Link key={item.to} to={item.to} className="footer-link">{item.label}</Link>
                ))}
                <Link to="/dukung" className="footer-link">Dukung Kami</Link>
              </nav>
            </div>
            <div className="footer-bottom">
              <p>{DISCLAIMER}</p>
              <span>© {new Date().getFullYear()} RUANG ASN</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export function PageHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <div className="page-head">
      <div className="wrap">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p className="section-lead">{lead}</p>}
      </div>
    </div>
  );
}
