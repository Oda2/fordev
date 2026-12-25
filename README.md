# ForDev

A curated collection of developer tools and resources, organized by category
with fast search. The catalog is generated from `example.csv`.

## ✨ Features

- **Category catalog** — 140 tools across 8 categories (Gerador de Documentos,
  IA para Código, Hospedagem, Banco de Dados e APIs, Produtividade, Fontes,
  Jogos and Awesome), with per-category counts.
- **Instant search** — search by name, description or category, ignoring accents
  and casing, with matched terms highlighted and relevance-based ordering.
  Shortcuts: `/`, `Ctrl/Cmd + K` and `Esc`.
- **Need-based guide** — a page with common goals ("Testar e mockar APIs",
  "Publicar meu site ou aplicação", "Programar com ajuda de IA", etc.) that
  recommends curated tools for each situation.
- **Modern UI with Tailwind CSS 4** — dark/light theme persisted in the browser,
  responsive layout, category-colored cards and smooth transitions.
- **Friendly navigation** — sticky category sidebar on desktop, chip filters on
  mobile, expandable sections and an empty state with search suggestions.

## 🧱 Stack

- [Svelte 5](https://svelte.dev/) + TypeScript
- [Vite 8](https://vite.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/) (`@tailwindcss/vite`)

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

The data comes from `example.csv` (columns `Categoria, Nome, URL, Descricao`) and
is transformed into `src/lib/data/tools.ts` by the script:

```bash
npm run data:generate
```

Whenever you edit `example.csv`, run the command above to update the catalog.
Visual metadata for categories (icon, color and description) lives in
`src/lib/categories.ts`, and the need-based guide lives in `src/lib/needs.ts`.

## 📁 Project structure

```
example.csv                 source list of tools
scripts/generate-tools.mjs  generates the typed catalog from the CSV
src/
  App.svelte                main page (explore + need-based guide)
  app.css                   Tailwind + theme tokens and visual utilities
  lib/
    data/tools.ts           generated catalog
    categories.ts           categories, icons, colors and counts
    needs.ts                goals for the need-based guide
    search.ts               normalization, relevance scoring and highlighting
    Icon.svelte             inline SVG icons
    Highlight.svelte        highlights search terms
    ToolCard.svelte         tool card
    *.test.ts               Vitest unit tests
index.html                  app entry point and initial theme
```
