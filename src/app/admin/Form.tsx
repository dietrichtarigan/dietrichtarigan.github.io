import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveImage } from "../content/draft";
import { equal } from "../content/merge";
import { newId, type Field, type ImageRef, type Shape } from "../content/schema";
import { mediaUrl, registerImages } from "../content/useContent";
import { driveRef, githubRepo } from "../lib/links";
import { recentCommits, type Commit } from "./github";
import { preparePhoto } from "./photo";

/** Every control here is generated from the schema. See content/schema.ts. */

type Dict = Record<string, unknown>;
type Item = Dict & { id: string; hidden?: boolean };

export const FormContext = createContext<{
  token: string;
  problems: Map<string, string>;
  openItems: Set<string>;
  setOpen: (id: string, open: boolean) => void;
}>({ token: "", problems: new Map(), openItems: new Set(), setOpen: () => {} });

export const fieldId = (path: string[]) => `field-${path.join("-")}`;
const INPUT = "w-full rounded-md border border-line bg-paper px-3 py-2.5 text-base text-ink";

type Props<V> = { field: Field; value: V; path: string[]; onChange: (value: V) => void };

function Labelled({ field, path, children }: { field: Field; path: string[]; children: ReactNode }) {
  const problem = useContext(FormContext).problems.get(path.join("/"));
  return (
    <div>
      <label htmlFor={fieldId(path)} className="mb-1.5 block text-sm font-semibold">
        {field.label}
      </label>
      {children}
      {field.hint && <p className="mt-1.5 text-sm text-ink-soft">{field.hint}</p>}
      {problem && (
        <p id={`${fieldId(path)}-problem`} className="mt-1.5 text-sm font-medium text-[var(--alert)]">
          {problem}
        </p>
      )}
    </div>
  );
}

const PARSERS = {
  tags: { split: (t: string) => t.split(","), join: ", ", hint: "Pisahkan dengan koma." },
  lines: { split: (t: string) => t.split("\n"), join: "\n", hint: "Satu per baris." },
  paragraphs: { split: (t: string) => t.split(/\n\s*\n/), join: "\n\n", hint: "Pisahkan paragraf dengan baris kosong." },
};

/** Keeps the raw text while typing, so a trailing comma or newline survives. */
function StringsInput({ field, value, path, onChange }: Props<string[]>) {
  const { split, join, hint } = PARSERS[field.kind as keyof typeof PARSERS];
  const parse = (t: string) => split(t).map((s) => s.trim()).filter(Boolean);
  const [text, setText] = useState(() => value.join(join));
  useEffect(() => {
    if (!equal(parse(text), value)) setText(value.join(join));
  }, [value]);

  return (
    <Labelled field={{ ...field, hint: field.hint ?? hint }} path={path}>
      <textarea
        id={fieldId(path)}
        rows={field.kind === "tags" ? 2 : 6}
        className={`${INPUT} [field-sizing:content]`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parse(e.target.value));
        }}
      />
    </Labelled>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Year first, the rest optional: old dates are often only half remembered. */
function MonthInput({ field, value, path, onChange }: Props<string>) {
  const [year = "", month = "", day = ""] = value.split("-");
  const withDay = field.kind === "month" && field.withDay;
  const change = (y: string, m: string, d: string) => onChange(!y || !m ? y : !d ? `${y}-${m}` : `${y}-${m}-${d}`);
  return (
    <Labelled field={field} path={path}>
      <div className="flex gap-2">
        <input
          id={fieldId(path)}
          inputMode="numeric"
          maxLength={4}
          placeholder="Tahun"
          className={`${INPUT} max-w-28`}
          value={year}
          onChange={(e) => change(e.target.value.replace(/\D/g, ""), month, day)}
        />
        <select
          aria-label={`${field.label}, bulan`}
          className={`${INPUT} max-w-36`}
          disabled={!year}
          value={month}
          onChange={(e) => change(year, e.target.value, day)}
        >
          <option value="">Bulan</option>
          {MONTHS.map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, "0")}>
              {name}
            </option>
          ))}
        </select>
        {withDay && (
          <select
            aria-label={`${field.label}, tanggal`}
            className={`${INPUT} max-w-28`}
            disabled={!month}
            value={day}
            onChange={(e) => change(year, month, e.target.value)}
          >
            <option value="">Tanggal</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={String(i + 1).padStart(2, "0")}>
                {i + 1}
              </option>
            ))}
          </select>
        )}
      </div>
    </Labelled>
  );
}

