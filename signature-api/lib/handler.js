// GET /api/signature -> { html, text } for the signed-in person only.
const { buildSignature, buildTextSignature } = require("./designs");

const FROM = ["auto-start", "auto", "panel", "page"];

// One line per request: which part asked, in which Outlook, and how it went. Never who.
function record(req, result) {
  const { from, on } = req.query || {};
  if (!FROM.includes(from)) return;
  console.log(`Signature ${from} on ${/^[A-Za-z]{1,20}$/.test(on) ? on : "unknown"}: ${result}`);
}

function createHandler({ readEmail, lookup }) {
  return async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization");
    res.setHeader("Cache-Control", "no-store");

    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) {
      record(req, "no sign-in");
      return res.status(401).json({ error: "Sign-in required" });
    }

    let email;
    try {
      email = await readEmail(auth.slice(7));
    } catch (err) {
      console.warn("Token rejected:", err.message);
      return res.status(403).json({ error: "Not allowed" });
    }

    try {
      const person = await lookup(email);
      record(req, person ? "sent" : "not listed");
      if (!person) return res.status(404).json({ error: "Not in the staff directory" });
      return res.status(200).json({ html: buildSignature(person), text: buildTextSignature(person) });
    } catch (err) {
      console.error("Signature failed:", err.message);
      return res.status(500).json({ error: "Could not build the signature" });
    }
  };
}

module.exports = { createHandler };
