import { createFileRoute } from "@tanstack/react-router";
import { DukungPage } from "../components/pages/info-pages";

export const Route = createFileRoute("/dukung")({
  head: () => ({
    meta: [
      { title: "Dukung Kami — RUANG ASN" },
      { name: "description", content: "Dukung pengembangan RUANG ASN lewat donasi sukarela. Semua fitur tetap gratis." },
      { property: "og:title", content: "Dukung Kami — RUANG ASN" },
      { property: "og:description", content: "Dukung pengembangan RUANG ASN lewat donasi sukarela. Semua fitur tetap gratis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DukungPage,
});
