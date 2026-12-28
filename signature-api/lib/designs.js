// Signature designs. A person's "design" value in staff_directory picks one of these.
// To add a design, add an entry to DESIGNS. An unknown design is an error, so nobody
// gets the wrong branding or disclaimer by accident.
const ASSETS = "https://www.pinevalleyinvestments.com/email-assets";
const MAIN_OFFICE = "10 E Stow Rd, Suite 200, Marlton, NJ 08053";

// Approved wording, copied word for word from the WiseStamp templates it replaces.
// Compliance signs off on any change, including the ranking date.
const BASE =
  "This message (including any attachments) is confidential and may be privileged. If you have received it by mistake please notify the sender by return e-mail and delete this message from your system. Any unauthorized use or dissemination of this message in whole or in part is strictly prohibited. Please note that e-mails are susceptible to change. Pine Valley Investments, LLC shall not be liable for the improper or incomplete transmission of the information contained in this communication nor for any delay in its receipt or damage to your system. Pine Valley Investments, LLC does not certify that the integrity of this communication has been maintained. Internet communications are not secure and subject to possible interception and data corruption, either accidentally or on purpose, and may contain viruses.The information contained herein is provided solely for general education and information purposes and therefore should not be considered complete, precise, or current. Many of the matters discussed are subject to detailed rules, regulations, and statutory provisions, which should be referred to for additional detail and are subject to changes that may not be reflected in these documents. No statement contained herein should be construed as a recommendation to buy or sell a security or any other financial instrument or to provide investment advice. Past performance does not guarantee future returns.";

// The Alden template punctuates the base text slightly differently, so it is kept in full.
const ALDEN =
  "This message (including any attachments) is confidential and may be privileged. If you have received it by mistake, please notify the sender by return e-mail and delete this message from your system. Any unauthorized use or dissemination of this message in whole or in part is strictly prohibited. Please note that e-mails are susceptible to change. Pine Valley Investments, LLC shall not be liable for the improper or incomplete transmission of the information contained in this communication nor for any delay in its receipt or damage to your system. Pine Valley Investments, LLC does not certify that the integrity of this communication has been maintained. Internet communications are not secure and subject to possible interception and data corruption, either accidentally or on purpose, and may contain viruses. The information contained herein is provided solely for general education and information purposes and therefore should not be considered complete, precise, or current. Many of the matters discussed are subject to detailed rules, regulations, and statutory provisions, which should be referred to for additional detail and are subject to changes that may not be reflected in these documents. No statement contained herein should be construed as a recommendation to buy or sell a security or any other financial instrument or to provide investment advice. Past performance does not guarantee future returns. Securities offered through J. Alden Securities Inc. - Member FINRA/SIPC. Asset management services offered through Alden Capital Management, LLC and Alden Investment Advisors. Regulation Best Interest / Form CRS / Business Continuity Information / and other important information can be accessed through the Alden Investment Group's Investor Information Page.";
const RANKING =
  "Ranking based on data as of 4/23/25. Pine Valley Investments paid no compensation to participate in the survey. ";

const DISCLAIMERS = {
  pvi: BASE,
  "pvi-usa-today": RANKING + BASE,
  "pvi-usa-today-alden": RANKING + ALDEN,
  "pvi-koleda":
    "Koleda Capital LLC is a tax, accounting, and business consulting firm. It is not affiliated with Pine Valley Investments, LLC, but certain members, managers, employees and agents are licensed with Pine Valley Investments, LLC. Investment advisory services provided by Pine Valley Investments, LLC. Any U.S. tax advice contained in the body of this email was not intended or written to be used, and cannot be used, by the recipient for the purpose of avoiding penalties that may be imposed under the Internal Revenue Code or applicable state or local tax law provisions. " + BASE,
  "pvi-alden": ALDEN,
  "pvi-upload": BASE,
  bwa: BASE,
  "bwa-alden": ALDEN,
};

// PVI brand colors: navy text, blue title, gold lines. Gold is never used for text, it is too light on white.
const PVI = { name: "#03213d", title: "#294d6b", text: "#03213d", line: "#c9a96e", side: "2px solid #c9a96e", envelope: "envelope-icon-navy.png" };
const BWA = { name: "#646464", title: "#646464", text: "#1a1a1a", line: "#7a7a79", side: "1px solid #babab9", envelope: "envelope-icon.png" };
const look = (p) => (p.design.startsWith("bwa") ? BWA : PVI);

