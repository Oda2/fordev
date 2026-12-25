import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'

/**
 * Resolves the app base path. On GitHub Pages the workflow sets BASE_PATH
 * (e.g. /fordev) so assets are served from the repository subdirectory.
 * Locally it defaults to "/".
 */
function resolveBase(value: string | undefined): string {
  if (!value) return '/'
  const trimmed = value.replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

// https://vite.dev/config/
export default defineConfig({
  base: resolveBase(process.env.BASE_PATH),
  plugins: [tailwindcss(), svelte()],
})
