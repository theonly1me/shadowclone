import { docActions } from "./docActions.js";
import { liveActions } from "./liveActions.js";
import { learning } from "./data/learning.js";
import { privacy } from "./data/settings.js";
import { copied, recordHistory, resolved } from "./state.js";
import { showToast } from "./toast.js";

function noop() {}

function answerQuestion(target) {
  const id = target.dataset.item;
  if (!id) return;
  resolved.add(id);
  showToast(`Sent "${target.dataset.answer}" to your clone. It continues now.`);
}

function toggleRule(target) {
  const id = target.dataset.rule;
  if (id === "voice-consent") {
    learning.voice.consent = !learning.voice.consent;
    showToast(learning.voice.consent ? "Shadowclone reads your GitHub writing again." : "Shadowclone stops reading your GitHub writing and deletes the description.");
    return;
  }
  const privacyIndex = Number(id?.replace("privacy-", ""));
  const entry = privacy[privacyIndex];
  if (!entry) return;
  entry.on = !entry.on;
  showToast(`${entry.source}: ${entry.on ? "shadowclone may read them" : "shadowclone stops reading them"}.`);
}

function readFolder(target) {
  const folder = learning.folders.find((entry) => entry.path === target.dataset.path);
  if (!folder) return;
  folder.read = true;
  folder.detail = folder.detail.replace("Not read yet.", "Added to your skill tree.");
  recordHistory(`Let shadowclone read ${folder.path}.`);
  showToast(`Shadowclone reads ${folder.path}. Its skills appear in the skill tree.`);
}

function copyText(target) {
  const text = target.dataset.text ?? "";
  navigator.clipboard.writeText(text).catch(noop);
  copied.text = text;
  showToast(target.dataset.toast ?? "Copied. Paste it into any agent.");
  window.setTimeout(() => {
    if (copied.text !== text) return;
    copied.text = null;
    window.dispatchEvent(new Event("prototype-refresh"));
  }, 1600);
}

function note(target) {
  showToast(target.dataset.note ?? "");
}

export const actions = {
  ...docActions,
  ...liveActions,
  "answer-question": answerQuestion,
  "toggle-rule": toggleRule,
  "read-folder": readFolder,
  "copy-text": copyText,
  note,
};
