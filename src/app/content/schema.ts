import { safeUrl, spotifyRef, youtubeRef } from "../lib/links";

/**
 * The single description of everything editable on the site.
 *
 * Types, validation and the dashboard forms are all derived from SCHEMA, so a
 * new field is added here once. A new section is added here plus one component
 * that renders it. Labels are in Indonesian because only the dashboard shows
 * them.
 */

/** Bump when the stored shape changes in a way older site code cannot read. */
export const CONTENT_VERSION = 2;

/** `src` is relative to /public. `focus` is a CSS object-position. */
export type ImageRef = { src: string; alt: string; focus?: string };

type Base = { label: string; hint?: string; required?: boolean };
type TextField = Base & { kind: "text"; long?: boolean };
type UrlField = Base & { kind: "url"; site?: "youtube" | "spotify" };
/** "day" is YYYY-MM-DD. "month" is YYYY-MM, or just YYYY when that is all that is known. */
type DateField = Base & { kind: "day" | "month" };
type ChoiceField = Base & { kind: "choice"; options: readonly { value: string; label: string }[] };
/** Arrays of strings, differing only in how the dashboard splits the text. */
type StringsField = Base & { kind: "paragraphs" | "lines" | "tags" };
type ImagesField = Base & { kind: "images"; max?: number };
type GroupField = Base & { kind: "group"; fields: Shape };
type ListField = Base & {
  kind: "list";
  fields: Shape;
  /** Field shown as the row's title in the dashboard. */
  title: string;
  /** Keep sorted by this date field, newest first. */
  newest?: string;
  /** Offer to import entries from the commits of a linked GitHub repository. */
  commits?: boolean;
};

export type Field =
  | TextField
  | UrlField
  | DateField
  | ChoiceField
  | StringsField
  | ImagesField
  | GroupField
  | ListField;
export type Shape = { readonly [key: string]: Field };

type ValueOf<F> = F extends { kind: "list"; fields: infer S }
  ? (Infer<S> & { id: string; hidden?: boolean })[]
  : F extends { kind: "group"; fields: infer S }
    ? Infer<S>
    : F extends { kind: "choice"; options: readonly { value: infer V }[] }
      ? V
      : F extends { kind: "images" }
        ? ImageRef[]
        : F extends { kind: "paragraphs" | "lines" | "tags" }
          ? string[]
          : string;
type Infer<S> = { -readonly [K in keyof S]: ValueOf<S[K]> };

const PERIOD = {
  start: { kind: "month", label: "Mulai", hint: "Tahun saja boleh kalau bulannya lupa." },
  end: { kind: "month", label: "Selesai", hint: "Kosongkan kalau masih berjalan." },
} as const;

