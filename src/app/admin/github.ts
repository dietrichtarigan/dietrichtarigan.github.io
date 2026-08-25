// Minimal GitHub Contents API client used by the admin dashboard to read
// and commit src/data/content.json directly to the repo. Runs entirely in
// the browser — no backend involved, which is why this works on GitHub
// Pages. The Personal Access Token never leaves the browser except to talk
// to api.github.com.

export const REPO_OWNER = "dietrichtarigan";
export const REPO_NAME = "dietrichtarigan.github.io";
export const REPO_BRANCH = "main";
export const CONTENT_PATH = "src/data/content.json";

const API_BASE = "https://api.github.com";

export class GitHubApiError extends Error {}

function authHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

export async function verifyToken(token: string): Promise<{ login: string }> {
  const res = await fetch(`${API_BASE}/user`, { headers: authHeaders(token) });
  if (!res.ok) throw new GitHubApiError("Token tidak valid atau tidak punya akses.");
  return res.json();
}

export async function fetchContentFile(token: string): Promise<{ content: unknown; sha: string }> {
  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CONTENT_PATH}?ref=${REPO_BRANCH}`,
    { headers: authHeaders(token) }
  );
  if (!res.ok) throw new GitHubApiError(`Gagal mengambil content.json dari GitHub (${res.status}).`);
  const data = await res.json();
  const decoded = decodeURIComponent(
    escape(atob(data.content.replace(/\n/g, "")))
  );
  return { content: JSON.parse(decoded), sha: data.sha };
}

export class ShaConflictError extends GitHubApiError {}

export async function commitContentFile(
  token: string,
  newContent: unknown,
  previousSha: string,
  message: string
): Promise<{ sha: string }> {
  const json = JSON.stringify(newContent, null, 2) + "\n";
  const base64 = btoa(unescape(encodeURIComponent(json)));

  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${CONTENT_PATH}`,
    {
      method: "PUT",
      headers: authHeaders(token),
      body: JSON.stringify({
        message,
        content: base64,
        sha: previousSha,
        branch: REPO_BRANCH,
      }),
    }
  );

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg: string = body.message || `Gagal menyimpan ke GitHub (${res.status}).`;
    // GitHub returns 409/422 with a message like "...does not match ..."
    // when the sha we sent is stale — i.e. the file changed on GitHub
    // since we last fetched it (most commonly: our own previous publish
    // succeeded but the client's local sha was never refreshed).
    if (res.status === 409 || res.status === 422 || /sha/i.test(msg)) {
      throw new ShaConflictError(msg);
    }
    throw new GitHubApiError(msg);
  }

  const data = await res.json();
  return { sha: data.content.sha as string };
}
