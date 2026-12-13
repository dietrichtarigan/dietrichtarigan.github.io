import { driveRef, embedRef, safeUrl, spotifyRef } from "../lib/links";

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

/**
 * `src` is relative to /public. `focus` is a CSS object-position. Photos added
 * in the dashboard also have their pixel size and a smaller copy for phones.
 * With a `video`, the photo is the still frame that starts the recording.
 */
export type ImageRef = {
  src: string;
  alt: string;
  focus?: string;
  width?: number;
  height?: number;
  small?: string;
  video?: string;
};

type Base = { label: string; hint?: string; required?: boolean };
type TextField = Base & { kind: "text"; long?: boolean };
/** "video" is YouTube or a Drive file, "document" is a Drive file or a Docs, Slides or Sheets document. */
type UrlField = Base & { kind: "url"; site?: "video" | "document" | "spotify" };
/**
 * "day" is YYYY-MM-DD. "month" is YYYY-MM, or just YYYY when that is all that
 * is known. `withDay` lets a "month" also carry the day.
 */
type DateField = Base & { kind: "day" | "month"; withDay?: boolean };
type ChoiceField = Base & { kind: "choice"; options: readonly { value: string; label: string }[] };
/** Arrays of strings, differing only in how the dashboard splits the text. */
type StringsField = Base & { kind: "paragraphs" | "lines" | "tags" };
/** `whole` photos are never cropped on the site, so they need no focus point. */
type ImagesField = Base & { kind: "images"; max?: number; whole?: boolean };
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
  /** At least one of these fields has to be filled in. */
  anyOf?: { fields: readonly string[]; message: string };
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

const SHARE_HINT = "Di Drive: Bagikan → Siapa saja yang memiliki link, lalu salin linknya.";

const PERIOD = {
  start: { kind: "month", label: "Mulai", hint: "Tahun saja boleh kalau bulannya lupa." },
  end: { kind: "month", label: "Selesai", hint: "Kosongkan kalau masih berjalan." },
} as const;

const PHOTO_SERIES = {
  title: { kind: "text", label: "Judul seri", required: true },
  place: { kind: "text", label: "Tempat" },
  date: { kind: "month", label: "Waktu" },
  description: { kind: "text", label: "Cerita", long: true },
  images: {
    kind: "images",
    label: "Foto",
    required: true,
    whole: true,
    hint: "Bisa pilih banyak sekaligus. Foto tampil utuh tanpa dipotong, dengan urutan seperti di sini.",
  },
} as const;