/** A copy with the entry at `index` moved by `by` places. */
function moved<T>(list: T[], index: number, by: number): T[] {
  const next = [...list];
  next.splice(index + by, 0, ...next.splice(index, 1));
  return next;
}

type MoveProps = { index: number; count: number; name: string; onMove: (by: number) => void };

function MoveButtons({ index, count, name, onMove }: MoveProps) {
  if (count < 2) return null;
  return (
    <>
      <button type="button" className="icon-button" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Naikkan ${name}`}>
        <ArrowUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        className="icon-button"
        disabled={index === count - 1}
        onClick={() => onMove(1)}
        aria-label={`Turunkan ${name}`}
      >
        <ArrowDown className="h-4 w-4" />
      </button>
    </>
  );
}

/**
 * The owner of a Drive file always sees it, so forgetting to share it goes
 * unnoticed until a visitor complains. This asks for its thumbnail without
 * signing in, which only works for files anyone can open.
 */
function DriveAccess({ url }: { url: string }) {
  const id = driveRef(url)?.id;
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    setOpen(null);
    if (!id) return;
    const abort = new AbortController();
    // With a referrer, Google soon answers "too many requests" instead.
    const options: RequestInit = { credentials: "omit", referrerPolicy: "no-referrer", signal: abort.signal };
    const ask = () =>
      fetch(`https://lh3.googleusercontent.com/d/${id}=w64`, options).then(
        (res) => (res.status === 429 ? null : res.ok),
        () => (navigator.onLine ? false : null)
      );
    (async () => {
      let answer = await ask();
      // One failed request can also be a bad connection, so ask twice before raising an alarm.
      if (answer === false) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        answer = await ask();
      }
      if (!abort.signal.aborted) setOpen(answer);
    })();
    return () => abort.abort();
  }, [id]);

  if (!id || open === null) return null;
  return (
    <p role="status" className={`mt-1.5 text-sm font-medium ${open ? "" : "text-[var(--alert)]"}`}>
      {open
        ? "File ini bisa dibuka semua orang."
        : "Sepertinya pengunjung belum bisa membuka file ini. Di Drive: Bagikan → Akses umum → Siapa saja yang memiliki link. Kalau videonya baru diunggah, tunggu sampai Drive selesai memprosesnya."}
    </p>
  );
}