// If a picture changes, give it a new file name. Emails already sent keep using the old one.
const mark = (size) => img("pvi-logo-mark-navy.png", "Pine Valley Investments", size, size);
const BADGE = img("usa-today-badge.png", "USA Today Best Financial Advisory Firms 2025", 65, 46);
const BWA_LOGO = img("bwa-logo.png", "Braatz Wealth Advisors", 64, 77);

// The whole line is one link with room around it, so it is easy to tap. Short enough for one line on a phone.
const newsletter = (p) => `<a href="https://www.pinevalleyinvestments.com/morning-core" style="display:inline-block;padding:4px 0;color:${look(p).text};text-decoration:none;"><img src="${ASSETS}/${look(p).envelope}" alt="" width="16" height="16" style="vertical-align:middle;border:0;width:16px;height:16px;"> <b>Subscribe to our newsletter |</b> The Morning CORE</a>`;

const DESIGNS = {
  pvi: (p) => standard(p),
  "pvi-usa-today": (p) => layout(p, {
    logo: `${mark(54)}<div style="height:4px;line-height:4px;font-size:1px;">&nbsp;</div>${BADGE}`,
    logoWidth: 65,
    heading: heading(p, 16, 11),
    size: 10,
    lineHeight: 2.1,
    contact: labelled(p, "<br>"),
    divider: false,
  }),
  "pvi-usa-today-alden": (p) => DESIGNS["pvi-usa-today"](p),
  "pvi-koleda": (p) => DESIGNS.pvi(p),
  "pvi-alden": (p) => DESIGNS.pvi(p),
  "pvi-upload": (p) => standard(p, { phoneLabel: "Phone", extra: uploadButton(p) }),
  bwa: (p) => layout(p, {
    logo: BWA_LOGO,
    logoWidth: 64,
    size: 11,
    heading: heading(p, 15, 13),
    contact: [
      [mobile(p), esc(p.office_phone), email(p)].filter(Boolean).join(" &nbsp;|&nbsp; "),
      link(p, "https://www.braatzwealthadvisors.com", "www.braatzwealthadvisors.com"),
      address(p),
      meeting(p) && `<b>Schedule a meeting</b> ${meeting(p)}`,
    ],
  }),
  "bwa-alden": (p) => DESIGNS.bwa(p),
};

function standard(p, { phoneLabel, extra } = {}) {
  return layout(p, {
    logo: mark(64),
    logoWidth: 64,
    size: 10,
    heading: heading(p, 17, 12),
    contact: labelled(p, " &nbsp;|&nbsp; ", phoneLabel),
    extra,
  });
}

function buildSignature(person) {
  const design = Object.hasOwn(DESIGNS, person.design) && DESIGNS[person.design];
  if (!design) throw new Error(`unknown design "${person.design}"`);
  return design(person);
}

