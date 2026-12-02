import { expect, test } from "bun:test";
import path from "node:path";
import { cutoutPalette, cutoutTokenCss } from "./tokens";

test("every palette colour appears in the library stylesheet, so generated copies match the product", async () => {
  const css = (await Bun.file(path.join(import.meta.dir, "../css/base.css")).text()).toLowerCase();
  for (const value of Object.values(cutoutPalette)) expect(css).toContain(value);
});

test("the token block names each colour and font as a cutout variable", () => {
  const css = cutoutTokenCss(":root");
  expect(css).toContain("--cutout-violet-deep: #4b2fb0;");
  expect(css).toContain("--cutout-font-display:");
  expect(css.startsWith(":root {")).toBe(true);
});
