import { actions } from "./actions.js";
import { saveBlock, saveSource } from "./docActions.js";
import { learning } from "./data/learning.js";
import { mountSky } from "./sky.js";
import { showToast } from "./toast.js";
import { editor } from "./state.js";
import { renderHome } from "./views/home.js";
import { renderPlan } from "./views/plan.js";
import { renderProject } from "./views/project.js";
import { renderSettings } from "./views/settings.js";

const app = document.querySelector("#app");
let lastRoute = "";

function renderRoute() {
  const [, view, first, second] = window.location.hash.replace(/^#/, "").split("/");
  if (view === "project") return renderProject({ projectId: first, view: second });
  if (view === "plan") return renderPlan({ tab: second === "agent" ? "agent" : "you" });
  if (view === "settings") return renderSettings({ sectionId: first });
  return renderHome();
}

function focusEditor() {
  const field = app?.querySelector("textarea[autofocus]");
  if (!(field instanceof HTMLTextAreaElement)) return;
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

function render({ keepScroll }) {
  if (!app) return;
  const scroll = window.scrollY;
  app.innerHTML = renderRoute();
  window.scrollTo({ top: keepScroll ? scroll : 0 });
  focusEditor();
}

window.addEventListener("hashchange", () => {
  const route = window.location.hash;
  editor.docId = null;
  editor.sourceDocId = null;
  render({ keepScroll: route === lastRoute });
  lastRoute = route;
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const target = event.target.closest("[data-action]");
  if (!(target instanceof HTMLElement)) return;
  const action = target.dataset.action;
  if (!action || !Object.hasOwn(actions, action)) return;
  actions[action](target);
  render({ keepScroll: true });
});

document.addEventListener("focusout", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLTextAreaElement)) return;
  const docId = field.dataset.doc ?? "";
  if (field.hasAttribute("data-source-editor")) {
    saveSource({ docId, text: field.value });
    return;
  }
  if (!field.hasAttribute("data-block-editor")) return;
  if (saveBlock({ docId, blockIndex: Number(field.dataset.block), text: field.value })) window.setTimeout(() => render({ keepScroll: true }));
});

document.addEventListener("change", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLSelectElement) || field.dataset.setting !== "model") return;
  learning.model = field.value;
  showToast(`Shadowclone now learns with ${field.selectedOptions[0]?.textContent ?? "this model"}.`);
});

window.addEventListener("prototype-refresh", () => render({ keepScroll: true }));

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !(event.target instanceof HTMLTextAreaElement)) return;
  event.target.blur();
});

mountSky();
lastRoute = window.location.hash;
render({ keepScroll: false });
