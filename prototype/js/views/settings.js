import { shell } from "./parts.js";
import { learningSection } from "./settingsLearning.js";
import { agentsSection, clonesSection, historySection, phoneSection, privacySection } from "./settingsSections.js";

const sections = [
  { id: "agents", label: "Agents", title: "Your agents", render: agentsSection },
  { id: "learning", label: "Learning", title: "Learning", render: learningSection },
  { id: "clones", label: "Clones", title: "Clones", render: clonesSection },
  { id: "phone", label: "Phone", title: "Phone access", render: phoneSection },
  { id: "privacy", label: "Privacy", title: "Privacy", render: privacySection },
  { id: "history", label: "History", title: "History", render: historySection },
];

export function renderSettings({ sectionId }) {
  const current = sections.find((section) => section.id === sectionId) ?? sections[0];
  const nav = sections
    .map((section) => `<a href="#/settings/${section.id}"${section.id === current.id ? ' aria-current="page"' : ""}>${section.label}</a>`)
    .join("");
  return shell({
    section: "settings",
    body: `
      <section class="intro">
        <h1>Settings</h1>
        <p class="muted">Your agents set all of this up for you. Come here to see what they did or to change it.</p>
      </section>
      <div class="settings-grid">
        <nav class="settings-nav">${nav}</nav>
        <div class="settings-body"><h2>${current.title}</h2>${current.render()}</div>
      </div>`,
  });
}
