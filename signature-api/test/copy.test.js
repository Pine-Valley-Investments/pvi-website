// Checks the Apple Mail page: asks for sign-in first and shows nothing until then.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");

test("the page has every element its script uses, and hides the signature until sign-in", () => {
  const html = src("index.html");
  for (const [, id] of src("copy.js").matchAll(/el\("([^"]+)"\)/g)) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /<section id="ready" hidden>/);
  assert.match(html, /<div id="signature"><\/div>/);
});

test("the page is not part of the add-in file", () => {
  assert.doesNotMatch(src("manifest.xml"), /index\.html|copy\.js/);
});

test("designs use no percentage widths, which a phone copy would freeze at phone width", () => {
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, "..", "lib", "designs.js"), "utf8"), /width[:=]"?\d+%/);
});

test("the signature is not held to a fixed width, so it lines up with the message text", () => {
  const { buildSignature } = require("../lib/designs");
  const html = buildSignature({ design: "pvi", email: "a@example.com", display_name: "A", title: "T" });
  assert.doesNotMatch(html.match(/<table[^>]*>/)[0], /width/);
});

test("the whole newsletter line is one link, icon included", () => {
  const { buildSignature } = require("../lib/designs");
  const html = buildSignature({ design: "pvi", email: "a@example.com", display_name: "A", title: "T" });
  assert.match(html, /<a href="[^"]*\/morning-core"[^>]*><img [^>]*> <b>Subscribe to our newsletter \|<\/b> The Morning CORE<\/a>/);
});