const LINKS = {
  kind: "list",
  label: "Tautan",
  title: "label",
  fields: {
    label: { kind: "text", label: "Teks", required: true },
    url: { kind: "url", label: "Alamat", required: true },
  },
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
      photo: { kind: "images", label: "Foto profil", max: 3, hint: "Foto pertama tampil besar, yang lain kecil di bawahnya." },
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
  researchStudies: {
    kind: "list",
    label: "Riset lain",
    hint: "Tampil di bawah riset skripsi, dengan urutan seperti di sini.",
    title: "title",
    fields: {
      title: { kind: "text", label: "Judul", required: true },
      place: { kind: "text", label: "Tempat" },
      ...PERIOD,
      description: { kind: "text", label: "Deskripsi", long: true, required: true },
      images: {
        kind: "images",
        label: "Gambar dan foto",
        whole: true,
        hint: "Tampil utuh. Keterangannya ikut tampil di bawah gambar.",
      },
      links: LINKS,
    },
  },
  instruments: {
    kind: "group",
    label: "Instrumen",
    hint: "Isinya diatur di bagian Proyek, dengan kategori “Instrumen dan software lab”.",
    fields: { intro: { kind: "text", label: "Pengantar", long: true } },
  },
  projects: {
    kind: "list",
    label: "Proyek",
    hint: "Kategori menentukan di bagian mana proyek tampil. Yang berstatus “Sedang dibangun” tampil paling atas di bagiannya.",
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
          { value: "vibe", label: "Vibe coding" },
          { value: "academic", label: "Proyek akademik" },
          { value: "archive", label: "Arsip (tautan saja)" },
        ],
      },
      description: { kind: "text", label: "Deskripsi", long: true, required: true },
      images: { kind: "images", label: "Foto", hint: "Foto pertama jadi sampul." },
      links: LINKS,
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
  vibeCoding: {
    kind: "group",
    label: "Vibe coding",
    hint: "Isinya diatur di bagian Proyek, dengan kategori “Vibe coding”.",
    fields: { intro: { kind: "text", label: "Pengantar", long: true } },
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
  school: {
    kind: "group",
    label: "SMK",
    hint: "Gambar teknik dan desain dari SMK. Bagian ini baru muncul di situs setelah ada minimal satu seri.",
    fields: {
      heading: { kind: "text", label: "Judul" },
      intro: { kind: "text", label: "Pengantar", long: true },
      series: { kind: "list", label: "Seri gambar", title: "title", fields: PHOTO_SERIES },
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
  lectureNotes: {
    kind: "group",
    label: "Lecture notes",
    hint: "Catatan dan video dari Google Drive, bisa dibaca dan ditonton langsung di situs. Bagian ini baru muncul di situs setelah ada minimal satu catatan.",
    fields: {
      intro: { kind: "text", label: "Pengantar", long: true },
      notes: {
        kind: "list",
        label: "Catatan",
        title: "title",
        newest: "date",
        anyOf: { fields: ["document", "video"], message: "Isi link catatan, link video, atau keduanya." },
        fields: {
          title: { kind: "text", label: "Judul", required: true },
          course: {
            kind: "text",
            label: "Mata kuliah atau topik",
            hint: "Catatan dengan nama yang sama persis dikelompokkan jadi satu.",
          },
          document: {
            kind: "url",
            site: "document",
            label: "Link catatan",
            hint: `PDF di Drive, Google Docs, atau Slides. ${SHARE_HINT}`,
          },
          video: { kind: "url", site: "video", label: "Link video", hint: `Video di Drive atau YouTube. ${SHARE_HINT}` },
          by: {
            kind: "choice",
            label: "Dibuat oleh",
            hint: "Ditulis di situs supaya pembaca tahu kalau AI ikut membuatnya.",
            options: [
              { value: "together", label: "Saya bersama AI" },
              { value: "me", label: "Saya sendiri" },
              { value: "ai", label: "AI" },
            ],
          },
          date: { kind: "month", label: "Waktu", hint: "Yang terbaru tampil paling atas." },
          summary: { kind: "text", label: "Ringkasan", long: true },
          images: {
            kind: "images",
            label: "Sampul",
            max: 1,
            hint: "Boleh kosong. Halaman pertama atau gambar videonya diambil otomatis.",
          },
        },
      },
    },
  },
  photography: {
    kind: "group",
    label: "Fotografi",
    hint: "Satu seri untuk satu tempat, acara, atau tema. Bagian ini baru muncul di situs setelah ada minimal satu seri.",
    fields: {
      intro: { kind: "text", label: "Pengantar", long: true },
      series: {
        kind: "list",
        label: "Seri foto",
        title: "title",
        fields: PHOTO_SERIES,
      },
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
        label: "Konser",
        title: "title",
        newest: "date",
        fields: {
          title: { kind: "text", label: "Judul", required: true },
          url: {
            kind: "url",
            site: "video",
            label: "Link video",
            required: true,
            hint: `Link YouTube dari tombol Bagikan (waktu mulai ?t=… ikut terbaca), atau video di Drive. ${SHARE_HINT}`,
          },
          date: { kind: "month", withDay: true, label: "Waktu", hint: "Bulan dan tanggal boleh kosong." },
          venue: { kind: "text", label: "Tempat" },
          programme: { kind: "text", label: "Repertoar atau catatan", long: true },
          images: {
            kind: "images",
            label: "Sampul",
            max: 1,
            hint: "Boleh kosong. Gambar videonya diambil otomatis saat situs dibangun.",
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
    newest: "date",
    fields: {
      title: { kind: "text", label: "Judul", required: true },
      issuer: { kind: "text", label: "Penyelenggara" },
      date: { kind: "month", withDay: true, label: "Tanggal terbit", hint: "Yang terbaru tampil paling atas." },
      link: { kind: "url", label: "Link verifikasi" },
      images: { kind: "images", label: "Gambar sertifikat", max: 1, whole: true },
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
export type ResearchStudy = SiteContent["researchStudies"][number];
export type Organization = SiteContent["organizations"][number];
export type LectureNote = SiteContent["lectureNotes"]["notes"][number];
export type PhotoSeries = SiteContent["photography"]["series"][number];
export type Concert = SiteContent["music"]["concerts"][number];
export type Track = SiteContent["music"]["tracks"][number];

/** `path` is made of object keys and list item ids; `where` is its readable form. */
export type Problem = { path: string[]; where: string; message: string };

export const newId = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");

const IMAGE_PATH = /^media\/(?:[\w-]+\/)*[\w-]+\.(?:png|jpe?g|webp|gif|avif)$/;
const VIDEO_PATH = /^media\/(?:[\w-]+\/)*[\w-]+\.(?:mp4|webm)$/;
const FOCUS = /^\d{1,3}% \d{1,3}%$/;
const LINK_PROBLEM = {
  video: "Harus link video YouTube, atau link satu file di Google Drive (bukan folder).",
  document: "Harus link satu file di Google Drive, Docs, atau Slides (bukan folder).",
  spotify: "Ini bukan link Spotify (open.spotify.com/…).",
};
const READ_LINK = { video: embedRef, document: driveRef, spotify: spotifyRef };
const isSize = (v: unknown): v is number => Number.isInteger(v) && Number(v) > 0;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function isRealDate(value: string, { kind, withDay }: DateField) {
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!match || (kind === "day" ? !match[3] : match[3] && !withDay)) return false;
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
          if (field.anyOf && !skip && field.anyOf.fields.every((key) => !item[key])) {
            problems.push({ path: [...path, id, field.anyOf.fields[0]], where: `${where} › ${label}`, message: field.anyOf.message });
          }
          return { id, ...walkFields(field.fields, { ...item, id }, [...path, id], `${where} › ${label}`, skip) };
        });
        const { newest } = field;
        if (!newest) return items;
        const dateOf = (item: Record<string, unknown>) => String(item[newest] ?? "");
        return items.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
      }

      case "images": {
        if (!Array.isArray(value)) wrongType();
        const images = Array.isArray(value) ? value.filter(isObject) : [];
        if (field.required && images.length === 0 && !hidden) report("Tambahkan minimal satu foto.");
        return images.map((image): ImageRef => {
          const src = String(image.src ?? "");
          if (!IMAGE_PATH.test(src)) report(`Alamat foto tidak valid: ${src || "kosong"}.`);
          const { alt, focus, width, height, small, video } = image;
          if (video !== undefined && !VIDEO_PATH.test(String(video))) report(`Alamat rekaman tidak valid: ${video}.`);
          return {
            src,
            alt: typeof alt === "string" ? alt : "",
            ...(typeof focus === "string" && FOCUS.test(focus) && { focus }),
            ...(isSize(width) && isSize(height) && { width, height }),
            ...(typeof small === "string" && IMAGE_PATH.test(small) && { small }),
            ...(typeof video === "string" && VIDEO_PATH.test(video) && { video }),
          };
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
          if (field.site && !READ_LINK[field.site](text)) report(LINK_PROBLEM[field.site]);
          else if (!safeUrl(text)) report("Link harus diawali https://.");
        } else if ((field.kind === "day" || field.kind === "month") && !isRealDate(text, field)) {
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

/** Every image file used anywhere in the content, with its smaller copy and recording. */
export function imagePaths(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(imagePaths);
  if (!isObject(value)) return [];
  // Only next to a `src`: a lecture note also has a `video`, and that is a link.
  const own = typeof value.src === "string" ? [value.src, value.small, value.video].filter((path) => typeof path === "string") : [];
  return [...own, ...Object.values(value).flatMap(imagePaths)];
}