export const SCHEMA = {
  site: {
    kind: "group",
    label: "Identitas situs",
    fields: { name: { kind: "text", label: "Nama", required: true } },
  },
  hero: {
    kind: "group",
    label: "Halaman depan",
    fields: {
      headline: { kind: "text", label: "Kalimat utama", long: true, required: true },
      body: { kind: "text", label: "Perkenalan", long: true },
      cvUrl: { kind: "url", label: "Link CV" },
    },
  },
  about: {
    kind: "group",
    label: "Tentang saya",
    fields: {
      heading: { kind: "text", label: "Judul" },
      paragraphs: { kind: "paragraphs", label: "Paragraf" },
      photo: { kind: "images", label: "Foto profil", max: 1 },
    },
  },
  researchInterests: {
    kind: "list",
    label: "Minat riset",
    title: "title",
    fields: {
      title: { kind: "text", label: "Judul", required: true },
      description: { kind: "text", label: "Deskripsi", long: true },
    },
  },
  researchThesis: {
    kind: "group",
    label: "Riset skripsi",
    hint: "Gambar dan rekaman simulasi di bagian ini masih diatur lewat kode.",
    fields: {
      badge: { kind: "text", label: "Label" },
      title: { kind: "text", label: "Judul", required: true },
      supervisors: { kind: "text", label: "Pembimbing" },
      intro: { kind: "text", label: "Pengantar", long: true },
      statusChallenges: { kind: "lines", label: "Perkembangan" },
      benchmarkIntro: { kind: "text", label: "Pengantar benchmark", long: true },
      tags: { kind: "tags", label: "Tags" },
    },
  },
  projects: {
    kind: "list",
    label: "Proyek",
    hint: "Proyek berstatus “Sedang dibangun” tampil paling atas. Saat selesai, ganti statusnya dan ia pindah ke kategorinya.",
    title: "title",
    fields: {
      title: { kind: "text", label: "Judul", required: true },
      status: {
        kind: "choice",
        label: "Status",
        options: [
          { value: "done", label: "Selesai" },
          { value: "building", label: "Sedang dibangun" },
          { value: "paused", label: "Dijeda" },
        ],
      },
      category: {
        kind: "choice",
        label: "Kategori",
        options: [
          { value: "independent", label: "Proyek mandiri" },
          { value: "instrumentation", label: "Instrumen dan software lab" },
          { value: "academic", label: "Proyek akademik" },
          { value: "archive", label: "Arsip (tautan saja)" },
        ],
      },
      description: { kind: "text", label: "Deskripsi", long: true, required: true },
      images: { kind: "images", label: "Foto", hint: "Foto pertama jadi sampul." },
      links: {
        kind: "list",
        label: "Tautan",
        title: "label",
        fields: {
          label: { kind: "text", label: "Teks", required: true },
          url: { kind: "url", label: "Alamat", required: true },
        },
      },
      updates: {
        kind: "list",
        label: "Catatan perkembangan",
        title: "text",
        newest: "date",
        commits: true,
        fields: {
          date: { kind: "day", label: "Tanggal", required: true },
          text: { kind: "text", label: "Apa yang berubah", long: true, required: true },
        },
      },
      tags: { kind: "tags", label: "Tags" },
    },
  },
  experience: {
    kind: "list",
    label: "Pengalaman",
    title: "title",
    fields: {
      title: { kind: "text", label: "Peran", required: true },
      organization: { kind: "text", label: "Tempat" },
      ...PERIOD,
      description: { kind: "text", label: "Deskripsi", long: true },
    },
  },
  organizations: {
    kind: "list",
    label: "Organisasi",
    hint: "Bagian ini baru muncul di situs setelah ada minimal satu entri yang ditampilkan.",
    title: "name",
    fields: {
      name: { kind: "text", label: "Nama organisasi", required: true },
      role: { kind: "text", label: "Peran", required: true },
      ...PERIOD,
      description: { kind: "text", label: "Apa yang Anda kerjakan", long: true },
      images: { kind: "images", label: "Foto kegiatan" },
      link: { kind: "url", label: "Tautan" },
    },
  },
  music: {
    kind: "group",
    label: "Musik",
    hint: "Bagian ini baru muncul di situs setelah ada minimal satu konser atau lagu.",
    fields: {
      intro: { kind: "text", label: "Pengantar", long: true },
      concerts: {
        kind: "list",
        label: "Konser (YouTube)",
        title: "title",
        newest: "date",
        fields: {
          title: { kind: "text", label: "Judul", required: true },
          url: {
            kind: "url",
            site: "youtube",
            label: "Link YouTube",
            required: true,
            hint: "Link dari tombol Bagikan. Waktu mulai (?t=…) ikut terbaca.",
          },
          date: { kind: "month", label: "Waktu" },
          venue: { kind: "text", label: "Tempat" },
          programme: { kind: "text", label: "Repertoar atau catatan", long: true },
          images: {
            kind: "images",
            label: "Sampul",
            max: 1,
            hint: "Boleh kosong. Thumbnail YouTube diambil otomatis saat situs dibangun.",
          },
        },
      },
      tracks: {
        kind: "list",
        label: "Lagu (Spotify)",
        title: "title",
        fields: {
          title: { kind: "text", label: "Judul", required: true },
          artist: { kind: "text", label: "Artis" },
          url: {
            kind: "url",
            site: "spotify",
            label: "Link Spotify",
            required: true,
            hint: "Lagu, album, atau playlist: Bagikan → Salin tautan.",
          },
          note: { kind: "text", label: "Catatan", long: true },
        },
      },
    },
  },
  skillGroups: {
    kind: "list",
    label: "Keahlian",
    title: "title",
    fields: {
      title: { kind: "text", label: "Kelompok", required: true },
      items: { kind: "lines", label: "Isi" },
    },
  },
  coursework: {
    kind: "list",
    label: "Sertifikat",
    title: "title",
    fields: {
      title: { kind: "text", label: "Judul", required: true },
      issuer: { kind: "text", label: "Penyelenggara" },
      link: { kind: "url", label: "Link" },
    },
  },
  personalNote: {
    kind: "group",
    label: "Catatan pribadi",
    fields: {
      heading: { kind: "text", label: "Judul" },
      paragraphs: { kind: "paragraphs", label: "Paragraf" },
      closing: { kind: "text", label: "Penutup", long: true },
    },
  },
  contact: {
    kind: "group",
    label: "Kontak",
    fields: {
      heading: { kind: "text", label: "Judul" },
      body: { kind: "text", label: "Deskripsi", long: true },
      email: { kind: "text", label: "Email", required: true },
      github: { kind: "text", label: "Username GitHub" },
      linkedin: { kind: "text", label: "LinkedIn", hint: "Bagian setelah linkedin.com/in/" },
      location: { kind: "text", label: "Lokasi" },
    },
  },
} as const satisfies Shape;

export type SectionKey = keyof typeof SCHEMA;
export const SECTIONS = Object.keys(SCHEMA) as SectionKey[];

export type SiteContent = Infer<typeof SCHEMA> & {
  version: number;
  /** YYYY-MM-DD, stamped by the dashboard on every publish. */
  updated: string;
};
export type Project = SiteContent["projects"][number];
export type Organization = SiteContent["organizations"][number];
export type Concert = SiteContent["music"]["concerts"][number];
export type Track = SiteContent["music"]["tracks"][number];