// No width on the table: the long disclaimer makes it fill the message, wide or narrow, like the text above it.
// No percentage widths: Safari turns them into the copying screen's pixels, so a phone copy stays phone-width.
// The logo sits in the middle of its column, with 14px on each side.
// Tables and inline styles because classic Outlook for Windows ignores most CSS.
function layout(p, { logo, logoWidth, heading, contact, size = 12, lineHeight = 1.9, divider = true, extra = "" }) {
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:${look(p).text};">
  <tr>
    <td width="${logoWidth + 28}" align="center" style="width:${logoWidth + 28}px;padding:0;text-align:center;vertical-align:top;">
      ${logo}
    </td>
    <td style="padding:0${divider ? " 0 0 14px" : ""};vertical-align:top;${divider ? `border-left:${look(p).side};` : ""}">
      ${heading}
      <div style="font-size:${size}px;color:${look(p).text};padding-top:12px;line-height:${lineHeight};">
        ${contact.filter(Boolean).join("<br>\n        ")}
      </div>
    </td>
  </tr>${extra}
  <tr>
    <td colspan="2" style="padding-top:4px;font-size:${Math.min(size + 1, 12)}px;color:${look(p).text};">
      ${newsletter(p)}
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:12px;"><div style="border-top:1px solid ${look(p).line};height:1px;line-height:1px;font-size:1px;">&nbsp;</div></td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top:4px;font-size:10px;line-height:1.2;color:#7a7a79;text-align:justify;">${esc(DISCLAIMERS[p.design])}</td>
  </tr>
</table>`;
}

// For plain-text messages, which cannot hold a designed signature. Same details, and the same disclaimer word for word.
function buildTextSignature(p) {
  const disclaimer = Object.hasOwn(DISCLAIMERS, p.design) && DISCLAIMERS[p.design];
  if (!disclaimer) throw new Error(`unknown design "${p.design}"`);
  const bwa = p.design.startsWith("bwa");
  return [
    p.display_name,
    p.title,
    firm(p),
    "",
    p.office_phone && `Office ${p.office_phone}`,
    p.show_cell && p.cell_phone && `Mobile ${p.cell_phone}`,
    `Website ${bwa ? "www.braatzwealthadvisors.com" : "www.pinevalleyinvestments.com"}`,
    `Email ${p.email}`,
    `Address ${p.address || MAIN_OFFICE}`,
    isWebAddress(p.meeting_url) && `Schedule a meeting ${p.meeting_url}`,
    p.design === "pvi-upload" && isWebAddress(p.upload_url) && `Securely upload files ${p.upload_url}`,
    "",
    "Subscribe to our newsletter, The Morning CORE: https://www.pinevalleyinvestments.com/morning-core",
    "",
    disclaimer,
  ].filter((line) => line === "" || line).join("\n");
}

function isWebAddress(value) {
  return /^https:\/\//.test(value || "");
}

function firm(p) {
  return p.design.startsWith("bwa") ? "Braatz Wealth Advisors" : "Pine Valley Investments";
}

// The title and the firm each get a line, so a long title does not spill over on a phone.
function heading(p, nameSize, titleSize) {
  const { name, title } = look(p);
  const font = look(p) === PVI ? "font-family:Georgia,'Times New Roman',serif;" : "";
  return `<div style="${font}font-size:${nameSize}px;font-weight:bold;color:${name};line-height:1.3;">${esc(p.display_name)}</div>
      <div style="font-size:${titleSize}px;font-weight:bold;color:${title};line-height:1.4;padding-top:4px;">${esc(p.title)}</div>
      <div style="font-size:${titleSize}px;color:${title};line-height:1.4;">${firm(p)}</div>`;
}

// The upload address comes from the staff list. It is not kept in this public repository.
function uploadButton(p) {
  if (!isWebAddress(p.upload_url)) throw new Error("this design needs an upload link");
  return `
  <tr>
    <td colspan="2" style="padding:14px 0 6px 0;">
      <table cellpadding="0" cellspacing="0" border="0"><tr>
        <td bgcolor="#03213d" style="background-color:#03213d;border-radius:20px;padding:11px 16px;"><a href="${esc(p.upload_url)}" style="font-size:13px;font-weight:bold;color:#ffffff;text-decoration:none;white-space:nowrap;">Click here to securely upload files. &nbsp;&gt;</a></td>
      </tr></table>
    </td>
  </tr>`;
}

function labelled(p, phoneSeparator, phoneLabel = "Office") {
  return [
    [p.office_phone && unbroken(`<b>${phoneLabel}</b> ${esc(p.office_phone)}`), mobile(p) && unbroken(`<b>Mobile</b> ${mobile(p)}`)].filter(Boolean).join(phoneSeparator),
    `<b>Website</b> ${link(p, "https://www.pinevalleyinvestments.com", "www.pinevalleyinvestments.com")}`,
    `<b>Email</b> ${email(p)}`,
    `<b>Address</b> ${address(p)}`,
    meeting(p) && `<b>Schedule a meeting</b> ${meeting(p)}`,
  ];
}

function unbroken(html) {
  return `<span style="white-space:nowrap;">${html}</span>`;
}

// Keeps the state and zip code together when the address runs onto a second line.
function address(p) {
  return esc(p.address || MAIN_OFFICE).replace(/ (\d{5})$/, "&nbsp;$1");
}

function mobile(p) {
  return p.show_cell ? esc(p.cell_phone) : "";
}

function email(p) {
  return link(p, `mailto:${p.email}`, p.email);
}

function meeting(p) {
  return isWebAddress(p.meeting_url) ? link(p, p.meeting_url, p.meeting_url.replace("https://", "")) : "";
}

function link(p, href, text) {
  return `<a href="${esc(href)}" style="color:${look(p).text};text-decoration:none;">${esc(text)}</a>`;
}

function img(file, alt, width, height) {
  return `<img src="${ASSETS}/${file}" alt="${alt}" width="${width}" height="${height}" style="display:block;margin:0 auto;border:0;width:${width}px;height:${height}px;">`;
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

module.exports = { buildSignature, buildTextSignature, DESIGNS, DISCLAIMERS };
