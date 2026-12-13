import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import bundled from "../../data/content.json";
import { clearImages, readDraft, readImages, writeDraft } from "../content/draft";
import { equal, merge, setAt, type Conflict } from "../content/merge";
import {
  check,
  CONTENT_VERSION,
  imagePaths,
  SCHEMA,
  SECTIONS,
  type Field,
  type Problem,
  type SectionKey,
  type SiteContent,
} from "../content/schema";
import { registerImages } from "../content/useContent";
import { fieldId, Fields, FormContext } from "./Form";
import { ConflictError, fetchPublished, getLogin, HISTORY_URL, publish } from "./github";

const TOKEN_KEY = "site-admin-token";
/** Forget the token after this long without any input. Drafts are kept. */
const IDLE_LOGOUT_MS = 15 * 60 * 1000;
const UPLOADS = "media/uploads/";

type Published = { content: SiteContent; sha: string };
type Notice = { tone: "info" | "error"; text: string; link?: string };

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Terjadi kesalahan.");

export default function AdminApp() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [notice, setNotice] = useState("");

  const logout = useCallback((reason = "") => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setNotice(reason);
  }, []);

  useEffect(() => {
    if (!token) return;
    let timer = 0;
    const restart = () => {
      clearTimeout(timer);
      timer = window.setTimeout(
        () => logout("Anda keluar otomatis setelah 15 menit tanpa aktivitas. Draft tetap tersimpan di browser ini."),
        IDLE_LOGOUT_MS
      );
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, restart, { passive: true }));
    restart();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, restart));
    };
  }, [token, logout]);

  if (token) return <Editor token={token} onLogout={logout} />;
  return (
    <Login
      notice={notice}
      onLogin={(value) => {
        sessionStorage.setItem(TOKEN_KEY, value);
        setNotice("");
        setToken(value);
      }}
    />
  );
}

function Login({ notice, onLogin }: { notice: string; onLogin: (token: string) => void }) {
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("token")).trim();
    if (token) onLogin(token);
  };
  return (
    <main className="mx-auto flex min-h-[100svh] w-full max-w-md flex-col justify-center px-5 py-12">
      <h1 className="text-3xl tracking-[-0.03em]">Dashboard situs</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Masuk dengan fine-grained token GitHub yang hanya punya izin Contents: Read and write untuk repo situs ini.
      </p>
      <form onSubmit={submit} className="mt-8">
        {/* Lets a password manager file the token under a recognisable name. */}
        <input type="text" name="username" autoComplete="username" value="token-dashboard-situs" readOnly hidden />
        <label htmlFor="token" className="mb-1.5 block text-sm font-semibold">
          Token GitHub
        </label>
        <input
          id="token"
          name="token"
          type="password"
          autoComplete="current-password"
          spellCheck={false}
          className="w-full rounded-md border border-line bg-paper px-3 py-2.5 text-base"
        />
        <button type="submit" className="button mt-4 w-full">
          Masuk
        </button>
      </form>
      {notice && (
        <p role="alert" className="mt-4 text-sm font-medium text-[var(--alert)]">
          {notice}
        </p>
      )}
      <p className="mt-6 text-sm leading-relaxed text-ink-soft">
        Token hanya dikirim ke api.github.com dan dilupakan saat tab ditutup.
      </p>
    </main>
  );
}

