# PVI email signatures

An Outlook add-in that puts each person's Pine Valley Investments signature on new messages, replies and forwards, plus the lookup it uses. Deployed as its own Vercel project with this folder as the root. It is separate from the public website.

## How it works

1. Someone starts a message. Outlook runs `launchevent.js`.
2. The add-in gets a Microsoft sign-in token for that person (nested app authentication, which works on Windows, Mac, web, iPhone and Android).
3. `/api/signature` checks the token: signed by Microsoft, PVI tenant, this app, right permission. The email comes from the token, so nobody can ask for someone else's signature.
4. It reads that one person from `staff_directory` and returns the finished signature.

A plain-text message, such as a reply to a plain-text email, cannot hold the design. It gets a text version with the same details and disclaimer.

If anything fails or takes too long, nothing is inserted, Outlook shows a short note and the message can still be sent. Someone who is not on the list, or is set to "No signature", gets no signature and no note.

### Apple Mail

Apple Mail cannot run Outlook add-ins. Those people open `https://<this project's domain>/`, sign in with their PVI account, copy their signature and paste it into Mail's settings. The page uses the same sign-in check and lookup as the add-in. A pasted signature does not update by itself, so when someone's details or the disclaimer change, they must copy it again.

| Where people write email | How the signature gets there |
|---|---|
| Outlook on Windows, Mac, iPhone, Android or in a browser | By itself |
| Apple Mail on Mac, iPhone or iPad | Copied once from the page |
| Other Android mail apps | Not supported. Use the Outlook app |

## Settings (Vercel, Production)

| Name | What it is | Secret? |
|---|---|---|
| `ADDIN_ORIGIN` | This project's web address, no trailing slash | No |
| `AZURE_TENANT_ID` | PVI's Microsoft tenant ID | No |
| `AZURE_CLIENT_ID` | ID of the "PVI Email Signature Add-in" app registration | No |
| `SUPABASE_URL` | Marketing database address | No |
| `SUPABASE_PUBLISHABLE_KEY` | Marketing database public key | No |
| `SIGNATURE_LOOKUP_KEY` | From Supabase Vault, `signature_lookup_key` | **Yes** |

Do not use the Supabase service role key here. The lookup key can only return one person's signature details.

Vercel login protection must be off for the production address, or Outlook cannot load the add-in.

## Microsoft app registration

- Accounts in this organization only.
- Redirect URI, type Single-page application: `brk-multihub://<this project's domain>` for the add-in, and `https://<this project's domain>/` for the Apple Mail page.
- Expose an API: Application ID URI `api://<client id>`, scope `access_as_user`.
- Manifest: `requestedAccessTokenVersion` set to `2`.
- API permissions: add `access_as_user` and grant admin consent, so nobody gets a prompt.

## Everyday changes

- People: edit the staff spreadsheet (PVI Marketing SharePoint). A daily job passes its rows to the database function `sync_staff_signatures`, which copies them into `staff_directory`. A row with a problem is reported and keeps its last good values. Nobody is ever deleted.
- Cell numbers show for everyone who has one in the spreadsheet. A blank office phone means the main line.
- Someone leaving: fill in their last day. They get no signature from the next day (US Eastern), even if something else in their row has a problem.
- The spreadsheet's first column, "Setup status", is only for tracking who is set up. The daily job ignores it.
- Designs: `pvi` (standard), `pvi-usa-today` (with badge), `pvi-usa-today-alden`, `pvi-koleda`, `pvi-alden`, `pvi-upload` (secure upload button), `bwa` (Braatz Wealth Advisors) and `bwa-alden`. To add one, add it and its disclaimer in `lib/designs.js`, then its spreadsheet name in `sync_staff_signatures`.
- The upload button's address comes from the spreadsheet. Keep it out of this public repository.
- Compliance approves any change to the disclaimer, the badge or the ranking date first.
- The images live in `/email-assets` on the website. Old emails keep pointing at them, so do not delete or rename them.

## Build and test

`npm test` runs the checks. `npm run build` writes the add-in to `public/`. The file to upload in the Microsoft 365 admin center is `https://<this project's domain>/manifest.xml`.
