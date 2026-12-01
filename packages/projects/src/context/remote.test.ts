import { expect, test } from "bun:test";
import { normalizeRemote } from "./remote";

test("each remote form of one repository maps to the same link", () => {
  const forms = [
    "git@github.com:Example/Shop.git",
    "https://github.com/example/shop",
    "https://user:secret@github.com/Example/Shop.git/",
    "ssh://git@github.com/example/shop.git",
    "github.com/Example/Shop",
  ];
  expect(forms.map(normalizeRemote)).toEqual(Array(forms.length).fill("github.com/example/shop"));
});

test("a remote without an owner and a repository gives no link", () => {
  expect(normalizeRemote("")).toBeNull();
  expect(normalizeRemote("/srv/git/shop")).toBeNull();
  expect(normalizeRemote("file:///srv/git/shop")).toBeNull();
  expect(normalizeRemote("https://github.com/shop")).toBeNull();
});
