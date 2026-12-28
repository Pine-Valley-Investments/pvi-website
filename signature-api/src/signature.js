// Shared by the automatic insert and the side panel.
import { createNestablePublicClientApplication } from "@azure/msal-browser";
import { inTime, lookupSignature } from "./lookup";

/* global Office */
const REQUEST = { scopes: [`api://${__CLIENT_ID__}/access_as_user`] };
let app;

async function getToken(allowPrompt) {
  app = app || (await inTime(createNestablePublicClientApplication({
    auth: { clientId: __CLIENT_ID__, authority: `https://login.microsoftonline.com/${__TENANT_ID__}` },
  }), "Sign-in"));
  try {
    return (await inTime(app.acquireTokenSilent(REQUEST), "Sign-in")).accessToken;
  } catch (err) {
    if (!allowPrompt) throw err;
    return (await app.acquireTokenPopup(REQUEST)).accessToken;
  }
}

// Tells the server which part of the add-in is asking and in which Outlook, so a missed run can be traced. No personal details.
function address(from) {
  const { platform } = (Office.context && Office.context.diagnostics) || {};
  return `${__ORIGIN__}/api/signature?from=${from}&on=${platform || "unknown"}`;
}

// Records that Outlook started the automatic insert. Never waited on, and a failure does not matter.
export function noteStart() {
  try {
    fetch(address("auto-start")).catch(() => {});
  } catch (_) {
    // The signature matters more than the record.
  }
}

export async function fetchSignature({ allowPrompt }) {
  const token = await getToken(allowPrompt);
  return lookupSignature(address(allowPrompt ? "panel" : "auto"), token);
}

function call(target, method, ...args) {
  return inTime(new Promise((resolve, reject) =>
    target[method](...args, (r) => (r.status === Office.AsyncResultStatus.Failed ? reject(r.error) : resolve(r.value)))
  ), method);
}

// Replaces any signature already in the message, so nobody ends up with two. `kind` is "html" or "text".
export function setSignature(signature, kind) {
  const coercionType = kind === "text" ? Office.CoercionType.Text : Office.CoercionType.Html;
  return call(Office.context.mailbox.item.body, "setSignatureAsync", signature[kind], { coercionType });
}

// Resolves to the kind that went in. Outlook refuses a designed signature in a plain-text message,
// such as a reply to a plain-text email, so that one gets the text version.
export async function insertSignature(signature) {
  let kind = "html";
  try {
    await setSignature(signature, kind);
  } catch (err) {
    console.log("Designed signature refused, using the text version: " + (err && err.message));
    kind = "text";
    await setSignature(signature, kind);
  }
  try {
    // Turns off the person's own Outlook signature. Not fatal if a version of Outlook refuses.
    await call(Office.context.mailbox.item, "disableClientSignatureAsync");
  } catch (err) {
    console.log("Could not turn off the Outlook signature: " + (err && err.message));
  }
  return kind;
}
