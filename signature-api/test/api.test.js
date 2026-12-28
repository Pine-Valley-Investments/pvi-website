const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const { createEmailReader } = require("../lib/token");
const { createHandler } = require("../lib/handler");
const { buildSignature, buildTextSignature, DESIGNS, DISCLAIMERS } = require("../lib/designs");

const tenantId = "11111111-1111-1111-1111-111111111111";
const clientId = "22222222-2222-2222-2222-222222222222";
const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const getKey = (_h, done) => done(null, keys.publicKey.export({ type: "spki", format: "pem" }));

const good = {
  iss: `https://login.microsoftonline.com/${tenantId}/v2.0`,
  aud: clientId,
  tid: tenantId,
  scp: "access_as_user",
  preferred_username: "Jane@Example.com",
};
const sign = (claims = {}, key = keys.privateKey, opts = {}) =>
  jwt.sign({ ...good, ...claims }, key, { algorithm: "RS256", expiresIn: "5m", ...opts });

const person = {
  email: "jane@example.com", display_name: "Jane Doe, CFP®", title: "Advisor",
  office_phone: "555-0100", cell_phone: "555-0199", show_cell: false, design: "pvi",
  meeting_url: null, address: null, upload_url: "https://example.com/upload",
};

async function call({ method = "GET", authorization, row = person, query = { email: "someone.else@example.com" } } = {}) {
  const looked = [];
  const handler = createHandler({
    readEmail: createEmailReader({ tenantId, clientId, getKey }),
    lookup: async (email) => (looked.push(email), row),
  });
  const out = { headers: {}, looked };
  const res = {
    setHeader: (k, v) => (out.headers[k] = v),
    status: (s) => ((out.status = s), res),
    json: (b) => ((out.body = b), res),
    end: () => res,
  };
  await handler({ method, headers: { authorization }, query }, res);
  return out;
}

test("a valid sign-in gets only that person's signature", async () => {
  const r = await call({ authorization: `Bearer ${sign()}` });
  assert.equal(r.status, 200);
  assert.deepEqual(r.looked, ["jane@example.com"]);
  assert.match(r.body.html, /Jane Doe, CFP®/);
  assert.match(r.body.text, /Jane Doe, CFP®/);
});

const rejected = {
  "wrong tenant": () => sign({ tid: "x" }),
  "wrong issuer": () => sign({ iss: "https://login.microsoftonline.com/other/v2.0" }),
  "token for another app": () => sign({ aud: "other" }),
  "missing permission": () => sign({ scp: "User.Read" }),
  "no email": () => sign({ preferred_username: undefined }),
  "expired": () => sign({}, keys.privateKey, { expiresIn: -10 }),
  "signed by someone else": () => sign({}, other.privateKey),
  "unsigned": () => jwt.sign(good, null, { algorithm: "none" }),
  "not a token": () => "abc",
};
for (const [name, make] of Object.entries(rejected)) {
  test(`rejected: ${name}`, async () => {
    const r = await call({ authorization: `Bearer ${make()}` });
    assert.equal(r.status, 403);
    assert.deepEqual(r.looked, []);
    assert.equal(r.body.html, undefined);
  });
}

test("no token is 401, other methods are 405, unlisted person is 404", async () => {
  assert.equal((await call()).status, 401);
  assert.equal((await call({ method: "POST", authorization: `Bearer ${sign()}` })).status, 405);
  assert.equal((await call({ authorization: `Bearer ${sign()}`, row: null })).status, 404);
});

test("cell shows only when show_cell is on", () => {
  assert.doesNotMatch(buildSignature(person), /555-0199/);
  assert.match(buildSignature({ ...person, show_cell: true }), /555-0199/);
});

test("meeting link and address", () => {
  assert.doesNotMatch(buildSignature(person), /Schedule a meeting/);
  assert.match(buildSignature({ ...person, meeting_url: "https://example.com/jane" }), /Schedule a meeting<\/b> <a href="https:\/\/example.com\/jane"/);
  assert.doesNotMatch(buildSignature({ ...person, meeting_url: "javascript:alert(1)" }), /alert/);
  assert.match(buildSignature({ ...person, address: "1 Test St" }), /1 Test St/);
});

test("values are escaped, disclaimer is always there, unknown designs fail", () => {
  const html = buildSignature({ ...person, display_name: "<script>x</script>" });
  assert.doesNotMatch(html, /<script>/);
  assert.throws(() => buildSignature({ ...person, design: "nope" }));
  assert.throws(() => buildSignature({ ...person, design: "constructor" }));
});

test("every design has its own disclaimer and branding, and hides the cell", () => {
  assert.deepEqual(Object.keys(DESIGNS), Object.keys(DISCLAIMERS));
  const html = Object.fromEntries(Object.keys(DESIGNS).map((design) => [design, buildSignature({ ...person, design })]));
  for (const [design, text] of Object.entries(html)) {
    assert.match(text, /This message \(including any attachments\) is confidential/, design);
    assert.match(text, /Past performance does not guarantee future returns\./, design);
    assert.doesNotMatch(text, /555-0199|undefined|null/, design);
    // The badge and its required ranking line only ever appear together.
    assert.equal(text.includes("usa-today-badge"), design.startsWith("pvi-usa-today"), design);
    assert.equal(text.includes("Ranking based on data as of 4/23/25"), design.startsWith("pvi-usa-today"), design);
    assert.equal(text.includes("Koleda Capital LLC is"), design === "pvi-koleda", design);
    assert.equal(text.includes("Member FINRA/SIPC"), design.endsWith("-alden"), design);
    assert.equal(text.includes("Braatz Wealth Advisors"), design.startsWith("bwa"), design);
    assert.equal(text.includes("https://example.com/upload"), design === "pvi-upload", design);
  }
});

test("the text version has the same details and the same disclaimer word for word, with no markup", () => {
  for (const design of Object.keys(DESIGNS)) {
    const text = buildTextSignature({ ...person, design });
    assert.ok(text.endsWith(DISCLAIMERS[design]), design);
    assert.match(text, /^Jane Doe, CFP®\nAdvisor\n(Pine Valley Investments|Braatz Wealth Advisors)\n/);
    assert.match(text, /555-0100/);
    assert.doesNotMatch(text, /555-0199|undefined|null|false|<|&nbsp;/, design);
    assert.equal(text.includes("https://example.com/upload"), design === "pvi-upload", design);
    assert.equal(text.includes("Braatz Wealth Advisors"), design.startsWith("bwa"), design);
  }
  assert.match(buildTextSignature({ ...person, show_cell: true }), /555-0199/);
  assert.throws(() => buildTextSignature({ ...person, design: "nope" }));
});

test("the upload design fails without a real link", () => {
  for (const upload_url of [null, "javascript:alert(1)"]) {
    assert.throws(() => buildSignature({ ...person, design: "pvi-upload", upload_url }));
  }
});

test("the run log says where and how it went, and never who", async (t) => {
  const lines = [];
  t.mock.method(console, "log", (line) => lines.push(line));
  await call({ query: { from: "auto-start", on: "Mac" } });
  await call({ query: { from: "auto", on: "Mac" }, authorization: `Bearer ${sign()}` });
  await call({ query: { from: "panel", on: "x\ny" }, authorization: `Bearer ${sign()}`, row: null });
  await call({ query: { from: "anything else" } });
  assert.deepEqual(lines, [
    "Signature auto-start on Mac: no sign-in",
    "Signature auto on Mac: sent",
    "Signature panel on unknown: not listed",
  ]);
});
