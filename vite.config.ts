import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import vercel from './vercel.json'
import { contentPlugin } from './content-plugin'

// `vite preview` sends the production security headers, so a change that the
// Content-Security-Policy would block fails locally instead of after a deploy.
const productionHeaders = Object.fromEntries(
  vercel.headers[0].headers
    .filter(({ key }) => key !== 'Strict-Transport-Security')
    .map(({ key, value }) => [key, value.replace('; upgrade-insecure-requests', '')]),
)

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? ''
const isUserOrOrgSite = repositoryName.endsWith('.github.io')
const pagesBase = process.env.VITE_BASE_PATH ?? (
  process.env.GITHUB_ACTIONS
    ? (isUserOrOrgSite ? '/' : `/${repositoryName}/`)
    : '/'
)


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  base: pagesBase,
  plugins: [
    figmaAssetResolver(),
    contentPlugin(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  preview: { headers: productionHeaders },

  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
