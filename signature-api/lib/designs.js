// Signature designs. A person's "design" value in staff_directory picks one of these.
// To add a design, add a function to DESIGNS. An unknown design is an error, so nobody
// gets the wrong branding or disclaimer by accident.
const ASSETS = "https://www.pinevalleyinvestments.com/email-assets";
const MAIN_OFFICE = "10 E Stow Rd, Suite 200, Marlton, NJ 08053";

// Approved wording. Compliance signs off on any change, including the ranking date.
const PVI_DISCLAIMER =
  "Ranking based on data as of 4/23/25. Pine Valley Investments paid no compensation to participate in the survey. This message (including any attachments) is confidential and may be privileged. If you have received it by mistake please notify the sender by return e-mail and delete this message from your system. Any unauthorized use or dissemination of this message in whole or in part is strictly prohibited. Please note that e-mails are susceptible to change. Pine Valley Investments, LLC shall not be liable for the improper or incomplete transmission of the information contained in this communication nor for any delay in its receipt or damage to your system. Pine Valley Investments, LLC does not certify that the integrity of this communication has been maintained. Internet communications are not secure and subject to possible interception and data corruption, either accidentally or on purpose, and may contain viruses.The information contained herein is provided solely for general education and information purposes and therefore should not be considered complete, precise, or current. Many of the matters discussed are subject to detailed rules, regulations, and statutory provisions, which should be referred to for additional detail and are subject to changes that may not be reflected in these documents. No statement contained herein should be construed as a recommendation to buy or sell a security or any other financial instrument or to provide investment advice. Past performance does not guarantee future returns.";

const LINK = "color:#03213d;text-decoration:none;";

function row(label, html) {
  return html ? `<b>${label}</b> ${html}<br>` : "";
}

function pvi(p) {
  const phone = [p.office_phone && `<b>Office</b> ${esc(p.office_phone)}`,
    p.show_cell && p.cell_phone && `<b>Mobile</b> ${esc(p.cell_phone)}`].filter(Boolean).join(" &nbsp;|&nbsp; ");
  const meeting = /^https:\/\//.test(p.meeting_url || "")
    ? `<a href="${esc(p.meeting_url)}" style="${LINK}">${esc(p.meeting_url.replace(/^https:\/\//, ""))}</a>`
    : "";

  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#03213d;width:700px;max-width:700px;" width="700">
  <tr>
    <td width="104" style="width:104px;padding:0 14px 0 0;vertical-align:top;">
      <img src="${ASSETS}/pvi-tree-logo.png" alt="Pine Valley Investments" width="90" height="64" style="display:block;border:0;width:90px;height:64px;">
      <div style="height:10px;line-height:10px;font-size:1px;">&nbsp;</div>
      <img src="${ASSETS}/usa-today-badge.png" alt="USA Today Best Financial Advisory Firms 2025" width="90" height="64" style="display:block;border:0;width:90px;height:64px;">
    </td>
    <td style="padding:0 0 0 14px;vertical-align:top;border-left:1px solid #babab9;">
      <div style="font-size:18px;font-weight:bold;color:#03213d;line-height:1.3;">${esc(p.display_name)}</div>
      <div style="font-size:14px;font-weight:bold;color:#294d6b;line-height:1.4;padding-top:2px;">${esc(p.title)}, Pine Valley Investments</div>
      <div style="font-size:12px;color:#03213d;padding-top:12px;line-height:1.9;">
        ${phone ? phone + "<br>" : ""}
        ${row("Website", `<a href="https://www.pinevalleyinvestments.com" style="${LINK}">www.pinevalleyinvestments.com</a>`)}
        ${row("Email", `<a href="mailto:${esc(p.email)}" style="${LINK}">${esc(p.email)}</a>`)}
        ${row("Address", esc(p.address || MAIN_OFFICE))}
        ${row("Schedule a meeting", meeting)}
      </div>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:14px;font-size:12px;color:#03213d;">
      <img src="${ASSETS}/envelope-icon.png" alt="" width="16" height="16" style="vertical-align:middle;border:0;width:16px;height:16px;"> <b>Subscribe to our newsletter |</b> <a href="https://www.pinevalleyinvestments.com/morning-core" style="${LINK}">The Morning CORE - Charts, Observations, Reads, Etc.</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:12px;"><div style="border-top:1px solid #babab9;height:1px;line-height:1px;font-size:1px;">&nbsp;</div></td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:4px;font-size:9px;line-height:1.45;color:#7a7a79;">${PVI_DISCLAIMER}</td>
  </tr>
</table>`;
}

const DESIGNS = { pvi };

function buildSignature(person) {
  const design = Object.hasOwn(DESIGNS, person.design) && DESIGNS[person.design];
  if (!design) throw new Error(`unknown design "${person.design}"`);
  return design(person);
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

module.exports = { buildSignature, PVI_DISCLAIMER };
