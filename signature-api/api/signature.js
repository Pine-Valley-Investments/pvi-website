// The database key used here can do one thing: return one person's signature details.
// It cannot read or change anything else in the marketing database.
const { createEmailReader } = require("../lib/token");
const { createHandler } = require("../lib/handler");

const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SIGNATURE_LOOKUP_KEY, AZURE_TENANT_ID, AZURE_CLIENT_ID } = process.env;
const configured =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY && SIGNATURE_LOOKUP_KEY && AZURE_TENANT_ID && AZURE_CLIENT_ID;

async function lookup(email) {
  const resp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_staff_signature`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_email: email, p_key: SIGNATURE_LOOKUP_KEY }),
    signal: AbortSignal.timeout(5000),
  });
  if (!resp.ok) throw new Error(`lookup returned ${resp.status}`);
  return (await resp.json())[0] || null;
}

module.exports = configured
  ? createHandler({
      readEmail: createEmailReader({ tenantId: AZURE_TENANT_ID, clientId: AZURE_CLIENT_ID }),
      lookup,
    })
  : (req, res) => res.status(500).json({ error: "Server not configured" });
