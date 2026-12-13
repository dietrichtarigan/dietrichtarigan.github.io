import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { check, imagePaths, withoutHidden } from './src/app/content/schema'
import { youtubeRef } from './src/app/lib/links'

const FILE = path.resolve(__dirname, 'src/data/content.json')

/** Reads content.json, or throws a list of everything wrong with it. */
export function readContent() {
  const { content, problems } = check(JSON.parse(fs.readFileSync(FILE, 'utf8')))
  const missing = imagePaths(content)
    .filter((src) => !fs.existsSync(path.resolve(__dirname, 'public', src)))
    .map((src) => `public/${src} tidak ada.`)
  const all = [...problems.map((p) => `${p.where}: ${p.message}`), ...missing]
  if (all.length > 0) throw new Error(`content.json bermasalah:\n  - ${all.join('\n  - ')}`)
  return withoutHidden(content)
}

async function thumbnail(id: string): Promise<Buffer | null> {
  for (const size of ['maxresdefault', 'hqdefault']) {
    try {
      const res = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`, { signal: AbortSignal.timeout(8000) })
      if (res.ok && res.headers.get('content-type') === 'image/jpeg') return Buffer.from(await res.arrayBuffer())
    } catch {
      // Offline or blocked: the page falls back to a plain cover.
    }
  }
  return null
}

/**
 * Guards the one file all text comes from. A mistake in content.json stops the
 * build, which leaves the last good version of the site online. Hidden entries
 * never reach the bundle. YouTube covers are copied at build time so that
 * opening the page does not contact Google.
 */
export function contentPlugin(): Plugin {
  return {
    name: 'site-content',
    enforce: 'pre',

    load(id) {
      if (path.resolve(id.split('?')[0]) !== FILE) return
      return JSON.stringify(readContent())
    },

    async generateBundle() {
      const concerts = readContent().music.concerts.filter((c) => c.images.length === 0)
      // Several pieces can point at different moments of one recording.
      const ids = new Set(concerts.map((c) => youtubeRef(c.url)!.id))
      await Promise.all(
        [...ids].map(async (id) => {
          const source = await thumbnail(id)
          if (source) this.emitFile({ type: 'asset', fileName: `media/youtube/${id}.jpg`, source })
          else this.warn(`Thumbnail YouTube ${id} tidak bisa diambil.`)
        }),
      )
    },

    configureServer(server) {
      server.middlewares.use('/media/youtube', async (req, res, next) => {
        const id = /^\/([\w-]{11})\.jpg/.exec(req.url ?? '')?.[1]
        const source = id && (await thumbnail(id))
        if (!source) return next()
        res.setHeader('Content-Type', 'image/jpeg')
        res.end(source)
      })
    },
  }
}
