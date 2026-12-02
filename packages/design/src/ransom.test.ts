import { expect, test } from "bun:test";
import { letterStyle, ransomWords } from "./ransom";

test("each letter of a title gets a stable variant, tilt, and delay, and words keep their letters", () => {
  const words = ransomWords("  Rate   limits ");
  expect(words.map((letters) => letters.map((entry) => entry.letter).join(""))).toEqual(["Rate", "limits"]);
  expect(ransomWords("Rate limits")).toEqual(words);
  expect(words[1]?.[0]?.style).toEqual(letterStyle({ code: "l".charCodeAt(0), index: 4 }));
  expect(words.flat().map((entry) => entry.style.delay)).toEqual(
    Array.from({ length: 10 }, (_, index) => `${index * 16}ms`),
  );
});

test("every letter style stays inside the designed ranges", () => {
  for (let code = 32; code < 127; code += 1)
    for (let index = 0; index < 40; index += 1) {
      const style = letterStyle({ code, index });
      expect(style.variant).toBeGreaterThanOrEqual(0);
      expect(style.variant).toBeLessThan(6);
      expect(Math.abs(Number.parseFloat(style.tilt))).toBeLessThanOrEqual(4.8);
      expect(Math.abs(Number.parseFloat(style.lift))).toBeLessThanOrEqual(2);
    }
});
