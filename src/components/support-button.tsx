import { Heart } from "lucide-react";
import { SOCIABUZZ } from "../data/site";

// Halaman dukungan dibuka langsung, tanpa iframe yang dapat ditolak SociaBuzz.
export function SupportButton() {
  return (
    <a
      className="btn btn-primary"
      href={SOCIABUZZ.halaman}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Heart size={17} aria-hidden="true" /> Dukung RUANG ASN
    </a>
  );
}
