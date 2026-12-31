# ForDev

A curated collection of developer tools and resources, organized by category
and subcategory with fast search. The catalog is generated from the CSV files in
`docs/`.

## ✨ Features

- **Category catalog** — 458 tools across 9 categories and their subcategories
  (Gerador de Documentos, IA, Hospedagem, Banco de Dados e APIs, Produtividade,
  Fontes, Jogos, Awesome and Websec), with per-category counts.
- **Spotlight-style search** — `Ctrl/Cmd + K` (or `/`) opens a macOS Spotlight-like
  command palette with live search by name, description or category, ignoring
  accents and casing, with matched terms highlighted and keyboard navigation.
- **Internal tools** — utilities that run entirely in the browser, organized as a
  nested menu with tools and sub-tools: Base64 (Codificar / Decodificar, UTF-8
  safe), JSON (single tool to validate, format, minify and explore the same JSON
  in a collapsible colored tree, with error line/column) and QR Code (Ler QR Code from
  dragged, pasted or selected images; Gerar QR Code for text, URL, WhatsApp,
  Telegram, Wi-Fi, Pix, e-mail and phone, with brand templates, center logo, side
  frame image upload and PNG download) and PDF (remove or add password, with
  AES-256 encryption and optional permissions via qpdf WASM, loaded on demand).
  Internal tools can also be opened in a fullscreen modal for focused use.
- **Need-based guide** — a page with common goals ("Testar e mockar APIs",
  "Publicar meu site ou aplicação", "Programar com ajuda de IA", etc.) that
  recommends curated tools for each situation.
- **Modern UI with Tailwind CSS 4** — dark/light theme persisted in the browser,
  responsive layout, category-colored cards and smooth transitions.
- **Friendly navigation** — sticky category sidebar on desktop, chip filters on
  mobile and expandable catalog sections.

## 🧱 Stack

- [Svelte 5](https://svelte.dev/) + TypeScript
- [Vite 8](https://vite.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/) (`@tailwindcss/vite`)
- [qpdf-wasm](https://www.npmjs.com/package/@mssio/qpdf-wasm) for the on-demand PDF tools

## 🚀 Getting started

```bash
npm install
npm run dev       # development server
npm run build     # production build (dist/)
npm run preview   # preview the production build
npm run check     # Svelte/TypeScript type checking
npm run lint      # lint with oxlint
npm run test      # unit tests with Vitest
```

## ⚙️ CI/CD and GitHub Pages

The workflow at [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on
`push`/`pull_request` to `main` and can also be triggered manually
(`workflow_dispatch`):

1. **CI** — installs dependencies with `npm ci`, then runs `lint`, `check`,
   `test` and `build`.
2. **Deploy** — after CI passes on `main` (or on a manual run), builds with
   `BASE_PATH` provided by `actions/configure-pages`, uploads the artifact and
   publishes it to GitHub Pages.

To enable deployment, go to **Settings → Pages** in the repository and select
**Source: GitHub Actions**. The workflow handles the rest and publishes to
`https://<user>.github.io/fordev/` (the base path is adjusted automatically to
the repository name).

## 🗂️ Data

The catalog source lives in `docs/`:

- `docs/category.csv` (or `docs/categories.csv`) lists the category and
  subcategory order (`Categoria,Subcategoria`).
- Each category has its own CSV file with the tools, using the columns
  `Categoria,Subcategoria,Nome,URL,Descricao` (an optional `Tipo` column is also
  supported).

The script `scripts/generate-tools.mjs` reads all of them and generates
`src/lib/data/tools.ts`:

```bash
npm run data:generate
```

The generator also runs automatically before `dev`, `build`, `check` and `test`,
so updating the CSV files is enough to refresh the static catalog. It tolerates
unescaped commas in `Descricao` and appends new categories or subcategories not
listed in `category.csv`, printing warnings when `category.csv` and the tool
files are out of sync.

Visual metadata for categories (icon, color and description) lives in
`src/lib/categories.ts`, and the need-based guide lives in `src/lib/needs.ts`.

## 📁 Project structure

```
scripts/generate-tools.mjs  generates the typed catalog from docs/*.csv
docs/                       source list of tools
src/
  App.svelte                main page (explore + need-based guide)
  app.css                   Tailwind + theme tokens and visual utilities
  lib/
    data/tools.ts           generated catalog
    categories.ts           categories, icons, colors and counts
    needs.ts                goals for the need-based guide
    search.ts               normalization, relevance scoring and highlighting
    tools.ts                internal tools metadata
    base64.ts               UTF-8 safe Base64 encode/decode helpers
    json.ts                 JSON parsing, formatting, error location and tree helpers
    qr.ts                   QR payload builders (Wi-Fi, Pix BR Code, email, phone, WhatsApp, Telegram)
    pdf.ts                  PDF helpers (validation, output names, error messages)
    pdfEngine.ts            lazy loader for the qpdf WASM engine and worker
    CommandPalette.svelte   Ctrl/Cmd + K Spotlight-style search modal
    Base64Tool.svelte       Base64 encode/decode tool UI
    JsonTool.svelte         JSON formatter/validator and tree viewer UI
    InternalToolView.svelte renders the active internal tool in inline or modal mode
    QrReader.svelte         QR Code image reader UI (uses jsQR)
    QrGenerator.svelte      QR Code generator UI (uses qrcode)
    PdfTool.svelte          PDF password removal/addition tool UI (lazy loaded)
    Icon.svelte             inline SVG icons
    Highlight.svelte        highlights search terms
    ToolCard.svelte         tool card
    *.test.ts               Vitest unit tests
index.html                  app entry point and initial theme
```
