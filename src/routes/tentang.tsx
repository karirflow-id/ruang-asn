import { createFileRoute } from "@tanstack/react-router";
import { TentangPage } from "../components/pages/info-pages";

export const Route = createFileRoute("/tentang")({
  head: () => ({
    meta: [
      { title: "Tentang Kami — RUANG ASN" },
      { name: "description", content: "RUANG ASN adalah platform belajar dan latihan mandiri untuk persiapan seleksi ASN." },
      { property: "og:title", content: "Tentang Kami — RUANG ASN" },
      { property: "og:description", content: "RUANG ASN adalah platform belajar dan latihan mandiri untuk persiapan seleksi ASN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TentangPage,
});
