import { live, replies } from "./data/live.js";
import { composer, recordHistory } from "./state.js";
import { showToast } from "./toast.js";

function currentProject() {
  return window.location.hash.split("/")[2] ?? "kitebird";
}

function pickRecipient(target) {
  composer.recipient = target.dataset.name ?? null;
}

function sendMessage(target) {
  const field = document.querySelector("[data-composer]");
  const text = field instanceof HTMLTextAreaElement ? field.value.trim() : "";
  const name = target.dataset.name ?? "";
  const projectLive = live[currentProject()];
  if (!text || !projectLive) {
    showToast("Type a message first.");
    return;
  }
  projectLive.messages.push({ from: "You", to: name, when: "Just now", text });
  recordHistory(`You sent a message to ${name}.`);
  showToast(`Delivered to ${name}. It reads your message at its next step.`);
  window.setTimeout(() => {
    projectLive.messages.push({ from: name === "Everyone" ? "Claude Code" : name, to: "You", when: "Just now", text: replies[name] ?? "Got it." });
    window.dispatchEvent(new Event("prototype-refresh"));
  }, 1400);
}

export const liveActions = { "pick-recipient": pickRecipient, "send-message": sendMessage };
