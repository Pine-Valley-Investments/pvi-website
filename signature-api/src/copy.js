// The page for people on Apple Mail, which cannot run Outlook add-ins: sign in, copy, paste.
import { createStandardPublicClientApplication } from "@azure/msal-browser";
import { inTime, lookupSignature } from "./lookup";

const REQUEST = { scopes: [`api://${__CLIENT_ID__}/access_as_user`] };
const el = (id) => document.getElementById(id);
const say = (text) => { el("status").textContent = text; };

function askToSignIn(app) {
  say("");
  el("signin").hidden = false;
  el("signin").onclick = () => app.acquireTokenRedirect({ ...REQUEST, prompt: "select_account" });
}

async function start() {
  const app = await createStandardPublicClientApplication({
    auth: {
      clientId: __CLIENT_ID__,
      authority: `https://login.microsoftonline.com/${__TENANT_ID__}`,
      redirectUri: `${__ORIGIN__}/`,
    },
  });
  const returned = await app.handleRedirectPromise();
  let token = returned && returned.accessToken;
  if (!token) {
    const account = app.getAllAccounts()[0];
    if (!account) return askToSignIn(app);
    try {
      token = (await inTime(app.acquireTokenSilent({ ...REQUEST, account }), "Sign-in")).accessToken;
    } catch (err) {
      // Safari can block the silent renewal in several ways. Signing in again fixes all of them.
      return askToSignIn(app);
    }
  }

  el("signature").innerHTML = (await lookupSignature("/api/signature?from=page&on=browser", token)).html;
  el("ready").hidden = false;
  say("");
}

// Copies what is on screen, the way a person would select and copy it. Mail keeps the layout and pictures this way.
// It is laid out wide while copying, because Safari drops the space where a line wraps on a phone.
function copySignature() {
  el("signature").style.width = "760px";
  const range = document.createRange();
  range.selectNodeContents(el("signature"));
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  const copied = document.execCommand("copy");
  el("signature").style.width = "";
  if (copied) selection.removeAllRanges();
  say(copied ? "Copied. Now paste it into your mail settings." : "Your browser blocked the copy. The signature is selected, so copy it yourself.");
}

el("copy").onclick = copySignature;
start().catch((err) => {
  console.log(err);
  say(err.notListed ? "You are not on the signature list yet. Contact PVI marketing." : "Could not load your signature. Reload the page, then contact PVI marketing.");
});
