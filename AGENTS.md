<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Static deployment
- Keep every page as a router-agnostic component in src/components/pages, wrapped by src/components/site-layout.tsx; src/routes files and src/static-router.tsx (hash history, used by static/main.tsx) only mount them, so the preview and the server-free GitHub Pages output share one implementation. A new page needs both a route file and a static-router entry.
- Build GitHub Pages with vite.static.config.ts and relative asset URLs; the exported site must not depend on server functions or app services.
- Self-host fonts through @fontsource packages imported in src/components/site-layout.tsx (a CSS @import of them 404s in the preview); the static output must not fetch fonts from a remote service.
- Question banks and content live as JSON under src/data and are typed through src/lib/ujian.ts; scoring and timing stay pure functions there, browser storage in src/lib/penyimpanan.ts, so they can be unit-tested without a browser.
- Generate src/data/paket/*.json and public/soal/*.png only with scripts/impor_bank_soal.py from the owner's bank-soal folder, never by hand; all question and explanation images are cut from the owner's source PDFs via scripts/potong_pembahasan.py, run before the import (vector source stays sharp; the ZIP's raster crops are not used). These two scripts are the only place where source quirks are handled, so keys, weights and explanations stay traceable to the source.
- SociaBuzz support uses a normal external link configured in src/data/site.ts, without a floating widget or third-party script, because the owner found the floating control distracting.
