// PVI Email Signature API
// Looks up the composing user's info from the staff_directory table
// in Supabase and returns their branded signature HTML.
//
// Auth: service_role key only (stored in Vercel env vars).
// The anon key has zero policies on staff_directory, so it can't read anything.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://avjwwygiuoyogblhmuiu.supabase.co";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Email passed as query param by the add-in: /api/signature?email=user@pvi.com
  const email = (req.query.email || "").trim().toLowerCase();

  if (!email) {
    // No email provided — return template with placeholders for preview
    return res.status(200).json({ html: buildSignature({}) });
  }

  if (!SUPABASE_SERVICE_KEY) {
    return res.status(500).json({ error: "Server misconfigured: missing service key" });
  }

  try {
    // Query Supabase REST API with service_role key
    const url = `${SUPABASE_URL}/rest/v1/staff_directory?email=eq.${encodeURIComponent(email)}&select=display_name,title,office_phone,cell_phone,show_cell&limit=1`;
    const resp = await fetch(url, {
      headers: {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json"
      }
    });

    if (!resp.ok) {
      return res.status(502).json({ error: "Database lookup failed" });
    }

    const rows = await resp.json();
    if (!rows || rows.length === 0) {
      // Unknown user — return template with just their email filled in
      return res.status(200).json({ html: buildSignature({ email }) });
    }

    const person = rows[0];
    return res.status(200).json({
      html: buildSignature({
        displayName: person.display_name,
        title: person.title,
        phone: person.office_phone,
        mobile: person.show_cell ? person.cell_phone : null,
        email: email
      })
    });
  } catch (err) {
    return res.status(500).json({ error: "Internal error" });
  }
};

function buildSignature({ displayName, title, phone, mobile, email }) {
  const name = displayName || "{{displayName}}";
  const jobTitle = title || "{{title}}";
  const officePhone = phone || "{{phone}}";
  const cellLine = mobile
    ? ` &nbsp;|&nbsp; <b>Mobile</b> ${esc(mobile)}`
    : "";
  const emailAddr = email || "{{email}}";

  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#03213d;max-width:700px;">
  <tr>
    <td style="padding:0 14px 0 0;vertical-align:top;">
      <img src="https://pvi-website.vercel.app/email-assets/pvi-tree-logo.png" alt="Pine Valley Investments" width="90" style="display:block;border:0;width:90px;height:auto;">
      <div style="height:10px;line-height:10px;font-size:1px;">&nbsp;</div>
      <img src="https://pvi-website.vercel.app/email-assets/usa-today-badge.png" alt="USA Today Best Financial Advisory Firms 2025" width="90" style="display:block;border:0;width:90px;height:auto;">
    </td>
    <td style="padding:0 0 0 14px;vertical-align:top;border-left:1px solid #babab9;">
      <div style="font-size:18px;font-weight:bold;color:#03213d;line-height:1.3;">${esc(name)}</div>
      <div style="font-size:14px;font-weight:bold;color:#294d6b;line-height:1.4;padding-top:2px;">${esc(jobTitle)}, Pine Valley Investments</div>
      <div style="font-size:12px;color:#03213d;padding-top:12px;line-height:1.9;">
        <b>Office</b> ${esc(officePhone)}${cellLine}<br>
        <b>Website</b> <a href="https://www.pinevalleyinvestments.com" style="color:#03213d;text-decoration:none;">www.pinevalleyinvestments.com</a><br>
        <b>Email</b> <a href="mailto:${esc(emailAddr)}" style="color:#03213d;text-decoration:none;">${esc(emailAddr)}</a><br>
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
  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
