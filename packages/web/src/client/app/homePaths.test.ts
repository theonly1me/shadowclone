import { expect, test } from "bun:test";
import { withHomeShortened } from "./homePaths";

test("a context path under a macOS, Linux, or Windows home starts with ~", () => {
  expect(withHomeShortened("/Users/sam/.shadowclone/projects/a1/context")).toBe("~/.shadowclone/projects/a1/context");
  expect(withHomeShortened("/home/sam/work/shop")).toBe("~/work/shop");
  expect(withHomeShortened("C:\\Users\\sam\\shop")).toBe("~\\shop");
});

test("every home path in a note is shortened, and other paths stay as they are", () => {
  expect(withHomeShortened('The context is in /Users/sam/.shadowclone/c.\nThe code is in /srv/shop and /Users/sam/shop.')).toBe(
    "The context is in ~/.shadowclone/c.\nThe code is in /srv/shop and ~/shop.",
  );
  expect(withHomeShortened("/Users/sam")).toBe("~");
  expect(withHomeShortened("/var/Users/sam/shop")).toBe("/var/Users/sam/shop");
});
