// Runs by itself when someone starts a new message, reply or forward.
import { fetchSignature, insertSignature, noteStart, setSignature } from "./signature";

/* global Office */
Office.onReady();

// While another signature tool is still installed, it adds its own a moment after ours and replaces it.
// Putting ours back at 2 and 5 seconds settles that. Delete this once the other tool is gone.
const PUT_BACK_AFTER_MS = [2000, 3000];

async function putBack(signature, kind) {
  try {
    for (const ms of PUT_BACK_AFTER_MS) {
      await new Promise((resolve) => setTimeout(resolve, ms));
      await setSignature(signature, kind);
    }
  } catch (err) {
    // Ours went in once already, or the message was closed or sent. Nothing to tell the person.
    console.log("PVI signature not put back: " + (err && err.message));
  }
}

async function onNewMessageCompose(event) {
  noteStart();
  try {
    const signature = await fetchSignature({ allowPrompt: false });
    const kind = await insertSignature(signature);
    await putBack(signature, kind);
  } catch (err) {
    console.log("PVI signature not added: " + (err && err.message));
    if (err && err.notListed) return; // Set to "No signature", or left. No note on every message.
    try {
      Office.context.mailbox.item.notificationMessages.addAsync("pvi_signature", {
        type: "informationalMessage",
        message: "Your PVI signature was not added. Open PVI Signature in the toolbar to add it.",
        icon: "Icon.16x16",
        persistent: false,
      });
    } catch (_) {
      // Nothing more to do. The message can still be sent.
    }
  } finally {
    event.completed();
  }
}

Office.actions.associate("onNewMessageCompose", onNewMessageCompose);
