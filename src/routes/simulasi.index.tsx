import { createFileRoute } from "@tanstack/react-router";
import { SimulasiPage } from "../components/pages/simulasi-pages";

export const Route = createFileRoute("/simulasi/")({
  head: () => ({
    meta: [
      { title: "Simulasi CAT — RUANG ASN" },
      { name: "description", content: "Pilih paket tryout SKD CPNS terpadu: TWK, TIU, dan TKP dalam satu sesi dengan hitung mundur." },
      { property: "og:title", content: "Simulasi CAT — RUANG ASN" },
      { property: "og:description", content: "Pilih paket tryout SKD CPNS terpadu: TWK, TIU, dan TKP dalam satu sesi dengan hitung mundur." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SimulasiPage,
});
