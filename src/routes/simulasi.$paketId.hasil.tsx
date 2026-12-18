import { createFileRoute } from "@tanstack/react-router";
import { HasilPage } from "../components/pages/simulasi-pages";

export const Route = createFileRoute("/simulasi/$paketId/hasil")({
  head: () => ({
    meta: [
      { title: "Hasil Ujian — RUANG ASN" },
      { name: "description", content: "Skor, evaluasi, dan pembahasan tryout SKD CPNS di RUANG ASN." },
      { property: "og:title", content: "Hasil Ujian — RUANG ASN" },
      { property: "og:description", content: "Skor, evaluasi, dan pembahasan tryout SKD CPNS di RUANG ASN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HasilPage,
});
