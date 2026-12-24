# PVI Email Signature API

Serverless API that serves personalized Pine Valley Investments email signatures
for the Outlook add-in. Authenticates requests via Microsoft Office SSO tokens.

## Security

- Requires a valid Azure AD v2.0 token from the PVI tenant
- Token email must match the requested email
- Staff data read via Supabase service_role key (Production env var only)
- No data returned to unauthenticated or non-PVI requests

## Environment Variables (Vercel, Production only)

- `SUPABASE_URL` — pvi-marketing-dashboard project URL
- `SUPABASE_SERVICE_ROLE_KEY` — service role key (never in code)
- `AZURE_TENANT_ID` — PVI's Azure AD tenant ID
- `AZURE_CLIENT_ID` — The add-in's Azure AD app registration client ID
