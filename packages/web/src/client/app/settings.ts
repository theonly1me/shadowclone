import { initializeLearningModels } from "../models";
import { slot } from "../projectWidgets";
import { initializeVoice } from "../voice";
import { escapeHtml } from "./html";
import { settingsLink } from "./route";
import { settingsSections } from "./settingsSections";

export function renderSettings(sectionId: string): void {
  const [first] = settingsSections;
  const current = settingsSections.find((section) => section.id === sectionId) ?? first;
  if (!current) return;
  document.title = "Settings · shadowclone";
  slot("nav-settings").setAttribute("aria-current", "page");
  const nav = settingsSections
    .map(
      (section) =>
        `<a href="${settingsLink(section.id)}"${section.id === current.id ? ' aria-current="page"' : ""}>${escapeHtml(section.label)}</a>`,
    )
    .join("");
  const container = slot("settings");
  container.hidden = false;
  container.innerHTML = `<div class="intro"><h1>Settings</h1><p class="muted">Your agents set all of this up for you. Come here to see what they did or to change it.</p></div><div class="settings-grid"><nav class="settings-nav" aria-label="Settings">${nav}</nav><div class="settings-body"><h2>${escapeHtml(current.label)}</h2><p class="lead">${escapeHtml(current.lead)}</p>${current.body}</div></div>`;
  if (current.id === "learning") {
    initializeLearningModels();
    initializeVoice({ mount: slot("voice-slot") });
  }
}