/** `path` is made of object keys and list item ids; `where` is its readable form. */
export type Problem = { path: string[]; where: string; message: string };

export const newId = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");

const IMAGE_PATH = /^media\/(?:[\w-]+\/)*[\w-]+\.(?:png|jpe?g|webp|gif|avif)$/;
const FOCUS = /^\d{1,3}% \d{1,3}%$/;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function isRealDate(value: string, kind: "day" | "month") {
  const match = (kind === "day" ? /^(\d{4})-(\d{2})-(\d{2})$/ : /^(\d{4})(?:-(\d{2}))?$/).exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2] ?? 1), Number(match[3] ?? 1)];
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 1990 && year <= 2100 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Fills in missing fields, sorts dated lists and reports everything that would
 * not display properly. Fields this version does not know are kept, so an older
 * dashboard cannot erase data written by a newer one. Hidden entries may be
 * incomplete: they are notes to finish later.
 */
export function check(raw: unknown): { content: SiteContent; problems: Problem[] } {
  const problems: Problem[] = [];

  function walk(field: Field, value: unknown, path: string[], where: string, hidden: boolean): unknown {
    const report = (message: string) => problems.push({ path, where, message });
    const wrongType = () => value !== undefined && value !== null && report("Format datanya salah.");

    switch (field.kind) {
      case "group":
        if (!isObject(value)) wrongType();
        return walkFields(field.fields, isObject(value) ? value : {}, path, where, hidden);

      case "list": {
        if (!Array.isArray(value)) wrongType();
        const used = new Set<string>();
        const items = (Array.isArray(value) ? value.filter(isObject) : []).map((item) => {
          let id = typeof item.id === "string" && item.id ? item.id : newId();
          while (used.has(id)) id = newId();
          used.add(id);
          const name = item[field.title];
          const label = typeof name === "string" && name.trim() ? name.trim().slice(0, 40) : "tanpa judul";
          const skip = hidden || item.hidden === true;
          return { id, ...walkFields(field.fields, { ...item, id }, [...path, id], `${where} › ${label}`, skip) };
        });
        const { newest } = field;
        if (!newest) return items;
        const dateOf = (item: Record<string, unknown>) => String(item[newest] ?? "");
        return items.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
      }

      case "images": {
        if (!Array.isArray(value)) wrongType();
        return (Array.isArray(value) ? value.filter(isObject) : []).map((image) => {
          const src = String(image.src ?? "");
          if (!IMAGE_PATH.test(src)) report(`Alamat foto tidak valid: ${src || "kosong"}.`);
          const focus = typeof image.focus === "string" && FOCUS.test(image.focus) ? { focus: image.focus } : {};
          return { src, alt: typeof image.alt === "string" ? image.alt : "", ...focus };
        });
      }

      case "paragraphs":
      case "lines":
      case "tags": {
        if (!Array.isArray(value)) wrongType();
        return (Array.isArray(value) ? value : []).filter((v) => typeof v === "string" && v.trim());
      }

      case "choice": {
        if (field.options.some((o) => o.value === value)) return value;
        if (value !== undefined) report("Pilihan tidak dikenal.");
        return field.options[0].value;
      }

      default: {
        if (typeof value !== "string") wrongType();
        const text = typeof value === "string" ? value : "";
        if (hidden) return text;
        if (!text.trim()) {
          if (field.required) report("Belum diisi.");
        } else if (field.kind === "url") {
          if (field.site === "youtube" && !youtubeRef(text)) report("Ini bukan link video YouTube.");
          else if (field.site === "spotify" && !spotifyRef(text)) report("Ini bukan link Spotify (open.spotify.com/…).");
          else if (!safeUrl(text)) report("Link harus diawali https://.");
        } else if ((field.kind === "day" || field.kind === "month") && !isRealDate(text, field.kind)) {
          report("Tanggalnya tidak valid.");
        }
        return text;
      }
    }
  }

  function walkFields(shape: Shape, value: Record<string, unknown>, path: string[], where: string, hidden: boolean) {
    const result: Record<string, unknown> = { ...value };
    for (const [key, field] of Object.entries(shape)) {
      result[key] = walk(field, value[key], [...path, key], where ? `${where} › ${field.label}` : field.label, hidden);
    }
    return result;
  }

  const source = isObject(raw) ? raw : {};
  if (source.version !== CONTENT_VERSION) {
    problems.push({ path: ["version"], where: "content.json", message: `Versi data bukan ${CONTENT_VERSION}.` });
  }
  return { content: walkFields(SCHEMA, source, [], "", false) as SiteContent, problems };
}

/** Removes entries marked hidden, at every level. */
export function withoutHidden<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.filter((v) => !(isObject(v) && v.hidden === true)).map(withoutHidden) as T;
  }
  if (isObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withoutHidden(v)])) as T;
  }
  return value;
}

/** Every image path used anywhere in the content. */
export function imagePaths(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(imagePaths);
  if (!isObject(value)) return [];
  const own = typeof value.src === "string" ? [value.src] : [];
  return [...own, ...Object.values(value).flatMap(imagePaths)];
}
