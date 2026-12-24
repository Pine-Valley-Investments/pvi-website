import { fetchSignature, insertSignature } from "./signature";

/* global Office */
Office.onReady(() => {
  const preview = document.getElementById("preview");
  const button = document.getElementById("insert");
  const status = document.getElementById("status");
  let html;

  async function load() {
    html = await fetchSignature({ allowPrompt: true });
    preview.innerHTML = html;
  }

  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "";
    try {
      if (!html) await load();
      await insertSignature(html);
      status.textContent = "Signature added.";
    } catch (err) {
      console.log(err);
      status.textContent = "Could not add your signature. Try again, then contact IT.";
    } finally {
      button.disabled = false;
    }
  });

  load().catch((err) => {
    console.log(err);
    preview.textContent = "Could not load your signature.";
  });
});
