import { Outlet, createHashHistory, createRootRoute, createRoute, createRouter, type RouterHistory } from "@tanstack/react-router";
import { LandingPage } from "./components/landing-page";
import { SiteLayout } from "./components/site-layout";
import { DukungPage, TentangPage } from "./components/pages/info-pages";
import { HasilPage, PetunjukPage, SimulasiPage, UjianPage } from "./components/pages/simulasi-pages";

// Router mandiri untuk keluaran GitHub Pages: tanpa server, alamat memakai tanda pagar.
const rootRoute = createRootRoute({
  component: () => (
    <SiteLayout>
      <Outlet />
    </SiteLayout>
  ),
  notFoundComponent: () => (
    <section className="section">
      <div className="wrap empty-state">
        <h1>Halaman tidak ditemukan</h1>
        <p>Alamat yang kamu buka tidak tersedia.</p>
        <a className="btn btn-secondary" href="#/">Ke Beranda</a>
      </div>
    </section>
  ),
});

const halaman = (path: string, component: () => React.ReactNode) =>
  createRoute({ getParentRoute: () => rootRoute, path, component });

const routeTree = rootRoute.addChildren([
  halaman("/", LandingPage),
  halaman("/simulasi", SimulasiPage),
  halaman("/simulasi/$paketId", PetunjukPage),
  halaman("/simulasi/$paketId/ujian", UjianPage),
  halaman("/simulasi/$paketId/hasil", HasilPage),
  halaman("/tentang", TentangPage),
  halaman("/dukung", DukungPage),
]);

export function buatStaticRouter(history: RouterHistory = createHashHistory()) {
  return createRouter({ routeTree, history, scrollRestoration: true });
}