function PhotosInput({ field, value, path, onChange }: Props<ImageRef[]>) {
  const problem = useContext(FormContext).problems.get(path.join("/"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const { max = Infinity, whole = false } = field.kind === "images" ? field : {};
  // Other fields may be edited while a photo is processed, so the result has
  // to go into the form as it is by then.
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };

  const add = async (files: File[]) => {
    if (files.length === 0) return;
    setError("");
    const added: ImageRef[] = [];
    const unreadable: string[] = [];
    for (const [i, file] of files.entries()) {
      setBusy(files.length > 1 ? `Memproses foto ${i + 1} dari ${files.length}…` : "Memproses foto…");
      try {
        const { image, files: copies } = await preparePhoto(file);
        for (const [name, dataUrl] of copies) await saveImage(name, dataUrl);
        registerImages(copies);
        added.push(image);
      } catch {
        unreadable.push(file.name);
      }
    }
    setBusy("");
    if (unreadable.length > 0) {
      setError(`Tidak bisa dibaca: ${unreadable.join(", ")}. Coba simpan sebagai JPG atau PNG dulu.`);
    }
    if (added.length > 0) latest.current.onChange([...latest.current.value, ...added].slice(-max));
  };

  const update = (index: number, patch: Partial<ImageRef>) =>
    onChange(value.map((image, i) => (i === index ? { ...image, ...patch } : image)));

  const setFocus = (index: number, e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const percent = (part: number, whole: number) => `${Math.round(Math.min(Math.max(part / whole, 0), 1) * 100)}%`;
    update(index, { focus: `${percent(e.clientX - box.left, box.width)} ${percent(e.clientY - box.top, box.height)}` });
  };

  return (
    <div id={fieldId(path)}>
      <p className="mb-1.5 text-sm font-semibold">{field.label}</p>
      {value.map((image, i) => {
        const [left, top] = (image.focus ?? "50% 50%").split(" ");
        const thumbnail = <img src={mediaUrl(image.small ?? image.src)} alt="" loading="lazy" className="block w-full" />;
        return (
          <div
            key={image.src}
            className={`mb-4 grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)] ${whole ? "grid-cols-[5.5rem_minmax(0,1fr)]" : ""}`}
          >
            {whole ? (
              <div className="w-full max-w-48">{thumbnail}</div>
            ) : (
              <button
                type="button"
                onClick={(e) => setFocus(i, e)}
                aria-label="Pilih titik yang harus tetap terlihat"
                className="relative block w-full max-w-48 cursor-crosshair self-start"
              >
                {thumbnail}
                <span
                  aria-hidden="true"
                  className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-black shadow-[0_0_0_1px_#000]"
                  style={{ left, top }}
                />
              </button>
            )}
            <div>
              <input
                aria-label={`Keterangan foto ${i + 1}`}
                placeholder="Apa yang terlihat di foto ini?"
                className={INPUT}
                value={image.alt}
                onChange={(e) => update(i, { alt: e.target.value })}
              />
              {image.video && <p className="mt-1.5 text-sm text-ink-soft">Gambar ini membuka rekaman {image.video.split("/").pop()}.</p>}
              <div className="-ml-3 mt-1 flex flex-wrap items-center">
                <MoveButtons
                  index={i}
                  count={value.length}
                  name={`foto ${i + 1}`}
                  onMove={(by) => onChange(moved(value, i, by))}
                />
                {i > 1 && (
                  <button type="button" className="button-text" onClick={() => onChange(moved(value, i, -i))}>
                    Jadikan pertama
                  </button>
                )}
                <button type="button" className="button-text" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                  Hapus foto
                </button>
              </div>
            </div>
          </div>
        );
      })}
      <label className="button button-quiet relative cursor-pointer focus-within:outline-2 focus-within:outline-offset-3">
        {busy || (value.length >= max ? "Ganti foto" : "Tambah foto")}
        <input
          type="file"
          accept="image/*"
          multiple={max > 1}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          disabled={Boolean(busy)}
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
      <p className="mt-1.5 text-sm text-ink-soft">
        {field.hint} {!whole && value.length > 0 && "Ketuk foto untuk memilih titik yang harus tetap terlihat saat dipotong."}
      </p>
      {(error || problem) && <p className="mt-1.5 text-sm font-medium text-[var(--alert)]">{error || problem}</p>}
    </div>
  );
}

/** Turns commits of the project's own repository into progress notes. */
function CommitImport({ links, updates, onAdd }: { links: Item[]; updates: Item[]; onAdd: (items: Commit[]) => void }) {
  const { token } = useContext(FormContext);
  const [commits, setCommits] = useState<Commit[] | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const repository = links.map((l) => githubRepo(String(l.url ?? ""))).find(Boolean);

  if (!repository) {
    return (
      <p className="text-sm text-ink-soft">
        Tambahkan link repo GitHub di Tautan untuk bisa mengambil catatan dari commit.
      </p>
    );
  }

  const load = async () => {
    setMessage("Mengambil commit…");
    try {
      const known = new Set(updates.map((u) => u.id));
      const fresh = (await recentCommits(token, repository)).filter((c) => !known.has(c.id));
      setCommits(fresh);
      setChosen(new Set());
      setMessage(fresh.length === 0 ? "Semua commit terbaru sudah tercatat." : "");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Gagal mengambil commit.");
    }
  };

  return (
    <div>
      <button type="button" className="button button-quiet" onClick={load}>
        Ambil dari commit GitHub
      </button>
      {message && <p className="mt-2 text-sm text-ink-soft">{message}</p>}
      {commits && commits.length > 0 && (
        <div className="mt-3 border-t border-line">
          {commits.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-start gap-3 border-b border-line py-3">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 flex-shrink-0 accent-current"
                checked={chosen.has(c.id)}
                onChange={(e) => {
                  const next = new Set(chosen);
                  if (e.target.checked) next.add(c.id);
                  else next.delete(c.id);
                  setChosen(next);
                }}
              />
              <span className="min-w-0 break-words">
                {c.text} <span className="text-sm text-ink-soft">{c.date}</span>
              </span>
            </label>
          ))}
          <button
            type="button"
            className="button mt-3"
            disabled={chosen.size === 0}
            onClick={() => {
              onAdd(commits.filter((c) => chosen.has(c.id)));
              setCommits(null);
            }}
          >
            Tambahkan {chosen.size > 0 ? `${chosen.size} ` : ""}catatan
          </button>
        </div>
      )}
    </div>
  );
}

