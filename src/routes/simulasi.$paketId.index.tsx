import { createFileRoute } from "@tanstack/react-router";
import { PetunjukPage } from "../components/pages/simulasi-pages";

export const Route = createFileRoute("/simulasi/$paketId/")({
  head: () => ({
    meta: [
      { title: "Petunjuk Ujian — RUANG ASN" },
      { name: "description", content: "Petunjuk pengerjaan tryout SKD CPNS di RUANG ASN sebelum ujian dimulai." },
      { property: "og:title", content: "Petunjuk Ujian — RUANG ASN" },
      { property: "og:description", content: "Petunjuk pengerjaan tryout SKD CPNS di RUANG ASN sebelum ujian dimulai." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PetunjukPage,
});
