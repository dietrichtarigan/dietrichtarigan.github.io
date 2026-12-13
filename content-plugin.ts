import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { check, imagePaths, withoutHidden, type SiteContent } from './src/app/content/schema'
import { coverPath, embedRef } from './src/app/lib/links'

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

type Size = 'small' | 'large'

/** YouTube ids are 11 characters, Drive ids are always longer. */
async function fetchCover(id: string, size: Size): Promise<Buffer | null> {
  const sources =
    id.length === 11
      ? (size === 'large' ? ['maxresdefault', 'hqdefault'] : ['mqdefault']).map((name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`)
      : [`https://lh3.googleusercontent.com/d/${id}=w${size === 'large' ? 1280 : 480}-rj`]
  for (const url of sources) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (res.ok && res.headers.get('content-type') === 'image/jpeg') return Buffer.from(await res.arrayBuffer())
    } catch {
      // Offline or blocked: the page falls back to a plain cover.
    }
  }
  return null
}

/** Links shown with a cover of their own, as "size/id". Several entries can share one recording. */
function linkedCovers({ music, lectureNotes }: SiteContent) {
  const covers = [
    ...music.concerts.filter((c) => c.images.length === 0).map((c) => ['large', c.url]),
    ...lectureNotes.notes.filter((n) => n.images.length === 0).map((n) => ['small', n.document || n.video]),
  ]
  return [...new Set(covers.map(([size, url]) => `${size}/${embedRef(url)!.id}`))].map((c) => c.split('/') as [Size, string])
}

/**
 * Guards the one file all text comes from. A mistake in content.json stops the
 * build, which leaves the last good version of the site online. Hidden entries
 * never reach the bundle. Covers of linked videos and documents are copied at
 * build time, so opening the page does not contact Google.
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
      await Promise.all(
        linkedCovers(readContent()).map(async ([size, id]) => {
          const source = await fetchCover(id, size)
          if (source) this.emitFile({ type: 'asset', fileName: coverPath(id, size), source })
          else this.warn(`Sampul ${id} tidak bisa diambil. Kalau ini file Drive, mungkin belum dibagikan ke publik.`)
        }),
      )
    },

    configureServer(server) {
      server.middlewares.use('/media/covers', async (req, res, next) => {
        const [, size, id] = /^\/(small|large)\/([\w-]+)\.jpg/.exec(req.url ?? '') ?? []
        const source = id && (await fetchCover(id, size as Size))
        if (!source) return next()
        res.setHeader('Content-Type', 'image/jpeg')
        res.end(source)
      })
    },
  }
}
