import { useEffect, useState } from "react";
import { CONTENT_PREVIEW_STORAGE_KEY, type SiteContent } from "../content/useContent";
import { verifyToken, fetchContentFile, commitContentFile, GitHubApiError, ShaConflictError, REPO_OWNER, REPO_NAME, REPO_BRANCH, CONTENT_PATH } from "./github";

const TOKEN_STORAGE_KEY = "site-admin-token";
/** Forget the token after this long without any input. Drafts are kept. */
const IDLE_LOGOUT_MS = 15 * 60 * 1000;

type Status = { kind: "idle" | "loading" | "error" | "success"; message?: string };

function Field({ label, value, onChange, textarea, secret }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean; secret?: boolean }) {
  return (
    <label className="block mb-4">
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      {textarea ? (
        <textarea
          className="w-full border border-gray-300 rounded-md p-2 text-sm"
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={secret ? "password" : "text"}
          autoComplete={secret ? "off" : undefined}
          spellCheck={secret ? false : undefined}
          className="w-full border border-gray-300 rounded-md p-2 text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function ListEditor<T extends Record<string, string>>({
  title,
  items,
  fields,
  onChange,
  emptyItem,
}: {
  title: string;
  items: T[];
  fields: { key: keyof T; label: string; textarea?: boolean }[];
  onChange: (items: T[]) => void;
  emptyItem: T;
}) {
  const update = (index: number, key: keyof T, value: string) => {
    const next = [...items];
    next[index] = { ...next[index], [key]: value };
    onChange(next);
  };
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, { ...emptyItem }]);
  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg text-gray-900">{title}</h3>
        <button onClick={add} className="text-sm text-[#1e3a8a] hover:underline">+ Tambah</button>
      </div>
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="border border-gray-200 rounded-md p-4 bg-gray-50">
            <div className="flex justify-end gap-3 mb-2">
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="text-xs text-gray-500 hover:text-gray-900 disabled:opacity-30 disabled:hover:text-gray-500"
                aria-label="Pindah ke atas"
              >
                ↑ Naik
              </button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === items.length - 1}
                className="text-xs text-gray-500 hover:text-gray-900 disabled:opacity-30 disabled:hover:text-gray-500"
                aria-label="Pindah ke bawah"
              >
                ↓ Turun
              </button>
            </div>
            {fields.map((f) => (
              <Field
                key={String(f.key)}
                label={f.label}
                textarea={f.textarea}
                value={item[f.key] ?? ""}
                onChange={(v) => update(i, f.key, v)}
              />
            ))}
            <button onClick={() => remove(i)} className="text-sm text-red-600 hover:underline">Hapus</button>
          </div>
        ))}
        {items.length === 0 && <div className="text-sm text-gray-500">Belum ada item.</div>}
      </div>
    </div>
  );
}

type ProjectItem = {
  title: string;
  description: string;
  tags: string[];
  links: { label: string; url: string }[];
  imageKey?: string;
  imageKeys?: string[];
};

/**
 * Editor for Projects/Research project cards. Title, description, tags and
 * links are editable; the photo(s) attached to each card are not — they're
 * bundled image files in the repo, referenced by key, so swapping them
 * means replacing a file in src/imports and is still a code change.
 */
