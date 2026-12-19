import assert from "node:assert/strict";
import {
  AUTHORIZE_CONSENT_TTL_SECONDS,
  base64UrlSha256,
  normalizeTokenEndpointAuthMethod,
  redirectUriProblem,
  sha256Hex,
  signAuthorizeConsent,
  validateRedirectUris,
  verifyAuthorizeConsent,
} from "../src/lib/mcp/oauth-rules.ts";

// Hashing is what protects codes and tokens in the database: deterministic
// SHA-256, and PKCE verifiers never stored in the clear.
assert.equal(sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(sha256Hex("abc"), sha256Hex("abc"));
assert.notEqual(sha256Hex("abc"), sha256Hex("abd"));

const challenge = base64UrlSha256("a-very-secret-code-verifier-with-enough-entropy");
assert.equal(challenge.length, 43, "SHA-256 in base64url is 43 characters");
assert.match(challenge, /^[A-Za-z0-9_-]+$/, "base64url alphabet only, no padding");

// Redirect URIs: HTTPS anywhere, HTTP only on loopback, no fragment.
assert.equal(redirectUriProblem("https://claude.ai/api/mcp/auth_callback"), null);
assert.equal(redirectUriProblem("https://example.com/oauth/callback"), null);
assert.equal(redirectUriProblem("http://localhost:6274/oauth/callback"), null);
assert.equal(redirectUriProblem("http://127.0.0.1:33418/callback"), null);
assert.equal(redirectUriProblem("http://[::1]:8080/callback"), null);
assert.match(redirectUriProblem("http://example.com/callback") ?? "", /HTTPS/);
assert.match(redirectUriProblem("javascript:alert(1)") ?? "", /HTTPS/);
assert.match(redirectUriProblem("https://example.com/cb#token") ?? "", /fragment/);
assert.match(redirectUriProblem("https://user:pass@example.com/cb") ?? "", /credentials/);
assert.match(redirectUriProblem("not a url") ?? "", /not a valid URL/);
assert.match(redirectUriProblem("") ?? "", /empty/);

const ok = validateRedirectUris(["https://claude.ai/api/mcp/auth_callback", "http://localhost:1234/cb"]);
assert.equal(ok.ok, true);
if (ok.ok) assert.deepEqual(ok.uris, ["https://claude.ai/api/mcp/auth_callback", "http://localhost:1234/cb"]);

const deduped = validateRedirectUris(["https://a.example/cb", "https://a.example/cb"]);
assert.equal(deduped.ok && deduped.uris.length, 1);

assert.equal(validateRedirectUris([]).ok, false);
assert.equal(validateRedirectUris(undefined).ok, false);
assert.equal(validateRedirectUris(Array.from({ length: 6 }, (_, i) => `https://a.example/${i}`)).ok, false);
assert.equal(validateRedirectUris([42]).ok, false);
assert.equal(validateRedirectUris(["http://evil.example/cb"]).ok, false);

// DCR may ask for a confidential client, but anything unrecognised is public.
assert.equal(normalizeTokenEndpointAuthMethod("client_secret_basic"), "client_secret_basic");
assert.equal(normalizeTokenEndpointAuthMethod("client_secret_post"), "client_secret_post");
assert.equal(normalizeTokenEndpointAuthMethod("none"), "none");
assert.equal(normalizeTokenEndpointAuthMethod("private_key_jwt"), "none");
assert.equal(normalizeTokenEndpointAuthMethod(undefined), "none");

// --- Consent proof for the "already signed in" path -----------------------
// The consent form must be bound to one exact authorization request: changing
// any parameter (another redirect URI, another PKCE challenge, another state)
// has to invalidate it, and it must expire.
const consentSecret = "test-session-secret-".padEnd(48, "x");
const consentParams = {
  client_id: "fc_test_client",
  redirect_uri: "https://claude.ai/api/mcp/auth_callback",
  response_type: "code",
  state: "state-value",
  code_challenge: "a".repeat(43),
  code_challenge_method: "S256",
  scope: "mcp",
  resource: "https://freelancers.in.ua/api/mcp",
};
const consentNow = 1_800_000_000_000;
const consentBinding = "3f0a3c1e-0000-4000-8000-000000000001";
const consentToken = signAuthorizeConsent(consentParams, consentSecret, consentBinding, consentNow);

assert.equal(verifyAuthorizeConsent(consentParams, consentToken, consentSecret, consentBinding, consentNow), true);
assert.equal(
  verifyAuthorizeConsent(consentParams, consentToken, consentSecret, consentBinding, consentNow + 60_000),
  true,
  "a fresh consent proof stays valid"
);
assert.equal(
  verifyAuthorizeConsent(
    consentParams,
    consentToken,
    consentSecret,
    consentBinding,
    consentNow + (AUTHORIZE_CONSENT_TTL_SECONDS + 1) * 1000
  ),
  false,
  "an old consent proof expires"
);
assert.equal(
  verifyAuthorizeConsent(consentParams, consentToken, consentSecret, consentBinding, consentNow - 120_000),
  false,
  "a consent proof dated in the future is rejected"
);
assert.equal(
  verifyAuthorizeConsent({ ...consentParams, redirect_uri: "https://evil.example/cb" }, consentToken, consentSecret, consentBinding, consentNow),
  false,
  "editing the redirect URI invalidates the proof"
);
assert.equal(
  verifyAuthorizeConsent({ ...consentParams, state: "another" }, consentToken, consentSecret, consentBinding, consentNow),
  false,
  "editing the state invalidates the proof"
);
assert.equal(
  verifyAuthorizeConsent(consentParams, consentToken, consentSecret, "another-account", consentNow),
  false,
  "a proof rendered for one account cannot be used for another"
);
assert.equal(
  verifyAuthorizeConsent(consentParams, consentToken, "another-secret-".padEnd(48, "y"), consentBinding, consentNow),
  false,
  "a different secret cannot verify the proof"
);
assert.equal(verifyAuthorizeConsent(consentParams, `${consentToken}x`, consentSecret, consentBinding, consentNow), false);
assert.equal(verifyAuthorizeConsent(consentParams, null, consentSecret, consentBinding, consentNow), false);
assert.equal(verifyAuthorizeConsent(consentParams, "no-dot", consentSecret, consentBinding, consentNow), false);

console.log("mcp oauth rules checks passed");
