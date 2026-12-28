import { fetchSignature, insertSignature } from "./signature";

/* global Office */
Office.onReady(() => {
  const preview = document.getElementById("preview");
  const button = document.getElementById("insert");
  const status = document.getElementById("status");
  let signature;
  const explain = (err, otherwise) => (err && err.notListed ? "You are not on the signature list. Contact PVI marketing." : otherwise);

  async function load() {
    signature = await fetchSignature({ allowPrompt: true });
    preview.innerHTML = signature.html;
  }

  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "";
    try {
      if (!signature) await load();
      await insertSignature(signature);
      status.textContent = "Signature added.";
    } catch (err) {
      console.log(err);
      status.textContent = explain(err, "Could not add your signature. Try again, then contact PVI marketing.");
    } finally {
      button.disabled = false;
    }
  });

  load().catch((err) => {
    console.log(err);
    preview.textContent = explain(err, "Could not load your signature.");
  });
});
