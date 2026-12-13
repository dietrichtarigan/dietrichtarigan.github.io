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
