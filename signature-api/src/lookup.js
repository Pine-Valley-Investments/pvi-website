// Fetches the finished signature as { html, text }. Shared by the add-in and the copy page.
const LIMIT_MS = 10000;

// Nothing may wait forever: a stuck call would hold up the message being written.
export function inTime(promise, what) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} took too long`)), LIMIT_MS);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); }
    );
  });
}

async function ask(url, token) {
  const resp = await inTime(fetch(url, { headers: { Authorization: `Bearer ${token}` } }), "Signature lookup");
  if (resp.status === 404) throw Object.assign(new Error("Not on the signature list"), { notListed: true });
  if (!resp.ok) throw new Error(`Signature lookup returned ${resp.status}`);
  return inTime(resp.json(), "Signature lookup");
}

// Tries twice, so one dropped connection does not cost someone their signature.
export async function lookupSignature(url, token) {
  try {
    return await ask(url, token);
  } catch (err) {
    if (err.notListed) throw err;
    return ask(url, token);
  }
}
