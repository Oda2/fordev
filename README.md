# ForDev

[![CI](https://github.com/Oda2/fordev/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Oda2/fordev/actions/workflows/ci.yml)
[![Coverage Status](https://coveralls.io/repos/github/Oda2/fordev/badge.svg?branch=main)](https://coveralls.io/github/Oda2/fordev?branch=main)
[![Netlify](https://img.shields.io/badge/Netlify-fordev.netlify.app-00C7B7?logo=netlify&logoColor=white)](https://fordev.netlify.app/)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-oda2.github.io%2Ffordev-222?logo=githubpages&logoColor=white)](https://oda2.github.io/fordev/)

**Live:** [Netlify](https://fordev.netlify.app/) · [GitHub Pages](https://oda2.github.io/fordev/) · **Source:** [GitHub](https://github.com/Oda2/fordev)

A curated collection of developer tools and resources, organized by category
and subcategory with fast search. The catalog is generated from the CSV files in
`docs/`.

## ✨ Features

- **Category catalog** — 458 tools across 10 categories and their subcategories
  (Gerador de Documentos, IA, Hospedagem, Banco de Dados e APIs, Produtividade,
  Fontes, Jogos, Linguagens, Awesome and Websec), with per-category counts.
- **Internationalization** — interface available in Portuguese (pt-BR), English
  and Spanish, with a language switcher in the header and persisted preference.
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
  mobile and expandable catalog sections, plus a footer link to the project on
  GitHub.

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
npm run lint          # lint with oxlint
npm run test          # unit tests with Vitest
npm run test:coverage # unit tests with V8 coverage (coverage/lcov.info)
```

## 🚀 Deploy

- **Netlify:** [https://fordev.netlify.app/](https://fordev.netlify.app/)
  (configured by `netlify.toml`, build command `npm run build`, publish `dist/`).
- **GitHub Pages:** [https://oda2.github.io/fordev/](https://oda2.github.io/fordev/)
  (deployed by the workflow described below).
- **Source code:** [https://github.com/Oda2/fordev](https://github.com/Oda2/fordev)

## ⚙️ CI/CD, coverage and GitHub Pages

The workflow at [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on
`push`/`pull_request` to `main` and can also be triggered manually
(`workflow_dispatch`):

1. **CI** — installs dependencies with `npm ci`, then runs `lint`, `check`,
   `test:coverage` and `build`.
2. **Coverage** — uploads `coverage/lcov.info` to
   [Coveralls](https://coveralls.io/github/Oda2/fordev) using
   `coverallsapp/github-action`.
3. **Deploy** — after CI passes on `main` (or on a manual run), builds with
   `BASE_PATH` provided by `actions/configure-pages`, uploads the artifact and
   publishes it to GitHub Pages.

To enable deployment, go to **Settings → Pages** in the repository and select
**Source: GitHub Actions**. The workflow handles the rest and publishes to
`https://oda2.github.io/fordev/` (the base path is adjusted automatically to
the repository name). For Coveralls, sign in with GitHub and enable the
`Oda2/fordev` repository at [coveralls.io](https://coveralls.io/).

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
    i18n.svelte.ts          reactive locale state and translation helpers
    icons.ts                inline SVG icon paths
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
src/translations/           pt-BR, en and es translation dictionaries
index.html                  app entry point and initial theme
```
