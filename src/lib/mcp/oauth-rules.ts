import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure OAuth rules: hashing, PKCE, redirect URI policy.
 *
 * No database, no Next.js, no aliases, so the tests can import this file with
 * plain Node. The storage layer in oauth.ts builds on these.
 */

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 60;
export const AUTHORIZATION_CODE_TTL_SECONDS = 5 * 60;

/** Loopback is the only plain-HTTP exception: Claude Code listens on localhost. */
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const MAX_REDIRECT_URIS = 5;
const MAX_REDIRECT_URI_LENGTH = 500;

export type TokenEndpointAuthMethod = "none" | "client_secret_post" | "client_secret_basic";

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function base64UrlSha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("base64url");
}

/**
 * Accepts HTTPS anywhere plus HTTP on a loopback address, which is what Claude
 * Code uses. Fragments are rejected: the authorization code must travel in the
 * query string, and anything after `#` never reaches the server.
 */
export function redirectUriProblem(uri: string): string | null {
  if (typeof uri !== "string" || !uri.trim()) return "redirect_uri is empty";
  if (uri.length > MAX_REDIRECT_URI_LENGTH) return "redirect_uri is too long";
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return `redirect_uri is not a valid URL: ${uri}`;
  }
  if (url.hash) return "redirect_uri must not contain a fragment";
  if (url.username || url.password) return "redirect_uri must not contain credentials";
  if (url.protocol === "https:") return null;
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) return null;
  return "redirect_uri must use HTTPS (plain HTTP is allowed only for localhost)";
}

export function validateRedirectUris(
  value: unknown
): { ok: true; uris: string[] } | { ok: false; description: string } {
  const list = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  if (list.length === 0) return { ok: false, description: "redirect_uris is required" };
  if (list.length > MAX_REDIRECT_URIS) {
    return { ok: false, description: `At most ${MAX_REDIRECT_URIS} redirect URIs are allowed` };
  }
  const uris: string[] = [];
  for (const raw of list) {
    if (typeof raw !== "string") return { ok: false, description: "Each redirect URI must be a string" };
    const uri = raw.trim();
    const problem = redirectUriProblem(uri);
    if (problem) return { ok: false, description: problem };
    if (!uris.includes(uri)) uris.push(uri);
  }
  return { ok: true, uris };
}

export function normalizeTokenEndpointAuthMethod(value: unknown): TokenEndpointAuthMethod {
  return value === "client_secret_post" || value === "client_secret_basic" ? value : "none";
}

/**
 * Parameters that define one authorization request. The consent proof below is
 * bound to exactly these, so a hidden field edited in the browser (another
 * client, another redirect URI, another PKCE challenge) invalidates the proof.
 */
export const AUTHORIZE_PARAM_KEYS = [
  "client_id",
  "redirect_uri",
  "response_type",
  "state",
  "code_challenge",
  "code_challenge_method",
  "scope",
  "resource",
] as const;

export type AuthorizeParams = Record<(typeof AUTHORIZE_PARAM_KEYS)[number], string>;

/** How long a rendered consent form may be used before it must be reloaded. */
export const AUTHORIZE_CONSENT_TTL_SECONDS = 30 * 60;

function consentCanonical(params: Record<string, string>, binding: string): string {
  return `${binding}\n${AUTHORIZE_PARAM_KEYS.map((key) => `${key}=${params[key] ?? ""}`).join("\n")}`;
}

/**
 * Proof that this exact authorization request was rendered by us to a browser
 * that already holds a portal session.
 *
 * The password form does not need it (an attacker who can post it already knows
 * the password). The session form does: without a proof, any site could post to
 * `/api/oauth/authorize`, ride the victim's session cookie and receive a code
 * for a redirect URI the attacker registered. The signature covers the request
 * parameters, the account the form was rendered for (so a proof fetched by an
 * attacker for their own account cannot be replayed against somebody else) and
 * an issue time, and is made with SESSION_SECRET.
 */
export function signAuthorizeConsent(
  params: Record<string, string>,
  secret: string,
  binding: string,
  nowMs: number = Date.now()
): string {
  const issuedAt = Math.floor(nowMs / 1000);
  const signature = createHmac("sha256", secret)
    .update(`${issuedAt}.${consentCanonical(params, binding)}`)
    .digest("base64url");
  return `${issuedAt}.${signature}`;
}

export function verifyAuthorizeConsent(
  params: Record<string, string>,
  token: string | null | undefined,
  secret: string,
  binding: string,
  nowMs: number = Date.now()
): boolean {
  if (typeof token !== "string") return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;

  const issuedAt = Number(token.slice(0, dot));
  if (!Number.isInteger(issuedAt) || issuedAt <= 0) return false;

  const now = Math.floor(nowMs / 1000);
  // Expired, or dated far in the future (beyond a minute of clock skew).
  if (now - issuedAt > AUTHORIZE_CONSENT_TTL_SECONDS) return false;
  if (issuedAt > now + 60) return false;

  const expected = createHmac("sha256", secret)
    .update(`${issuedAt}.${consentCanonical(params, binding)}`)
    .digest("base64url");
  const received = token.slice(dot + 1);

  return (
    received.length === expected.length &&
    timingSafeEqual(Buffer.from(received), Buffer.from(expected))
  );
}
