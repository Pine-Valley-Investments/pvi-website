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

test("a failed sign-in adds nothing, shows a note and lets the message go on", async () => {
  let handler, note, inserted = false;
  const done = new Promise((resolve) => {
    const Office = {
      onReady: () => Promise.resolve(),
      actions: { associate: (name, fn) => { assert.equal(name, "onNewMessageCompose"); handler = fn; } },
      AsyncResultStatus: { Failed: "failed" },
      CoercionType: { Html: "html" },
      context: { mailbox: { item: {
        body: { setSignatureAsync: () => { inserted = true; } },
        notificationMessages: { addAsync: (_k, n) => { note = n; } },
      } } },
    };
    const g = { Office, console: { log() {} }, setTimeout, clearTimeout, URL, TextEncoder, TextDecoder, crypto, performance, fetch: async () => { throw new Error("offline"); } };
    g.window = g.self = g.globalThis = g;
    vm.runInNewContext(read("launchevent.js"), g);
    handler({ completed: resolve });
  });
  await done;
  assert.equal(inserted, false);
  assert.match(note.message, /not added/);
  assert.ok(note.message.length <= 150);
});