function emptyItem(fields: Shape): Item {
  const initial = (field: Field): unknown => {
    switch (field.kind) {
      case "group":
        return emptyItem(field.fields);
      case "choice":
        return field.options[0].value;
      case "day":
        return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
      case "text":
      case "url":
      case "month":
        return "";
      default:
        return [];
    }
  };
  return { id: newId(), ...Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, initial(f)])) };
}

function ListInput({ field, value, path, onChange, siblings }: Props<Item[]> & { siblings: Dict }) {
  const { problems, openItems, setOpen } = useContext(FormContext);
  if (field.kind !== "list") return null;
  const isSection = path.length === 1;

  const add = () => {
    const item = emptyItem(field.fields);
    onChange([item, ...value]);
    setOpen(item.id, true);
  };
  const replace = (id: string, next: Item) => onChange(value.map((item) => (item.id === id ? next : item)));

  return (
    <div id={fieldId(path)}>
      <div className="flex items-center justify-between gap-4 pb-3">
        <p className={isSection ? "text-ink-soft" : "text-sm font-semibold"}>
          {isSection ? `${value.length} entri` : field.label}
        </p>
        <button type="button" className="button button-quiet" onClick={add}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah
        </button>
      </div>

      {field.commits && (
        <div className="pb-4">
          <CommitImport
            links={(siblings.links as Item[]) ?? []}
            updates={value}
            onAdd={(items) => onChange([...items, ...value].sort((a, b) => String(b.date).localeCompare(String(a.date))))}
          />
        </div>
      )}

      <ul className="border-t border-line">
        {value.map((item, i) => {
          const itemPath = [...path, item.id];
          const open = openItems.has(item.id);
          const count = [...problems.keys()].filter((k) => k.startsWith(`${itemPath.join("/")}/`)).length;
          const note = item.hidden ? "Disembunyikan" : count > 0 ? `${count} perlu dilengkapi` : "";
          const name = String(item[field.title] ?? "").trim();
          return (
            <li key={item.id} className="border-b border-line">
              <div className="flex items-center">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen(item.id, !open)}
                  className="min-h-14 min-w-0 flex-1 py-2 pr-3 text-left"
                >
                  <span className={`block truncate font-medium ${item.hidden ? "text-ink-soft" : ""}`}>
                    {name || "Tanpa judul"}
                  </span>
                  {(note || field.newest) && (
                    <span className={`block text-sm ${count > 0 ? "text-[var(--alert)]" : "text-ink-soft"}`}>
                      {[field.newest && item[field.newest], note].filter(Boolean).join(", ")}
                    </span>
                  )}
                </button>
                {!field.newest && (
                  <MoveButtons index={i} count={value.length} name={name} onMove={(by) => onChange(moved(value, i, by))} />
                )}
              </div>
              {open && (
                <div className="mb-6 mt-2 space-y-6 border-l-2 border-ink pl-4 sm:pl-6">
                  <Fields
                    shape={field.fields}
                    value={item}
                    path={itemPath}
                    onChange={(next) => replace(item.id, next as Item)}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-current"
                        checked={!item.hidden}
                        onChange={(e) => {
                          const { hidden, ...rest } = item;
                          replace(item.id, e.target.checked ? (rest as Item) : { ...item, hidden: true });
                        }}
                      />
                      Tampilkan di situs
                    </label>
                    <button
                      type="button"
                      className="button-text"
                      onClick={() => {
                        if (window.confirm(`Hapus “${name || "entri ini"}”?`)) onChange(value.filter((v) => v.id !== item.id));
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                  {item.hidden && (
                    <p className="text-sm text-ink-soft">
                      Tidak tampil di situs dan boleh belum lengkap. Tetapi begitu dipublikasikan, isinya tetap bisa dibaca
                      orang di repo GitHub, karena repo itu publik.
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {value.length === 0 && <p className="py-4 text-sm text-ink-soft">Belum ada entri.</p>}
    </div>
  );
}

function FieldInput({ siblings, ...props }: Props<unknown> & { siblings: Dict }) {
  const { field, value, path, onChange } = props;
  const problem = useContext(FormContext).problems.has(path.join("/"));
  const common = {
    id: fieldId(path),
    "aria-invalid": problem || undefined,
    "aria-describedby": problem ? `${fieldId(path)}-problem` : undefined,
  };

  switch (field.kind) {
    case "list":
      return <ListInput {...(props as Props<Item[]>)} siblings={siblings} />;
    case "group":
      return <Fields shape={field.fields} value={value as Dict} path={path} onChange={onChange} />;
    case "images":
      return <PhotosInput {...(props as Props<ImageRef[]>)} />;
    case "month":
      return <MonthInput {...(props as Props<string>)} />;
    case "paragraphs":
    case "lines":
    case "tags":
      return <StringsInput {...(props as Props<string[]>)} />;
    case "choice":
      return (
        <Labelled field={field} path={path}>
          <select {...common} className={INPUT} value={value as string} onChange={(e) => onChange(e.target.value)}>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Labelled>
      );
    default:
      return (
        <Labelled field={field} path={path}>
          {field.kind === "text" && field.long ? (
            <textarea
              {...common}
              rows={4}
              className={`${INPUT} [field-sizing:content]`}
              value={value as string}
              onChange={(e) => onChange(e.target.value)}
            />
          ) : (
            <input
              {...common}
              type={field.kind === "day" ? "date" : field.kind === "url" ? "url" : "text"}
              className={INPUT}
              value={value as string}
              onChange={(e) => onChange(field.kind === "url" ? e.target.value.trim() : e.target.value)}
            />
          )}
          {field.kind === "url" && <DriveAccess url={value as string} />}
        </Labelled>
      );
  }
}

type FieldsProps = { shape: Shape; value: Dict; path: string[]; onChange: (value: Dict) => void };

export function Fields({ shape, value, path, onChange }: FieldsProps) {
  return (
    <>
      {Object.entries(shape).map(([key, field]) => (
        <FieldInput
          key={key}
          field={field}
          value={value[key]}
          path={[...path, key]}
          siblings={value}
          onChange={(next) => onChange({ ...value, [key]: next })}
        />
      ))}
    </>
  );
}
