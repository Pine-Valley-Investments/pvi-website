// Runs by itself when someone starts a new message, reply or forward.
import { fetchSignature, insertSignature, noteStart } from "./signature";

/* global Office */
Office.onReady();

async function onNewMessageCompose(event) {
  noteStart();
  try {
    await insertSignature(await fetchSignature({ allowPrompt: false }));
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
