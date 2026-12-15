// Serves the PVI email signature HTML.
// In the future this can pull per-user data from Supabase,
// but for now it returns the standard template.
module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const signatureHtml = `
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#03213d;max-width:700px;">
  <tr>
    <td style="padding:0 14px 0 0;vertical-align:top;">
      <img src="https://pvi-website.vercel.app/email-assets/pvi-tree-logo.png" alt="Pine Valley Investments" width="90" style="display:block;border:0;width:90px;height:auto;">
      <div style="height:10px;line-height:10px;font-size:1px;">&nbsp;</div>
      <img src="https://pvi-website.vercel.app/email-assets/usa-today-badge.png" alt="USA Today Best Financial Advisory Firms 2025" width="90" style="display:block;border:0;width:90px;height:auto;">
    </td>
    <td style="padding:0 0 0 14px;vertical-align:top;border-left:1px solid #babab9;">
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;color:#03213d;line-height:1.3;">{{displayName}}</div>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#294d6b;line-height:1.4;padding-top:2px;">{{title}}, Pine Valley Investments</div>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#03213d;padding-top:12px;line-height:1.9;">
        <b>Office</b> {{phone}} &nbsp;|&nbsp; <b>Mobile</b> {{mobile}}<br>
        <b>Website</b> <a href="https://www.pinevalleyinvestments.com" style="color:#03213d;text-decoration:none;">www.pinevalleyinvestments.com</a><br>
        <b>Email</b> <a href="mailto:{{email}}" style="color:#03213d;text-decoration:none;">{{email}}</a><br>
        <b>Address</b> 10 E Stow Rd, Suite 200, Marlton, NJ 08053
      </div>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:14px;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#03213d;">
      <img src="https://pvi-website.vercel.app/email-assets/envelope-icon.png" alt="" width="20" height="14" style="vertical-align:middle;border:0;width:20px;height:14px;"> <b>Subscribe to our newsletter |</b> <a href="https://www.pinevalleyinvestments.com/morning-core" style="color:#03213d;text-decoration:none;">The Morning CORE - Charts, Observations, Reads, Etc.</a>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:12px;"><div style="border-top:1px solid #babab9;height:1px;line-height:1px;font-size:1px;">&nbsp;</div></td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:4px;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:1.45;color:#7a7a79;">
      Ranking based on data as of 4/23/25. Pine Valley Investments paid no compensation to participate in the survey. This message (including any attachments) is confidential and may be privileged. If you have received it by mistake please notify the sender by return e-mail and delete this message from your system. Any unauthorized use or dissemination of this message in whole or in part is strictly prohibited. Please note that e-mails are susceptible to change. Pine Valley Investments, LLC shall not be liable for the improper or incomplete transmission of the information contained in this communication nor for any delay in its receipt or damage to your system. Pine Valley Investments, LLC does not certify that the integrity of this communication has been maintained. Internet communications are not secure and subject to possible interception and data corruption, either accidentally or on purpose, and may contain viruses.The information contained herein is provided solely for general education and information purposes and therefore should not be considered complete, precise, or current. Many of the matters discussed are subject to detailed rules, regulations, and statutory provisions, which should be referred to for additional detail and are subject to changes that may not be reflected in these documents. No statement contained herein should be construed as a recommendation to buy or sell a security or any other financial instrument or to provide investment advice. Past performance does not guarantee future returns.
    </td>
  </tr>
</table>`;

  // For now, return the template with placeholders.
  // Once Supabase is set up, this will look up the user by email
  // and fill in their name, title, phone, etc.
  res.status(200).json({ html: signatureHtml });
};
