import { createFileRoute } from "@tanstack/react-router";
import { UjianPage } from "../components/pages/simulasi-pages";

export const Route = createFileRoute("/simulasi/$paketId/ujian")({
  head: () => ({
    meta: [
      { title: "Ujian — RUANG ASN" },
      { name: "description", content: "Sesi tryout SKD CPNS terpadu di RUANG ASN." },
      { property: "og:title", content: "Ujian — RUANG ASN" },
      { property: "og:description", content: "Sesi tryout SKD CPNS terpadu di RUANG ASN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UjianPage,
});