function ProjectListEditor({
  title,
  items,
  onChange,
}: {
  title: string;
  items: ProjectItem[];
  onChange: (items: ProjectItem[]) => void;
}) {
  const update = (index: number, patch: Partial<ProjectItem>) => {
    const next = [...items];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, { title: "", description: "", tags: [], links: [] }]);
  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const linksToText = (links: ProjectItem["links"]) => links.map((l) => `${l.label} | ${l.url}`).join("\n");
  const textToLinks = (text: string): ProjectItem["links"] =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, url] = line.split("|").map((s) => s.trim());
        return { label: label || "Link", url: url || "" };
      });

  const imageLabel = (item: ProjectItem) =>
    item.imageKey ? item.imageKey : item.imageKeys?.length ? item.imageKeys.join(", ") : "(tidak ada foto)";

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg text-gray-900">{title}</h3>
        <button onClick={add} className="text-sm text-[#1e3a8a] hover:underline">+ Tambah</button>
      </div>
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="border border-gray-200 rounded-md p-4 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-gray-500">Foto: {imageLabel(item)} (ganti lewat kode)</div>
              <div className="flex gap-3">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="text-xs text-gray-500 hover:text-gray-900 disabled:opacity-30">↑ Naik</button>
                <button onClick={() => move(i, 1)} disabled={i === items.length - 1} className="text-xs text-gray-500 hover:text-gray-900 disabled:opacity-30">↓ Turun</button>
              </div>
            </div>
            <Field label="Judul" value={item.title} onChange={(v) => update(i, { title: v })} />
            <Field label="Deskripsi" textarea value={item.description} onChange={(v) => update(i, { description: v })} />
            <Field
              label="Tags (pisahkan dengan koma)"
              value={item.tags.join(", ")}
              onChange={(v) => update(i, { tags: v.split(",").map((t) => t.trim()).filter(Boolean) })}
            />
            <Field
              label={'Links (satu per baris, format: Label | https://url)'}
              textarea
              value={linksToText(item.links)}
              onChange={(v) => update(i, { links: textToLinks(v) })}
            />
            <button onClick={() => remove(i)} className="text-sm text-red-600 hover:underline">Hapus</button>
          </div>
        ))}
        {items.length === 0 && <div className="text-sm text-gray-500">Belum ada item.</div>}
      </div>
    </div>
  );
}

