import { mountSky } from "../js/sky.js";

const namespace = "http://www.w3.org/2000/svg";

function markRoot() {
  const root = document.querySelector(".map-node-root");
  if (!root || root.querySelector("image")) return;
  const image = document.createElementNS(namespace, "image");
  for (const [name, value] of Object.entries({ href: "/favicon.svg", x: "-16", y: "-16", width: "32", height: "32", class: "map-node-mark" })) {
    image.setAttribute(name, value);
  }
  root.querySelector("circle")?.after(image);
}

mountSky();
markRoot();
new MutationObserver(markRoot).observe(document.body, { childList: true, subtree: true });
