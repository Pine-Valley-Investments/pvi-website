// PVI Email Signature API
//
// Security model:
// 1. The Outlook add-in acquires an Office SSO token (Azure AD v2.0 ID token)
// 2. This endpoint validates the token against Microsoft's JWKS
// 3. Confirms the token is from the PVI Azure AD tenant
// 4. Confirms the email in the token matches the requested email
// 5. Only then queries staff_directory via Supabase service_role key
//
// Environment variables (Vercel, Production only):
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   AZURE_TENANT_ID          — PVI's Azure AD tenant ID
//   AZURE_CLIENT_ID          — The add-in's Azure AD app registration client ID

const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");

const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const AZURE_TENANT_ID = process.env.AZURE_TENANT_ID || "";
const AZURE_CLIENT_ID = process.env.AZURE_CLIENT_ID || "";

// Microsoft's JWKS endpoint for v2.0 tokens
const client = jwksClient({
  jwksUri: `https://login.microsoftonline.com/${AZURE_TENANT_ID || "common"}/discovery/v2.0/keys`,
  cache: true,
  cacheMaxAge: 86400000, // 24 hours
});

function getSigningKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

async function validateToken(token) {
  return new Promise((resolve, reject) => {
    jwt.verify(
      token,
      getSigningKey,
      {
        algorithms: ["RS256"],
        issuer: `https://login.microsoftonline.com/${AZURE_TENANT_ID}/v2.0`,
        audience: AZURE_CLIENT_ID,
      },
      (err, decoded) => {
        if (err) return reject(err);
        resolve(decoded);
      }
    );
  });
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Require Authorization header with Bearer token
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing authorization token" });
  }
  const token = authHeader.slice(7);

  // Check server config
  if (!SUPABASE_SERVICE_KEY || !AZURE_TENANT_ID || !AZURE_CLIENT_ID) {
    return res.status(500).json({ error: "Server misconfigured" });
  }

  // Validate the Microsoft SSO token
  let claims;
  try {
    claims = await validateToken(token);
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  }

  // Extract email from token claims
  // Azure AD v2.0 tokens use "preferred_username" or "email"
  const tokenEmail = (
    claims.preferred_username || claims.email || claims.upn || ""
  ).trim().toLowerCase();

  if (!tokenEmail) {
    return res.status(403).json({ error: "No email in token" });
  }

  // Optional: if email query param is provided, it must match the token
  const requestedEmail = (req.query.email || "").trim().toLowerCase();
  if (requestedEmail && requestedEmail !== tokenEmail) {
    return res.status(403).json({ error: "Email mismatch" });
  }

  const email = requestedEmail || tokenEmail;

  // Look up in Supabase
  try {
    const url = `${SUPABASE_URL}/rest/v1/staff_directory?email=eq.${encodeURIComponent(email)}&select=display_name,title,office_phone,cell_phone,show_cell&limit=1`;
    const resp = await fetch(url, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!resp.ok) {
      return res.status(502).json({ error: "Database lookup failed" });
    }

    const rows = await resp.json();
    if (!rows || rows.length === 0) {
      // User is authenticated but not in staff directory — return nothing
      return res.status(404).json({ error: "User not in staff directory" });
    }

    const person = rows[0];
    return res.status(200).json({
      html: buildSignature({
        displayName: person.display_name,
        title: person.title,
        phone: person.office_phone,
        mobile: person.show_cell ? person.cell_phone : null,
        email: email,
      }),
    });
  } catch (err) {
    return res.status(500).json({ error: "Internal error" });
  }
};

function buildSignature({ displayName, title, phone, mobile, email }) {
  const name = esc(displayName);
  const jobTitle = esc(title);
  const officePhone = esc(phone);
  const cellLine = mobile
    ? ` &nbsp;|&nbsp; <b>Mobile</b> ${esc(mobile)}`
    : "";
  const emailAddr = esc(email);

  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#03213d;max-width:700px;">
  <tr>
    <td style="padding:0 14px 0 0;vertical-align:top;">
      <img src="https://pvi-website.vercel.app/email-assets/pvi-tree-logo.png" alt="Pine Valley Investments" width="90" style="display:block;border:0;width:90px;height:auto;">
      <div style="height:10px;line-height:10px;font-size:1px;">&nbsp;</div>
      <img src="https://pvi-website.vercel.app/email-assets/usa-today-badge.png" alt="USA Today Best Financial Advisory Firms 2025" width="90" style="display:block;border:0;width:90px;height:auto;">
    </td>
    <td style="padding:0 0 0 14px;vertical-align:top;border-left:1px solid #babab9;">
      <div style="font-size:18px;font-weight:bold;color:#03213d;line-height:1.3;">${name}</div>
      <div style="font-size:14px;font-weight:bold;color:#294d6b;line-height:1.4;padding-top:2px;">${jobTitle}, Pine Valley Investments</div>
      <div style="font-size:12px;color:#03213d;padding-top:12px;line-height:1.9;">
        <b>Office</b> ${officePhone}${cellLine}<br>
        <b>Website</b> <a href="https://www.pinevalleyinvestments.com" style="color:#03213d;text-decoration:none;">www.pinevalleyinvestments.com</a><br>
        <b>Email</b> <a href="mailto:${emailAddr}" style="color:#03213d;text-decoration:none;">${emailAddr}</a><br>
        <b>Address</b> 10 E Stow Rd, Suite 200, Marlton, NJ 08053
      </div>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:14px;font-size:12px;color:#03213d;">
      <img src="https://pvi-website.vercel.app/email-assets/envelope-icon.png" alt="" width="20" height="14" style="vertical-align:middle;border:0;width:20px;height:14px;"> <b>Subscribe to our newsletter |</b> <a href="https://www.pinevalleyinvestments.com/morning-core" style="color:#03213d;text-decoration:none;">The Morning CORE - Charts, Observations, Reads, Etc.</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:12px;"><div style="border-top:1px solid #babab9;height:1px;line-height:1px;font-size:1px;">&nbsp;</div></td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:4px;font-size:9px;line-height:1.45;color:#7a7a79;">
      Ranking based on data as of 4/23/25. Pine Valley Investments paid no compensation to participate in the survey. This message (including any attachments) is confidential and may be privileged. If you have received it by mistake please notify the sender by return e-mail and delete this message from your system. Any unauthorized use or dissemination of this message in whole or in part is strictly prohibited. Please note that e-mails are susceptible to change. Pine Valley Investments, LLC shall not be liable for the improper or incomplete transmission of the information contained in this communication nor for any delay in its receipt or damage to your system. Pine Valley Investments, LLC does not certify that the integrity of this communication has been maintained. Internet communications are not secure and subject to possible interception and data corruption, either accidentally or on purpose, and may contain viruses.The information contained herein is provided solely for general education and information purposes and therefore should not be considered complete, precise, or current. Many of the matters discussed are subject to detailed rules, regulations, and statutory provisions, which should be referred to for additional detail and are subject to changes that may not be reflected in these documents. No statement contained herein should be construed as a recommendation to buy or sell a security or any other financial instrument or to provide investment advice. Past performance does not guarantee future returns.
    </td>
  </tr>
</table>`;
}

function esc(s) {
  if (!s) return "";
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
