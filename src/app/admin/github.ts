// Reads and writes the site's content through the GitHub API, straight from
// the browser. There is no server of ours in between: the access token goes to
// api.github.com and nowhere else.

const OWNER = "dietrichtarigan";
const REPO = "dietrichtarigan.github.io";
const BRANCH = "main";
const CONTENT_PATH = "src/data/content.json";
const PUBLIC_DIR = "public";

export const HISTORY_URL = `https://github.com/${OWNER}/${REPO}/commits/${BRANCH}/${CONTENT_PATH}`;

export class GitHubError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}
/** The published content is no longer the version the edit was based on. */
export class ConflictError extends GitHubError {}

async function api<T>(token: string, path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`https://api.github.com${path}`, {
      method,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new GitHubError("Tidak bisa menghubungi GitHub. Periksa koneksi internet Anda.");
  }
  if (res.ok) return res.json();
  const detail = await res.json().then((b) => b.message as string, () => "");
  const known: Record<number, string> = {
    401: "Token tidak valid atau sudah kedaluwarsa.",
    403: "Token tidak punya izin untuk ini, atau batas permintaan GitHub tercapai.",
    404: "Tidak ditemukan di GitHub, atau token tidak punya akses.",
  };
  throw new GitHubError(known[res.status] ?? `GitHub menolak permintaan (${res.status}). ${detail}`, res.status);
}

const repo = `/repos/${OWNER}/${REPO}`;
const decode = (base64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\n/g, "")), (c) => c.charCodeAt(0)));

export async function getLogin(token: string): Promise<string> {
  return (await api<{ login: string }>(token, "/user")).login;
}

const headCommit = async (token: string) =>
  (await api<{ object: { sha: string } }>(token, `${repo}/git/ref/heads/${BRANCH}`)).object.sha;

async function contentAt(token: string, commit: string) {
  const file = await api<{ content: string; sha: string }>(token, `${repo}/contents/${CONTENT_PATH}?ref=${commit}`);
  return { raw: JSON.parse(decode(file.content)) as unknown, sha: file.sha };
}

export async function fetchPublished(token: string) {
  return contentAt(token, await headCommit(token));
}

type Publication = {
  content: unknown;
  /** Version of content.json this edit is based on. */
  basedOn: string;
  /** New photos: path under /public → data URL. */
  images: Map<string, string>;
  /** Photos under /public that nothing refers to any more. */
  removed: string[];
  message: string;
};

/**
 * Publishes text and photos together as one commit, so the site is never built
 * with a photo missing. Refuses to overwrite a version it has not seen.
 */
export async function publish(token: string, publication: Publication): Promise<{ sha: string; url: string }> {
  for (let attempt = 1; ; attempt++) {
    const head = await headCommit(token);
    if ((await contentAt(token, head)).sha !== publication.basedOn) {
      throw new ConflictError("Konten di GitHub sudah berubah.");
    }

    const blob = async (content: string, encoding: "utf-8" | "base64") =>
      (await api<{ sha: string }>(token, `${repo}/git/blobs`, { content, encoding })).sha;
    const entry = (path: string, sha: string | null) => ({ path, mode: "100644", type: "blob", sha });

    const contentSha = await blob(`${JSON.stringify(publication.content, null, 2)}\n`, "utf-8");
    const tree = [entry(CONTENT_PATH, contentSha)];
    for (const [path, dataUrl] of publication.images) {
      tree.push(entry(`${PUBLIC_DIR}/${path}`, await blob(dataUrl.split(",")[1], "base64")));
    }
    for (const path of publication.removed) {
      const exists = await api(token, `${repo}/contents/${PUBLIC_DIR}/${path}?ref=${head}`).then(
        () => true,
        (e: GitHubError) => {
          if (e.status === 404) return false;
          throw e;
        }
      );
      if (exists) tree.push(entry(`${PUBLIC_DIR}/${path}`, null));
    }

    const { tree: baseTree } = await api<{ tree: { sha: string } }>(token, `${repo}/git/commits/${head}`);
    const newTree = await api<{ sha: string }>(token, `${repo}/git/trees`, { base_tree: baseTree.sha, tree });
    const commit = await api<{ sha: string; html_url: string }>(token, `${repo}/git/commits`, {
      message: publication.message,
      tree: newTree.sha,
      parents: [head],
    });
    try {
      await api(token, `${repo}/git/refs/heads/${BRANCH}`, { sha: commit.sha, force: false }, "PATCH");
      return { sha: contentSha, url: commit.html_url };
    } catch (e) {
      // Someone pushed in the last second. Start over from their commit.
      if (!(e instanceof GitHubError && e.status === 422) || attempt === 3) throw e;
    }
  }
}

export type Commit = { id: string; date: string; text: string };

export async function recentCommits(token: string, repository: string): Promise<Commit[]> {
  type Raw = { sha: string; parents: unknown[]; commit: { message: string; author: { date: string } } };
  const commits = await api<Raw[]>(token, `/repos/${repository}/commits?per_page=30`);
  return commits
    .filter((c) => c.parents.length < 2)
    .map((c) => ({
      id: `gh-${c.sha.slice(0, 10)}`,
      date: c.commit.author.date.slice(0, 10),
      text: c.commit.message.split("\n")[0].trim(),
    }));
}
