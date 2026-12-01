export type ProjectView = "overview" | "plans" | "board" | "sessions" | "knowledge";
export type Route =
  | { readonly kind: "home" }
  | { readonly kind: "project"; readonly id: string; readonly view: ProjectView }
  | {
      readonly kind: "plan";
      readonly id: string;
      readonly file: string;
      readonly tab: "you" | "agent";
    }
  | { readonly kind: "settings"; readonly section: string };

const views: readonly ProjectView[] = ["overview", "plans", "board", "sessions", "knowledge"];

function isView(value: string | null): value is ProjectView {
  return views.some((view) => view === value);
}

export function currentRoute(search: string): Route {
  const parameters = new URLSearchParams(search);
  const settings = parameters.get("settings");
  if (settings) return { kind: "settings", section: settings };
  const id = parameters.get("id");
  if (!id) return { kind: "home" };
  const file = parameters.get("plan");
  if (file)
    return { kind: "plan", id, file, tab: parameters.get("tab") === "agent" ? "agent" : "you" };
  const view = parameters.get("view");
  return {
    kind: "project",
    id,
    view: isView(view) ? view : parameters.get("thread") ? "sessions" : "overview",
  };
}

export function projectLink(options: { readonly id: string; readonly view?: ProjectView }): string {
  return `/projects?${new URLSearchParams(options.view ? { id: options.id, view: options.view } : { id: options.id })}`;
}

export function planLink(options: {
  readonly id: string;
  readonly file: string;
  readonly tab?: "you" | "agent";
}): string {
  return `/projects?${new URLSearchParams({ id: options.id, plan: options.file, tab: options.tab ?? "you" })}`;
}

export function settingsLink(section: string): string {
  return `/projects?${new URLSearchParams({ settings: section })}`;
}
