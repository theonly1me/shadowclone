import "./zodWithoutEval";
import { watchHeadings, watchSelects } from "@shadowclone/design/browser";
import "./cutoutProduct.css";
import "./decisionForm.css";
import { bindCopyButtons } from "./app/html";
import { renderHome } from "./app/home";
import { renderPlan } from "./app/plan";
import { renderProject } from "./app/project";
import { currentRoute } from "./app/route";
import { renderSettings } from "./app/settings";
import { startLive } from "./live";
import { showError, slot } from "./projectWidgets";

async function show(): Promise<void> {
  const route = currentRoute(location.search);
  bindCopyButtons(document.body);
  if (route.kind !== "settings") slot("nav-projects").setAttribute("aria-current", "page");
  if (route.kind === "home") return renderHome();
  if (route.kind === "project") return renderProject({ id: route.id, view: route.view, startLive });
  if (route.kind === "plan") return renderPlan(route);
  renderSettings(route.section);
}

show().catch(showError);

watchHeadings();
watchSelects();