function Editor({ token, onLogout }: { token: string; onLogout: (reason?: string) => void }) {
  const [login, setLogin] = useState("");
  const [published, setPublished] = useState<Published | null>(null);
  const [content, setContent] = useState<SiteContent | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  /** False when the site on GitHub is not yet the version this dashboard writes. */
  const [compatible, setCompatible] = useState(true);
  const [section, setSection] = useState<SectionKey>("projects");
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  /** Loads the published version and puts any unfinished draft back on top. */
  const load = useCallback(async () => {
    const remote = await fetchPublished(token);
    const matches = (remote.raw as { version?: number }).version === CONTENT_VERSION;
    const next: Published = { content: check(matches ? remote.raw : bundled).content, sha: remote.sha };
    registerImages(await readImages().catch(() => new Map()));

    const draft = readDraft();
    let current = next.content;
    let clashes: Conflict[] = [];
    if (draft) {
      const mine = check(draft.content).content;
      if (draft.sha === next.sha) current = mine;
      else ({ merged: current, conflicts: clashes } = merge(check(draft.base).content, mine, next.content));
      // While choices are open the stored draft keeps its old base, so that
      // reloading the page asks again instead of silently settling them.
      if (clashes.length === 0) writeDraft({ content: current, base: next.content, sha: next.sha });
    }
    setCompatible(matches);
    setPublished(next);
    setContent(current);
    setConflicts(clashes);
    return Boolean(draft);
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const name = await getLogin(token);
        const hadDraft = await load();
        if (cancelled) return;
        setLogin(name);
        if (hadDraft) setNotice({ tone: "info", text: "Draft Anda yang belum dipublikasikan dimuat kembali." });
      } catch (e) {
        if (!cancelled) onLogout(messageOf(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, load, onLogout]);

  const problems = useMemo(() => (content ? check(content).problems : []), [content]);
  const problemMap = useMemo(() => new Map(problems.map((p) => [p.path.join("/"), p.message])), [problems]);
  const setOpen = useCallback((id: string, open: boolean) => {
    setOpenItems((before) => {
      const next = new Set(before);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const context = useMemo(
    () => ({ token, problems: problemMap, openItems, setOpen }),
    [token, problemMap, openItems, setOpen]
  );

  if (!content || !published) {
    return <p className="flex min-h-[100svh] items-center justify-center text-ink-soft">Memuat konten dari GitHub…</p>;
  }

  const changed = SECTIONS.filter((key) => !equal(content[key], published.content[key]));
  const spec: Field = SCHEMA[section];

  const edit = (next: SiteContent, open: Conflict[] = conflicts) => {
    setContent(next);
    if (open.length > 0) return;
    const draft = equal(next, published.content) ? null : { content: next, base: published.content, sha: published.sha };
    if (!writeDraft(draft)) {
      setNotice({ tone: "error", text: "Browser menolak menyimpan draft. Publikasikan sebelum menutup tab ini." });
    }
  };

  const settle = (conflict: Conflict, takeTheirs: boolean) => {
    const rest = conflicts.filter((c) => c !== conflict);
    setConflicts(rest);
    edit(takeTheirs ? setAt(content, conflict.path, conflict.theirs) : content, rest);
  };

  const goTo = ({ path }: Problem) => {
    if (path[0] in SCHEMA) setSection(path[0] as SectionKey);
    path.forEach((part) => setOpen(part, true));
    // Wait for the entry to unfold before looking for its field.
    setTimeout(() => {
      const target = document.getElementById(fieldId(path));
      target?.scrollIntoView({ block: "center" });
      target?.focus({ preventScroll: true });
    }, 50);
  };

  const discard = async () => {
    if (!window.confirm("Buang semua perubahan yang belum dipublikasikan?")) return;
    writeDraft(null);
    await clearImages().catch(() => {});
    setContent(published.content);
    setConflicts([]);
    setNotice(null);
  };

  const send = async () => {
    if (problems.length > 0) return goTo(problems[0]);
    setBusy(true);
    setNotice({ tone: "info", text: "Mengirim ke GitHub…" });
    try {
      const final = { ...check(content).content, updated: new Date().toLocaleDateString("en-CA") };
      const used = new Set(imagePaths(final));
      const before = new Set(imagePaths(published.content));
      const stored = await readImages().catch(() => new Map<string, string>());
      const images = new Map([...stored].filter(([path]) => used.has(path) && !before.has(path)));
      if ([...used].some((path) => path.startsWith(UPLOADS) && !before.has(path) && !images.has(path))) {
        throw new Error("Ada foto baru yang hilang dari penyimpanan browser. Hapus lalu tambahkan lagi fotonya.");
      }

      const result = await publish(token, {
        content: final,
        basedOn: published.sha,
        images,
        removed: [...before].filter((path) => path.startsWith(UPLOADS) && !used.has(path)),
        message: `Update content: ${changed.join(", ")}`,
      });
      setPublished({ content: final, sha: result.sha });
      setContent(final);
      writeDraft(null);
      await clearImages().catch(() => {});
      setNotice({ tone: "info", text: "Terkirim. Situs diperbarui dalam satu sampai dua menit.", link: result.url });
    } catch (e) {
      if (e instanceof ConflictError) {
        try {
          await load();
          setNotice({
            tone: "info",
            text: "Konten di GitHub berubah sejak Anda mulai mengedit. Kedua versi sudah digabung. Periksa, lalu publikasikan lagi.",
          });
        } catch (again) {
          setNotice({ tone: "error", text: `${messageOf(again)} Draft Anda aman.` });
        }
      } else {
        setNotice({ tone: "error", text: `${messageOf(e)} Draft Anda aman.` });
      }
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0 });
    }
  };

  const labelOf = (key: SectionKey) => `${SCHEMA[key].label}${changed.includes(key) ? " (diubah)" : ""}`;

  return (
    <FormContext.Provider value={context}>
      <header className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
          <h1 className="truncate font-semibold tracking-[-0.01em]">Dashboard</h1>
          <div className="-mr-3 flex flex-shrink-0 items-center">
            <a href={HISTORY_URL} target="_blank" rel="noopener noreferrer" className="button-text">
              Riwayat
            </a>
            <button type="button" className="button-text" onClick={() => onLogout()} title={`Masuk sebagai ${login}`}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-x-14 px-5 pb-36 pt-6 md:grid-cols-[13rem_minmax(0,1fr)] md:pt-10">
        <nav aria-label="Bagian situs">
          <label className="block md:hidden">
            <span className="mb-1.5 block text-sm font-semibold">Bagian</span>
            <select
              className="w-full rounded-md border border-line bg-paper px-3 py-2.5 text-base"
              value={section}
              onChange={(e) => setSection(e.target.value as SectionKey)}
            >
              {SECTIONS.map((key) => (
                <option key={key} value={key}>
                  {labelOf(key)}
                </option>
              ))}
            </select>
          </label>
          <ul className="sticky top-24 hidden md:block">
            {SECTIONS.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  aria-current={key === section ? "page" : undefined}
                  onClick={() => {
                    setSection(key);
                    window.scrollTo({ top: 0, behavior: "instant" });
                  }}
                  className={`w-full py-1.5 text-left underline-offset-[0.3em] hover:text-ink ${
                    key === section ? "font-semibold underline" : "text-ink-soft"
                  }`}
                >
                  {labelOf(key)}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main className="mt-8 min-w-0 md:mt-0">
          {!compatible && (
            <p className="mb-8 border-l-2 border-[var(--alert)] pl-4 leading-relaxed">
              Situs di branch main masih memakai versi lama, jadi publikasi dikunci supaya situs tidak rusak. Anda tetap bisa
              mencoba mengedit dan melihat pratinjaunya.
            </p>
          )}
          {notice && (
            <p
              role={notice.tone === "error" ? "alert" : "status"}
              className={`mb-8 border-l-2 pl-4 leading-relaxed ${notice.tone === "error" ? "border-[var(--alert)]" : "border-ink"}`}
            >
              {notice.text}{" "}
              {notice.link && (
                <a href={notice.link} target="_blank" rel="noopener noreferrer" className="link">
                  Lihat perubahannya
                </a>
              )}
            </p>
          )}
          {conflicts.length > 0 && (
            <section className="mb-10 border-l-2 border-[var(--alert)] pl-4">
              <h2 className="font-semibold">Diubah di dua tempat</h2>
              <p className="mt-1 text-ink-soft">Pilih versi yang dipakai. Publikasi menunggu sampai semuanya dipilih.</p>
              {conflicts.map((conflict) => (
                <div key={conflict.path.join("/")} className="mt-4">
                  <p className="text-sm font-semibold">{SCHEMA[conflict.path[0] as SectionKey]?.label ?? conflict.path[0]}</p>
                  <p className="mt-1 line-clamp-4 whitespace-pre-line break-words">
                    Di GitHub:{" "}
                    {typeof conflict.theirs === "string" ? conflict.theirs || "(kosong)" : JSON.stringify(conflict.theirs)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="button button-quiet" onClick={() => settle(conflict, false)}>
                      Pakai versi saya
                    </button>
                    <button type="button" className="button button-quiet" onClick={() => settle(conflict, true)}>
                      Pakai versi GitHub
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}

          <h2 className="text-3xl tracking-[-0.03em]">{spec.label}</h2>
          {spec.hint && <p className="mt-2 max-w-[36rem] leading-relaxed text-ink-soft">{spec.hint}</p>}
          <div key={section} className="mt-8 space-y-7">
            {spec.kind === "group" ? (
              <Fields
                shape={spec.fields}
                value={content[section] as Record<string, unknown>}
                path={[section]}
                onChange={(next) => edit({ ...content, [section]: next })}
              />
            ) : (
              <Fields
                shape={{ [section]: { ...spec, hint: undefined } }}
                value={content}
                path={[]}
                onChange={(next) => edit(next as SiteContent)}
              />
            )}
          </div>
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2.5">
          <div className="flex items-center text-sm">
            {changed.length === 0 ? (
              <p className="text-ink-soft">Tidak ada perubahan</p>
            ) : problems.length > 0 ? (
              <button type="button" className="button-text -ml-3 !text-[var(--alert)]" onClick={() => goTo(problems[0])}>
                {problems.length} perlu dilengkapi
              </button>
            ) : (
              <p>{changed.length} bagian berubah</p>
            )}
            {changed.length > 0 && (
              <button type="button" className="button-text" onClick={discard}>
                Buang
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <a href="/?draft" target="site-preview" className="button button-quiet">
              Pratinjau
            </a>
            <button
              type="button"
              className="button"
              onClick={send}
              disabled={busy || !compatible || changed.length === 0 || conflicts.length > 0}
            >
              Publikasikan
            </button>
          </div>
        </div>
      </div>
    </FormContext.Provider>
  );
}
