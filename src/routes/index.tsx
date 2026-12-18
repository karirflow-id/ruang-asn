import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "../components/landing-page";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "RUANG ASN — Teman Persiapan Menuju ASN" },
    { name: "description", content: "Simulasi CAT SKD CPNS gratis: TWK, TIU, dan TKP dalam satu sesi. Teman persiapanmu menuju ASN." },
    { property: "og:title", content: "RUANG ASN" },
    { property: "og:description", content: "Simulasi CAT SKD CPNS gratis: TWK, TIU, dan TKP dalam satu sesi. Teman persiapanmu menuju ASN." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: LandingPage,
});
