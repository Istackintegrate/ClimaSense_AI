import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/core/errors";
import { memoryShareRepo } from "../../src/repositories/shareRepo";
import { CODE_ALPHABET, normaliseCode, parseCode, parseCreateShare } from "../../src/schemas/share";
import { createShareService, randomCode } from "../../src/services/shareService";

const quiet = { info() {}, warn() {}, error() {} };

function setup(start = new Date("2026-12-21T12:00:00Z"), codes?: string[]) {
  let t = start.getTime();
  const repo = memoryShareRepo();
  const queue = codes ? [...codes] : undefined;
  const svc = createShareService({ repo, log: quiet, now: () => new Date(t), ...(queue ? { code: () => queue.shift() ?? "ZZZZ99" } : {}) });
  return { repo, svc, advance: (h: number) => (t += h * 3600_000) };
}

const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 0;
  } catch (e) {
    return e instanceof AppError ? e.status : -1;
  }
};

test("codes: six characters from the easy-to-read alphabet, no 0/O/1/I/L", () => {
  for (let i = 0; i < 200; i++) {
    const c = randomCode();
    assert.equal(c.length, 6);
    for (const ch of c) assert.ok(CODE_ALPHABET.includes(ch));
    assert.match(c, /\d/, "every code has a digit");
  }
  assert.ok(!/[01OIL]/.test(CODE_ALPHABET));
});

test("codes: typed codes are forgiving about case, spaces, hyphens and #", () => {
  assert.equal(normaliseCode("kt4f7q"), "KT4F7Q");
  assert.equal(normaliseCode(" #KT4-F7Q "), "KT4F7Q");
  assert.equal(normaliseCode("KT4F7"), null, "too short");
  assert.equal(normaliseCode("KT4F7O"), null, "O is not used");
  assert.equal(normaliseCode("Katsina"), null, "a town name is not a code");
  assert.equal(normaliseCode("Kaduna"), null, "six letters without a digit is a town, not a code");
  assert.throws(() => parseCode("abc"), AppError);
});

test("create: validates the body (coordinates, name, hours, unknown fields)", () => {
  assert.deepEqual(parseCreateShare({ lat: 12.99, lon: 7.6 }), { lat: 12.99, lon: 7.6, name: null, hours: 24 });
  assert.equal(parseCreateShare({ lat: 1, lon: 1, name: "  Aisha  ", hours: 72 }).name, "Aisha");
  assert.equal(parseCreateShare({ lat: 1, lon: 1, name: "Ɗanjuma" }).name, "Ɗanjuma", "Hausa letters are fine");
  for (const bad of [null, [], { lat: 91, lon: 0 }, { lat: 0 }, { lat: 0, lon: 0, hours: 5 }, { lat: 0, lon: 0, extra: 1 }, { lat: 0, lon: 0, name: "<b>x</b>" }, { lat: 0, lon: 0, name: "http://x.co" }, { lat: 0, lon: 0, name: "a".repeat(31) }]) {
    assert.throws(() => parseCreateShare(bad), AppError, JSON.stringify(bad));
  }
});

test("create: rounds the location to about 1 km and never stores the owner token", async () => {
  const { svc, repo } = setup();
  const { share, ownerToken } = await svc.create({ lat: 12.990834, lon: 7.601772, name: "Aisha", hours: 24 });
  assert.equal(share.lat, 12.99);
  assert.equal(share.lon, 7.6);
  assert.equal(share.name, "Aisha");
  assert.equal(share.expiresAt, "2026-12-22T12:00:00.000Z");
  assert.ok(ownerToken.length >= 40);
  const stored = repo.rows.get(share.code)!;
  assert.ok(!JSON.stringify(stored).includes(ownerToken));
  assert.ok(!("ownerHash" in share), "the public share never carries the owner's hash");
});

test("create: picks another code when one is already taken", async () => {
  const { svc } = setup(undefined, ["AAAA22", "AAAA22", "BBBB22"]);
  assert.equal((await svc.create({ lat: 1, lon: 1, name: null, hours: 1 })).share.code, "AAAA22");
  assert.equal((await svc.create({ lat: 2, lon: 2, name: null, hours: 1 })).share.code, "BBBB22");
});

test("get: anyone with the code sees it until it expires, then it is not found", async () => {
  const { svc, advance } = setup();
  const { share } = await svc.create({ lat: 11, lon: 8, name: null, hours: 1 });
  assert.deepEqual(await svc.get(share.code), share);
  advance(1.01);
  assert.equal(await status(svc.get(share.code)), 404);
  assert.equal(await status(svc.get("ZZZZ99")), 404);
});

test("stop: only the sharer's token stops it; a wrong or missing token does not", async () => {
  const { svc } = setup();
  const { share, ownerToken } = await svc.create({ lat: 11, lon: 8, name: null, hours: 24 });
  assert.equal(await status(svc.stop(share.code, null)), 401);
  assert.equal(await status(svc.stop(share.code, "x".repeat(43))), 403);
  assert.equal(await status(svc.get(share.code)), 0, "still shared after failed attempts");
  await svc.stop(share.code, ownerToken);
  assert.equal(await status(svc.get(share.code)), 404);
  assert.equal(await status(svc.stop(share.code, ownerToken)), 404, "stopping twice is not found");
});

test("cleanup: expired shares can be removed in bulk", async () => {
  const { svc, repo, advance } = setup();
  await svc.create({ lat: 1, lon: 1, name: null, hours: 1 });
  await svc.create({ lat: 2, lon: 2, name: null, hours: 72 });
  advance(2);
  assert.equal(await repo.removeExpired(new Date("2026-12-21T14:00:00Z")), 1);
  assert.equal(repo.rows.size, 1);
});
