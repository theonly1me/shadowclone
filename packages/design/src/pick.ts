type Pick = {
  readonly select: HTMLSelectElement;
  readonly trigger: HTMLButtonElement;
  readonly menu: HTMLUListElement;
  readonly value: HTMLSpanElement;
};

const skinned = new WeakMap<HTMLSelectElement, Pick>();
let openPick: Pick | null = null;

function labelOf(select: HTMLSelectElement): string {
  return select.selectedOptions[0]?.textContent?.trim() ?? "";
}

function sync(pick: Pick): void {
  const label = labelOf(pick.select);
  if (pick.value.textContent !== label) pick.value.textContent = label;
  pick.menu.querySelectorAll("[role=option]").forEach((item, index) => {
    item.setAttribute("aria-selected", String(index === pick.select.selectedIndex));
  });
}

function close(pick: Pick | null): void {
  if (!pick) return;
  pick.trigger.setAttribute("aria-expanded", "false");
  pick.menu.hidden = true;
  if (openPick === pick) openPick = null;
}

function choose(options: { readonly pick: Pick; readonly index: number }): void {
  const { pick, index } = options;
  if (pick.select.selectedIndex !== index) {
    pick.select.selectedIndex = index;
    pick.select.dispatchEvent(new Event("input", { bubbles: true }));
    pick.select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  sync(pick);
  close(pick);
  pick.trigger.focus();
}

function open(pick: Pick): void {
  if (openPick && openPick !== pick) close(openPick);
  pick.menu.replaceChildren(
    ...[...pick.select.options].map((option, index) => {
      const item = document.createElement("li");
      item.setAttribute("role", "option");
      item.tabIndex = -1;
      item.textContent = option.textContent ?? "";
      item.setAttribute("aria-selected", String(index === pick.select.selectedIndex));
      if (option.disabled) item.setAttribute("aria-disabled", "true");
      item.addEventListener("click", () => {
        if (!option.disabled) choose({ pick, index });
      });
      return item;
    }),
  );
  pick.menu.hidden = false;
  pick.trigger.setAttribute("aria-expanded", "true");
  openPick = pick;
  const current = pick.menu.children[pick.select.selectedIndex];
  if (current instanceof HTMLElement) current.focus();
}

function move(options: { readonly pick: Pick; readonly step: number }): void {
  const items = [...options.pick.menu.querySelectorAll<HTMLElement>("[role=option]:not([aria-disabled])")];
  const index = items.findIndex((item) => item === document.activeElement);
  items[(index + options.step + items.length) % items.length]?.focus();
}

function element<Tag extends keyof HTMLElementTagNameMap>(options: { readonly tag: Tag; readonly className: string }) {
  const node = document.createElement(options.tag);
  node.className = options.className;
  return node;
}

function bindKeys(pick: Pick): void {
  pick.trigger.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
    event.preventDefault();
    open(pick);
  });
  pick.menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" || event.key === "Tab") {
      close(pick);
      if (event.key === "Escape") pick.trigger.focus();
      return;
    }
    if (event.key === "ArrowDown") move({ pick, step: 1 });
    else if (event.key === "ArrowUp") move({ pick, step: -1 });
    else if (event.key === "Enter" || event.key === " ") {
      const index = [...pick.menu.children].findIndex((item) => item === document.activeElement);
      if (index >= 0) choose({ pick, index });
    } else return;
    event.preventDefault();
  });
}

function skin(select: HTMLSelectElement): void {
  if (skinned.has(select) || select.multiple || select.classList.contains("is-skinned")) return;
  const wrap = element({ tag: "span", className: "pick" });
  const trigger = element({ tag: "button", className: "pick-trigger" });
  trigger.type = "button";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  const label = select.labels?.[0]?.childNodes[0]?.textContent?.trim() || select.getAttribute("aria-label") || "";
  if (label) trigger.setAttribute("aria-label", label);
  const value = element({ tag: "span", className: "pick-value" });
  const caret = element({ tag: "span", className: "pick-caret" });
  caret.setAttribute("aria-hidden", "true");
  trigger.append(value, caret);
  const menu = element({ tag: "ul", className: "pick-menu" });
  menu.setAttribute("role", "listbox");
  menu.hidden = true;
  wrap.append(trigger, menu);
  select.classList.add("is-skinned");
  select.after(wrap);
  const pick = { select, trigger, menu, value };
  skinned.set(select, pick);
  sync(pick);
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    if (menu.hidden) open(pick);
    else close(pick);
  });
  bindKeys(pick);
  select.addEventListener("change", () => sync(pick));
}

export function skinSelects(root: ParentNode = document): void {
  root.querySelectorAll("select").forEach(skin);
  root.querySelectorAll("select.is-skinned").forEach((select) => {
    const pick = select instanceof HTMLSelectElement ? skinned.get(select) : undefined;
    if (pick) sync(pick);
  });
}

export function watchSelects(): void {
  skinSelects();
  new MutationObserver(() => skinSelects()).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", (event) => {
    if (openPick && event.target instanceof Node && !openPick.trigger.parentElement?.contains(event.target)) close(openPick);
  });
}
