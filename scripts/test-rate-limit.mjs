import assert from "node:assert/strict";
import { rateLimit, resetRateLimits } from "../src/lib/mcp/rate-limit.ts";

resetRateLimits();

const t0 = 1_800_000_000_000;

// A bucket allows up to `limit` hits inside the window.
assert.deepEqual(rateLimit("client-a", 2, 1_000, t0), { ok: true, retryAfter: 0 });
assert.deepEqual(rateLimit("client-a", 2, 1_000, t0 + 100), { ok: true, retryAfter: 0 });

// The next hit is rejected until the oldest hit leaves the window.
const blocked = rateLimit("client-a", 2, 1_000, t0 + 200);
assert.equal(blocked.ok, false);
assert.equal(blocked.retryAfter, 1);

// Another key has its own bucket.
assert.equal(rateLimit("client-b", 1, 1_000, t0 + 200).ok, true);

// Once the oldest hit expires, one slot opens again.
assert.equal(rateLimit("client-a", 2, 1_000, t0 + 1_000).ok, true);
assert.equal(rateLimit("client-a", 2, 1_000, t0 + 1_000).ok, false);

// resetRateLimits() forgets every window (test hook used by the app).
resetRateLimits();
assert.equal(rateLimit("client-a", 2, 1_000, t0 + 1_000).ok, true);

console.log("rate limit checks passed");
