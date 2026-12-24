// Shared by the automatic insert and the side panel.
import { createNestablePublicClientApplication } from "@azure/msal-browser";

/* global Office */
const REQUEST = { scopes: [`api://${__CLIENT_ID__}/access_as_user`] };
let app;

async function getToken(allowPrompt) {
  app = app || (await createNestablePublicClientApplication({
    auth: { clientId: __CLIENT_ID__, authority: `https://login.microsoftonline.com/${__TENANT_ID__}` },
  }));
  try {
    return (await app.acquireTokenSilent(REQUEST)).accessToken;
  } catch (err) {
    if (!allowPrompt) throw err;
    return (await app.acquireTokenPopup(REQUEST)).accessToken;
  }
}

export async function fetchSignature({ allowPrompt }) {
  const token = await getToken(allowPrompt);
  const resp = await fetch(`${__ORIGIN__}/api/signature`, { headers: { Authorization: `Bearer ${token}` } });
  if (!resp.ok) throw new Error(`Signature lookup returned ${resp.status}`);
  return (await resp.json()).html;
}

function call(target, method, ...args) {
  return new Promise((resolve, reject) =>
    target[method](...args, (r) => (r.status === Office.AsyncResultStatus.Failed ? reject(r.error) : resolve(r.value)))
  );
}

// Replaces any signature already in the message, so nobody ends up with two.
export async function insertSignature(html) {
  const item = Office.context.mailbox.item;
  await call(item.body, "setSignatureAsync", html, { coercionType: Office.CoercionType.Html });
  try {
    // Turns off the person's own Outlook signature. Not fatal if a version of Outlook refuses.
    await call(item, "disableClientSignatureAsync");
  } catch (err) {
    console.log("Could not turn off the Outlook signature: " + (err && err.message));
  }
}
