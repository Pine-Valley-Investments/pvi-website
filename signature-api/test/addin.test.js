// Builds the add-in and runs the automatic insert against a stand-in for Outlook.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const origin = "https://sig.example.com";
execFileSync("node", ["build.js"], {
  cwd: root,
  env: { ...process.env, ADDIN_ORIGIN: origin, AZURE_CLIENT_ID: "22222222-2222-2222-2222-222222222222", AZURE_TENANT_ID: "11111111-1111-1111-1111-111111111111" },
});
const read = (f) => fs.readFileSync(path.join(root, "public", f), "utf8");

test("every file the manifest points at exists", () => {
  const xml = read("manifest.xml");
  assert.doesNotMatch(xml, /__/);
  const urls = [...xml.matchAll(/DefaultValue="(https:\/\/sig\.example\.com\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length >= 8);
  for (const u of urls) assert.ok(fs.existsSync(path.join(root, "public", u.slice(origin.length))), u);
  const defined = new Set([...xml.matchAll(/ id="([^"]+)" DefaultValue/g)].map((m) => m[1]));
  for (const [, id] of xml.matchAll(/resid="([^"]+)"/g)) assert.ok(defined.has(id), id);
  assert.deepEqual(JSON.parse(read(".well-known/microsoft-officeaddins-allowed.json")).allowed, [`${origin}/launchevent.js`]);
});

// Runs the automatic insert once. `replies` is what the lookup answers, in order. Without `signedIn`, there is no Microsoft sign-in.
async function compose({ signedIn = true, silent = false, replies = [], classic = false, plainText = false, after = () => {} }) {
  const seen = { html: null, note: null, clientOff: false, starts: 0, inserts: 0, lookups: [] };
  let handler;
  const listeners = [];
  const ok = (cb) => cb({ status: "succeeded" });
  const Office = {
    onReady: () => Promise.resolve(),
    actions: { associate: (name, fn) => { assert.equal(name, "onNewMessageCompose"); handler = fn; } },
    AsyncResultStatus: { Failed: "failed" },
    CoercionType: { Html: "html", Text: "text" },
    context: { mailbox: { item: {
      body: { setSignatureAsync: (data, { coercionType }, cb) => {
        if (plainText && coercionType === "html") return cb({ status: "failed", error: new Error("InvalidFormatError") });
        seen.html = data; seen.inserts++; ok(cb); after(seen);
      } },
      disableClientSignatureAsync: (cb) => { seen.clientOff = true; ok(cb); },
      notificationMessages: { addAsync: (_k, n) => { seen.note = n; } },
    } } },
  };
  const g = {
    Office, console: { log() {} }, clearTimeout, URL, TextEncoder, TextDecoder, crypto, performance, btoa, atob,
    setTimeout: (fn, ms) => setTimeout(fn, ms / 100),
    fetch: async (url, opts) => {
      if (url.includes("from=auto-start")) { seen.starts++; throw new Error("offline"); }
      seen.lookups.push([url, opts.headers.Authorization]);
      const r = replies.shift();
      if (!r) throw new Error("offline");
      return { status: r.status, ok: r.status === 200, json: async () => r.body };
    },
  };
  if (signedIn) {
    // Stands in for the sign-in that Outlook provides to add-ins.
    g.nestedAppAuthBridge = {
      addEventListener: (_t, fn) => listeners.push(fn),
      removeEventListener() {},
      postMessage: (raw) => {
        const m = JSON.parse(raw);
        if (silent && m.method === "GetToken") return;
        const account = { homeAccountId: "o.t", environment: "login.windows.net", tenantId: "t", username: "jane@pinevalleyinvestments.com", localAccountId: "o" };
        const claims = Buffer.from(JSON.stringify({ oid: "o", tid: "t", sub: "s" })).toString("base64url");
        const reply = m.method === "GetInitContext"
          ? { initContext: { capabilities: { queryAccount: true }, sdkName: "x", sdkVersion: "1", accountContext: { homeAccountId: "o.t", environment: "login.windows.net", tenantId: "t" } } }
          : { token: { access_token: "TOKEN", id_token: `e30.${claims}.x`, expires_in: 3600, scope: m.tokenParams.scope }, account };
        setTimeout(() => listeners.forEach((fn) => fn({ data: JSON.stringify({ messageType: "NestedAppAuthResponse", requestId: m.requestId, success: true, ...reply }) })), 0);
      },
    };
  }
  if (classic) {
    // Classic Outlook for Windows has no page, and brings its sign-in and crypto only when asked.
    const { nestedAppAuthBridge } = g;
    delete g.nestedAppAuthBridge;
    delete g.crypto;
    delete g.performance;
    g.__initializeNestedAppAuth = async () => { g.crypto = crypto; g.nestedAppAuthBridge = nestedAppAuthBridge; };
  }
  g.window = g.self = g.globalThis = g;
  vm.runInNewContext(read("launchevent.js"), g);
  await new Promise((resolve) => handler({ completed: resolve }));
  return seen;
}
const good = { status: 200, body: { html: "<b>Jane</b>", text: "Jane" } };

test("a new message gets the signature, once, and Outlook's own is turned off", async () => {
  const seen = await compose({ replies: [good] });
  assert.equal(seen.html, "<b>Jane</b>");
  assert.equal(seen.clientOff, true);
  assert.equal(seen.note, null);
  assert.deepEqual(seen.lookups, [[`${origin}/api/signature?from=auto&on=unknown`, "Bearer TOKEN"]]);
  assert.equal(seen.starts, 1);
});

test("a signature tool that replaces ours a moment later does not win", async () => {
  const other = (seen) => { if (seen.inserts === 1) setTimeout(() => { seen.html = "<b>Other tool</b>"; }, 5); };
  const seen = await compose({ replies: [good], after: other });
  assert.equal(seen.html, "<b>Jane</b>");
  assert.equal(seen.lookups.length, 1);
});

test("it works in classic Outlook for Windows too", async () => {
  assert.equal((await compose({ classic: true, replies: [good] })).html, "<b>Jane</b>");
});

test("a plain-text message gets the text version, and it is still there at the end", async () => {
  const other = (seen) => { if (seen.inserts === 1) setTimeout(() => { seen.html = "Other tool"; }, 5); };
  const seen = await compose({ plainText: true, replies: [good], after: other });
  assert.equal(seen.html, "Jane");
  assert.equal(seen.note, null);
  assert.equal(seen.clientOff, true);
});

test("one failed lookup is tried again", async () => {
  assert.equal((await compose({ replies: [{ status: 500 }, good] })).html, "<b>Jane</b>");
});

for (const [name, setup] of Object.entries({
  "no sign-in": { signedIn: false },
  "a sign-in that never answers": { silent: true },
  "a lookup that keeps failing": { replies: [{ status: 500 }, { status: 500 }] },
})) {
  test(`${name} adds nothing, shows a note and lets the message go on`, async () => {
    const seen = await compose(setup);
    assert.equal(seen.html, null);
    assert.match(seen.note.message, /not added/);
    assert.ok(seen.note.message.length <= 150);
  });
}

test("someone not on the list gets no signature and no note", async () => {
  const seen = await compose({ replies: [{ status: 404 }] });
  assert.equal(seen.html, null);
  assert.equal(seen.note, null);
  assert.equal(seen.lookups.length, 1);
});