function readDraft(): Partial<SiteContent> {
  try {
    return JSON.parse(localStorage.getItem(CONTENT_PREVIEW_STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Recursively counts fields whose values differ between two content trees. */
function countChanges(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return 1;
  const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
  let total = 0;
  keys.forEach((k) => {
    total += countChanges((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
  });
  return total;
}

export default function AdminApp() {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? "");
  const [tokenInput, setTokenInput] = useState("");
  const [login, setLogin] = useState<string | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [publishedContent, setPublishedContent] = useState<SiteContent | null>(null);
  const [sha, setSha] = useState<string>("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    if (!token) return;
    setStatus({ kind: "loading", message: "Memuat konten dari GitHub…" });
    verifyToken(token)
      .then((u) => setLogin(u.login))
      .then(() => fetchContentFile(token))
      .then(({ content, sha }) => {
        // Pick an unpublished draft back up instead of hiding it behind the
        // published version, where the next edit would overwrite it.
        const draft = readDraft();
        setContent({ ...(content as SiteContent), ...draft });
        setPublishedContent(content as SiteContent);
        setSha(sha);
        setStatus(
          countChanges(content, { ...(content as SiteContent), ...draft }) > 0
            ? { kind: "success", message: "Draft lokal yang belum dipublikasikan dimuat kembali. Periksa dulu sebelum publish, atau batalkan draft di bagian bawah." }
            : { kind: "idle" }
        );
      })
      .catch((e) => {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken("");
        setStatus({ kind: "error", message: e instanceof GitHubApiError ? e.message : "Terjadi kesalahan." });
      });
  }, [token]);

  const handleLogin = () => {
    if (!tokenInput.trim()) return;
    sessionStorage.setItem(TOKEN_STORAGE_KEY, tokenInput.trim());
    setToken(tokenInput.trim());
    setTokenInput("");
  };

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setLogin(null);
    setContent(null);
  };

  useEffect(() => {
    if (!token) return;
    let timer = 0;
    const restart = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        handleLogout();
        setStatus({ kind: "error", message: "Anda keluar otomatis karena 15 menit tanpa aktivitas. Draft tetap tersimpan di browser ini." });
      }, IDLE_LOGOUT_MS);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, restart, { passive: true }));
    restart();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, restart));
    };
  }, [token]);

  const savePreview = (next: SiteContent) => {
    setContent(next);
    try {
      localStorage.setItem(CONTENT_PREVIEW_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors — preview is best-effort only
    }
  };

  const clearPreview = () => {
    localStorage.removeItem(CONTENT_PREVIEW_STORAGE_KEY);
    setStatus({ kind: "success", message: "Draft lokal dihapus. Halaman utama kembali ke versi terpublish." });
  };

  const changeCount = content && publishedContent ? countChanges(publishedContent, content) : 0;

  const publish = async () => {
    if (!content) return;
    setStatus({ kind: "loading", message: "Menyimpan ke GitHub…" });
    try {
      // The PUT response already carries the new file's sha, so we use it
      // directly instead of doing a second GET — that second round-trip
      // used to be a failure point: if it errored after the commit had
      // already succeeded, the UI was left pointing at a stale sha and
      // every retry would fail with a sha-mismatch error.
      const { sha: newSha } = await commitContentFile(token, content, sha, "Update site content via admin dashboard");
      setSha(newSha);
      setPublishedContent(content);
      localStorage.removeItem(CONTENT_PREVIEW_STORAGE_KEY);
      setStatus({ kind: "success", message: "Tersimpan! GitHub Actions sedang build & deploy ulang situs (biasanya 1-2 menit)." });
    } catch (e) {
      if (e instanceof ShaConflictError) {
        // Our local sha is stale (most often: this exact publish already
        // went through once before and we just didn't hear back). Refetch
        // the current sha from GitHub — keeping the user's edits intact —
        // so the next click can succeed instead of failing forever.
        try {
          const fresh = await fetchContentFile(token);
          setSha(fresh.sha);
          setStatus({
            kind: "error",
            message: "Versi di GitHub sudah berubah sejak dashboard dimuat (kemungkinan publish sebelumnya sempat berhasil). Draft kamu aman — klik \"Publikasikan ke GitHub\" sekali lagi untuk menyimpan.",
          });
        } catch {
          setStatus({ kind: "error", message: "Gagal menyimpan dan gagal memuat ulang versi terbaru. Coba muat ulang halaman." });
        }
      } else {
        setStatus({ kind: "error", message: e instanceof GitHubApiError ? e.message : "Gagal menyimpan." });
      }
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6">
        <div className="max-w-md w-full bg-white border border-gray-200 rounded-lg p-8">
          <h1 className="text-xl text-gray-900 mb-2">Dashboard Kontrol Situs</h1>
          <p className="text-sm text-gray-600 mb-6">
            Masuk dengan GitHub Personal Access Token (fine-grained, scope <code>Contents: Read & Write</code>
            khusus repo ini) untuk mengedit konten dan mempublikasikannya langsung ke GitHub Pages.
          </p>
          <Field label="GitHub Token" secret value={tokenInput} onChange={setTokenInput} />
          <button
            onClick={handleLogin}
            className="w-full px-4 py-2 bg-[#1e3a8a] text-white rounded-md hover:bg-[#1e40af] transition-colors mb-3"
          >
            Masuk
          </button>
          {status.kind === "error" && <p className="text-sm text-red-600">{status.message}</p>}
          <p className="text-xs text-gray-500 mt-4">
            Token disimpan hanya di browser ini (sessionStorage) dan hilang saat tab ditutup. Jangan pakai
            perangkat/browser yang tidak anda percaya.
          </p>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        {status.message ?? "Memuat…"}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 bg-white border-b border-gray-200 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg text-gray-900">Dashboard Kontrol Situs</h1>
            <div className="text-xs text-gray-500">Masuk sebagai {login}</div>
          </div>
          <div className="flex gap-3 items-center">
            <a href="./" target="_blank" rel="noopener noreferrer" className="text-sm text-[#1e3a8a] hover:underline">
              Lihat pratinjau ↗
            </a>
            <a
              href={`https://github.com/${REPO_OWNER}/${REPO_NAME}/commits/${REPO_BRANCH}/${CONTENT_PATH}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-[#1e3a8a] hover:underline"
            >
              Riwayat perubahan ↗
            </a>
            <button onClick={handleLogout} className="text-sm text-gray-600 hover:underline">Keluar</button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {status.kind !== "idle" && (
          <div
            className={`mb-6 p-3 rounded-md text-sm ${
              status.kind === "error" ? "bg-red-50 text-red-700" : status.kind === "success" ? "bg-green-50 text-green-700" : "bg-blue-50 text-blue-700"
            }`}
          >
            {status.message}
          </div>
        )}

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">Identitas Situs</h2>
          <Field label="Nama" value={content.site.name} onChange={(v) => savePreview({ ...content, site: { ...content.site, name: v } })} />
          <Field label="Tagline" value={content.site.tagline} onChange={(v) => savePreview({ ...content, site: { ...content.site, tagline: v } })} />
          <Field label="Email" value={content.site.email} onChange={(v) => savePreview({ ...content, site: { ...content.site, email: v } })} />
          <Field label="Keterangan footer" value={content.site.footerUpdated} onChange={(v) => savePreview({ ...content, site: { ...content.site, footerUpdated: v } })} />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">Hero</h2>
          <Field label="Headline" textarea value={content.hero.headline} onChange={(v) => savePreview({ ...content, hero: { ...content.hero, headline: v } })} />
          <Field label="Deskripsi" textarea value={content.hero.body} onChange={(v) => savePreview({ ...content, hero: { ...content.hero, body: v } })} />
          <Field label="Link CV" value={content.hero.cvUrl} onChange={(v) => savePreview({ ...content, hero: { ...content.hero, cvUrl: v } })} />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">About</h2>
          <Field label="Judul" value={content.about.heading} onChange={(v) => savePreview({ ...content, about: { ...content.about, heading: v } })} />
          <Field
            label="Paragraf kiri (pisahkan tiap paragraf dengan baris kosong)"
            textarea
            value={content.about.paragraphsLeft.join("\n\n")}
            onChange={(v) => savePreview({ ...content, about: { ...content.about, paragraphsLeft: v.split(/\n\s*\n/).filter(Boolean) } })}
          />
          <Field
            label="Paragraf kanan"
            textarea
            value={content.about.paragraphsRight.join("\n\n")}
            onChange={(v) => savePreview({ ...content, about: { ...content.about, paragraphsRight: v.split(/\n\s*\n/).filter(Boolean) } })}
          />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <ListEditor
            title="Minat Riset"
            items={content.researchInterests}
            emptyItem={{ title: "", description: "" }}
            fields={[
              { key: "title", label: "Judul" },
              { key: "description", label: "Deskripsi", textarea: true },
            ]}
            onChange={(items) => savePreview({ ...content, researchInterests: items })}
          />

          <ListEditor
            title="Pengalaman"
            items={content.experience}
            emptyItem={{ title: "", organization: "", description: "" }}
            fields={[
              { key: "title", label: "Peran" },
              { key: "organization", label: "Organisasi" },
              { key: "description", label: "Deskripsi", textarea: true },
            ]}
            onChange={(items) => savePreview({ ...content, experience: items })}
          />

          <ListEditor
            title="Coursework / Sertifikasi"
            items={content.coursework}
            emptyItem={{ title: "", issuer: "", link: "" }}
            fields={[
              { key: "title", label: "Judul" },
              { key: "issuer", label: "Penyelenggara" },
              { key: "link", label: "Link" },
            ]}
            onChange={(items) => savePreview({ ...content, coursework: items })}
          />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">Riset Skripsi (Research)</h2>
          <Field label="Label badge" value={content.researchThesis.badge} onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, badge: v } })} />
          <Field label="Judul" value={content.researchThesis.title} onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, title: v } })} />
          <Field label="Pengantar" textarea value={content.researchThesis.intro} onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, intro: v } })} />
          <Field
            label="Tags (pisahkan dengan koma)"
            value={content.researchThesis.tags.join(", ")}
            onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, tags: v.split(",").map((t) => t.trim()).filter(Boolean) } })}
          />
          <Field label="Pembimbing" value={content.researchThesis.supervisors} onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, supervisors: v } })} />
          <Field label="Pengantar benchmark" textarea value={content.researchThesis.benchmarkIntro} onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, benchmarkIntro: v } })} />
          <Field
            label="Status & tantangan (satu per baris)"
            textarea
            value={content.researchThesis.statusChallenges.join("\n")}
            onChange={(v) => savePreview({ ...content, researchThesis: { ...content.researchThesis, statusChallenges: v.split("\n").map((s) => s.trim()).filter(Boolean) } })}
          />
          <p className="text-xs text-gray-500">
            Galeri foto/video simulasi di section ini masih diedit lewat kode (banyak berkas media besar).
          </p>
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-1">Projects</h2>
          <p className="text-xs text-gray-500 mb-4">
            Foto tiap proyek masih diedit lewat kode (file media di repo). Judul, deskripsi, tags, dan link bisa diedit di sini.
          </p>
          <ProjectListEditor
            title="Instrumentation & Software"
            items={content.projects.instrumentation}
            onChange={(items) => savePreview({ ...content, projects: { ...content.projects, instrumentation: items } })}
          />
          <ProjectListEditor
            title="Academic Projects"
            items={content.projects.academic}
            onChange={(items) => savePreview({ ...content, projects: { ...content.projects, academic: items } })}
          />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">Catatan Pribadi</h2>
          <Field label="Judul" value={content.personalNote.heading} onChange={(v) => savePreview({ ...content, personalNote: { ...content.personalNote, heading: v } })} />
          <Field
            label="Paragraf (pisahkan dengan baris kosong)"
            textarea
            value={content.personalNote.paragraphs.join("\n\n")}
            onChange={(v) => savePreview({ ...content, personalNote: { ...content.personalNote, paragraphs: v.split(/\n\s*\n/).filter(Boolean) } })}
          />
          <Field label="Penutup" value={content.personalNote.closing} onChange={(v) => savePreview({ ...content, personalNote: { ...content.personalNote, closing: v } })} />
        </section>

        <section className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
          <h2 className="text-lg text-gray-900 mb-4">Kontak</h2>
          <Field label="Judul" value={content.contact.heading} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, heading: v } })} />
          <Field label="Deskripsi" textarea value={content.contact.body} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, body: v } })} />
          <Field label="Email" value={content.contact.email} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, email: v } })} />
          <Field label="GitHub username" value={content.contact.github} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, github: v } })} />
          <Field label="LinkedIn (slug URL)" value={content.contact.linkedin} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, linkedin: v } })} />
          <Field label="LinkedIn (tampilan)" value={content.contact.linkedinDisplay} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, linkedinDisplay: v } })} />
          <Field label="Lokasi" value={content.contact.location} onChange={(v) => savePreview({ ...content, contact: { ...content.contact, location: v } })} />
        </section>

        {changeCount > 0 && (
          <div className="mb-3 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-4 py-2">
            {changeCount} field berubah dari versi terpublish di GitHub, belum dipublikasikan.
          </div>
        )}

        <div className="flex gap-3 sticky bottom-6">
          <button
            onClick={publish}
            disabled={changeCount === 0}
            className="px-6 py-3 bg-[#1e3a8a] text-white rounded-md hover:bg-[#1e40af] disabled:opacity-40 disabled:hover:bg-[#1e3a8a] transition-colors shadow-lg"
          >
            Publikasikan ke GitHub{changeCount > 0 ? ` (${changeCount})` : ""}
          </button>
          <button
            onClick={clearPreview}
            className="px-6 py-3 border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Batalkan draft lokal
          </button>
          <button
            onClick={() => publishedContent && setContent(publishedContent)}
            className="px-6 py-3 border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Reset ke versi terpublish
          </button>
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Perubahan di atas otomatis tersimpan sebagai draft lokal di browser ini dan langsung terlihat di
          tab pratinjau. Klik "Publikasikan ke GitHub" untuk commit permanen — GitHub Actions akan build &
          deploy ulang otomatis. Foto/video (di Projects &amp; Research) masih diganti lewat kode karena
          berupa berkas media, bukan teks — kalau salah edit dan sudah publish, cek "Riwayat perubahan" di
          atas untuk melihat atau membalikkan versi sebelumnya lewat GitHub.
        </p>
      </main>
    </div>
  );
}
