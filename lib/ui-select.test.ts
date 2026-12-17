import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("closed-won select icons stay 16px inside chart cards", () => {
  const css = `${readFileSync("app/globals.css", "utf8")}\n${readFileSync("app/components/ui/ui.css", "utf8")}`;
  const source = readFileSync("app/components/ui/select.tsx", "utf8");
  assert.match(source, /ChevronDown size=\{16\}/);
  assert.match(source, /Check size=\{16\}/);
  const rule = css.match(/\.chart \.ui-select svg\s*\{[^}]+\}/);
  assert.ok(rule, "expected a chart select icon size rule");
  assert.match(rule[0], /width:\s*16px/);
  assert.match(rule[0], /height:\s*16px/);
});
