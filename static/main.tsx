import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { buatStaticRouter } from "../src/static-router";
import "../src/styles.css";

const container = document.getElementById("root");
if (!container) throw new Error("Elemen root tidak ditemukan.");
// Router mandiri ini tidak didaftarkan sebagai tipe router utama proyek.
const router = buatStaticRouter() as never;
createRoot(container).render(<RouterProvider router={router} />);
