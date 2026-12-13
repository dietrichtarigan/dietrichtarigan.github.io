/**
 * Only lets web and mail links through. Link targets come from content.json
 * and from dashboard drafts, so a `javascript:` URL must never be rendered.
 */
export function safeUrl(url: string | undefined): string | undefined {
  const parsed = parse(url);
  return parsed && ["https:", "http:", "mailto:"].includes(parsed.protocol) ? url : undefined;
}

function parse(url: string | undefined): URL | null {
  try {
    return new URL((url ?? "").trim());
  } catch {
    return null;
  }
}

/** Reads the video id and start time out of any of YouTube's link formats. */
export function youtubeRef(url: string): { id: string; start: number } | null {
  const parsed = parse(url);
  if (!parsed) return null;
  const host = parsed.hostname.replace(/^(www|m|music)\./, "");
  const parts = parsed.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = ["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : parsed.searchParams.get("v");
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  const t = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(parsed.searchParams.get("t") ?? parsed.searchParams.get("start") ?? "");
  const start = t ? Number(t[1] ?? 0) * 3600 + Number(t[2] ?? 0) * 60 + Number(t[3] ?? 0) : 0;
  return { id, start };
}

/**
 * Reads the id out of a link to one Google Drive file or Docs, Slides or Sheets
 * document. Folders return null: they cannot be shown inside a page.
 */
export function driveRef(url: string): { id: string; embed: string } | null {
  const parsed = parse(url);
  if (!parsed) return null;
  const path = parsed.pathname.replace(/\/u\/\d+(?=\/)/, ""); // added when several Google accounts are signed in
  if (parsed.hostname === "docs.google.com") {
    const match = /^\/(document|presentation|spreadsheets)\/d\/([\w-]{20,})(?:\/|$)/.exec(path);
    return match && { id: match[2], embed: `https://docs.google.com/${match[1]}/d/${match[2]}/preview` };
  }
  if (parsed.hostname !== "drive.google.com") return null;
  const id = /^\/file\/d\/([\w-]+)(?:\/|$)/.exec(path)?.[1] ?? (/^\/(?:open|uc)$/.test(path) ? parsed.searchParams.get("id") : null);
  if (!id || !/^[\w-]{20,}$/.test(id)) return null;
  // Links to files shared before 2021 only work together with this key.
  const key = parsed.searchParams.get("resourcekey");
  return { id, embed: `https://drive.google.com/file/d/${id}/preview${key ? `?resourcekey=${encodeURIComponent(key)}` : ""}` };
}

export type Embed = { id: string; provider: "YouTube" | "Google Drive"; src: string };

/** How a linked video or document is shown inside the page. */
export function embedRef(url: string, autoplay = false): Embed | null {
  const video = youtubeRef(url);
  if (video) {
    const options = `rel=0&start=${video.start}${autoplay ? "&autoplay=1" : ""}`;
    return { id: video.id, provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${video.id}?${options}` };
  }
  const file = driveRef(url);
  return file && { id: file.id, provider: "Google Drive", src: file.embed };
}

/** Covers of linked videos and documents, copied to the site when it is built. */
export const coverPath = (id: string, size: "small" | "large") => `media/covers/${size}/${id}.jpg`;

export function spotifyRef(url: string): { type: string; id: string } | null {
  const parsed = parse(url);
  if (parsed?.hostname !== "open.spotify.com") return null;
  const match = /^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{22})\/?$/.exec(parsed.pathname);
  return match && { type: match[1], id: match[2] };
}

export function githubRepo(url: string): string | null {
  const parsed = parse(url);
  if (!parsed || !/^(www\.)?github\.com$/.test(parsed.hostname)) return null;
  const [owner, repo] = parsed.pathname.split("/").filter(Boolean);
  const valid = /^[\w.-]+$/;
  return owner && repo && valid.test(owner) && valid.test(repo) ? `${owner}/${repo.replace(/\.git$/, "")}` : null;
}

/** Attributes for links that leave the site. */
export const EXTERNAL = { target: "_blank", rel: "noopener noreferrer" } as const;
