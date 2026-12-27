// Builds the add-in into public/, filling in this project's web address and Microsoft IDs.
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");

const { ADDIN_ORIGIN, AZURE_CLIENT_ID, AZURE_TENANT_ID } = process.env;
const guid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
if (!/^https:\/\/[a-z0-9.-]+$/.test(ADDIN_ORIGIN || "")) throw new Error("Set ADDIN_ORIGIN, like https://pvi-signature-api.vercel.app");
if (!guid.test(AZURE_CLIENT_ID || "")) throw new Error("Set AZURE_CLIENT_ID");
if (!guid.test(AZURE_TENANT_ID || "")) throw new Error("Set AZURE_TENANT_ID");

const src = path.join(__dirname, "src");
const out = path.join(__dirname, "public");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, ".well-known"), { recursive: true });

esbuild.buildSync({
  entryPoints: [path.join(src, "launchevent.js"), path.join(src, "taskpane.js"), path.join(src, "copy.js")],
  outdir: out,
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2016", // classic Outlook for Windows supports nothing newer
  define: {
    __ORIGIN__: JSON.stringify(ADDIN_ORIGIN),
    __CLIENT_ID__: JSON.stringify(AZURE_CLIENT_ID),
    __TENANT_ID__: JSON.stringify(AZURE_TENANT_ID),
  },
});

fs.cpSync(path.join(src, "icons"), path.join(out, "icons"), { recursive: true });
for (const page of ["launchevent.html", "taskpane.html", "index.html"]) fs.copyFileSync(path.join(src, page), path.join(out, page));
fs.writeFileSync(
  path.join(out, "manifest.xml"),
  fs.readFileSync(path.join(src, "manifest.xml"), "utf8").replaceAll("__ORIGIN__", ADDIN_ORIGIN)
);
// Classic Outlook for Windows only allows sign-in from scripts listed here.
fs.writeFileSync(
  path.join(out, ".well-known", "microsoft-officeaddins-allowed.json"),
  JSON.stringify({ allowed: [`${ADDIN_ORIGIN}/launchevent.js`] }, null, 2)
);
