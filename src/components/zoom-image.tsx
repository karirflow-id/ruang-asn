import { useEffect, useState } from "react";

const LANGKAH = [1, 1.5, 2, 3];

/** Gambar soal yang dapat diketuk untuk diperbesar; di layar besar dan HP gambar digeser di dalam jendelanya. */
export function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [buka, setBuka] = useState(false);
  const [tingkat, setTingkat] = useState(1);
  const skala = LANGKAH[tingkat] ?? 1;

  useEffect(() => {
    if (!buka) return;
    const tutup = (event: KeyboardEvent) => {
      if (event.key === "Escape") setBuka(false);
    };
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, [buka]);

  return (
    <>
      <button type="button" className="zoom-trigger" onClick={() => { setTingkat(1); setBuka(true); }} aria-label={`Perbesar ${alt}`}>
        <img className="exam-image" src={src} alt={alt} />
        <span className="zoom-hint" aria-hidden="true">Ketuk gambar untuk memperbesar</span>
      </button>
      {buka && (
        <div className="zoom-backdrop" role="dialog" aria-modal="true" aria-label={alt} onClick={() => setBuka(false)}>
          <div className="zoom-box" onClick={(event) => event.stopPropagation()}>
            <div className="zoom-bar">
              <button type="button" className="btn btn-secondary" onClick={() => setTingkat((nilai) => Math.max(0, nilai - 1))} disabled={tingkat === 0} aria-label="Perkecil gambar">−</button>
              <span aria-live="polite">{Math.round(skala * 100)}%</span>
              <button type="button" className="btn btn-secondary" onClick={() => setTingkat((nilai) => Math.min(LANGKAH.length - 1, nilai + 1))} disabled={tingkat === LANGKAH.length - 1} aria-label="Perbesar gambar">+</button>
              <button type="button" className="btn btn-primary" onClick={() => setBuka(false)} autoFocus>Tutup</button>
            </div>
            <div className="zoom-scroll">
              <img src={src} alt={alt} style={{ width: `${skala * 100}%` }} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
