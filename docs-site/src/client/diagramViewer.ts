export type DiagramSize = { readonly width: number; readonly height: number };

export type DiagramView = { readonly source: string; readonly size: DiagramSize | null };

const fullSizeLabel = "Full size";
const fitLabel = "Fit to screen";

function viewerButton(label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "diagram-viewer-button";
  button.textContent = label;
  return button;
}

function panWithMouse(canvas: HTMLElement): void {
  let origin: { readonly x: number; readonly y: number; readonly left: number; readonly top: number } | null = null;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    event.preventDefault();
    origin = { x: event.clientX, y: event.clientY, left: canvas.scrollLeft, top: canvas.scrollTop };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!origin) return;
    canvas.scrollLeft = origin.left - (event.clientX - origin.x);
    canvas.scrollTop = origin.top - (event.clientY - origin.y);
  });
  const stopPanning = (): void => {
    origin = null;
  };
  canvas.addEventListener("pointerup", stopPanning);
  canvas.addEventListener("pointercancel", stopPanning);
}

export function createDiagramViewer(): (view: DiagramView) => void {
  const dialog = document.createElement("dialog");
  dialog.className = "diagram-viewer";
  dialog.setAttribute("aria-label", "Diagram at full size");
  const fit = viewerButton(fitLabel);
  const close = viewerButton("Close");
  const bar = document.createElement("div");
  bar.className = "diagram-viewer-bar";
  bar.append(fit, close);
  const canvas = document.createElement("div");
  canvas.className = "diagram-viewer-canvas";
  dialog.append(bar, canvas);
  document.body.append(dialog);
  panWithMouse(canvas);

  fit.addEventListener("click", () => {
    const isFitted = dialog.toggleAttribute("data-fit");
    fit.textContent = isFitted ? fullSizeLabel : fitLabel;
  });
  close.addEventListener("click", () => dialog.close());

  return (view) => {
    const image = document.createElement("img");
    image.src = view.source;
    image.alt = "Diagram";
    image.draggable = false;
    if (view.size) {
      image.width = view.size.width;
      image.height = view.size.height;
    }
    canvas.replaceChildren(image);
    dialog.removeAttribute("data-fit");
    fit.textContent = fitLabel;
    dialog.showModal();
    canvas.scrollTo({ left: 0, top: 0 });
  };
}
