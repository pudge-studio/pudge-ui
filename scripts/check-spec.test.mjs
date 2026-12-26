// Proves that scripts/check-spec.mjs fails when it should. Run with: npm run test:scripts
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkSpecs, contrastRatio } from "./check-spec.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");

// Copy only what the checker reads into a scratch folder, change one thing, check it.
function withChange(change) {
  const dir = mkdtempSync(join(tmpdir(), "check-spec-"));
  try {
    cpSync(join(repo, "spec"), join(dir, "spec"), { recursive: true });
    mkdirSync(join(dir, "docs/src/styles"), { recursive: true });
    cpSync(join(repo, "docs/src/styles/tokens.css"), join(dir, "docs/src/styles/tokens.css"));
    change(dir);
    return checkSpecs(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const edit = (dir, rel, fn) => {
  const p = join(dir, rel);
  const before = readFileSync(p, "utf8");
  const after = fn(before);
  assert.notEqual(after, before, `test change did nothing to ${rel}`);
  writeFileSync(p, after);
};
const has = (errors, text) =>
  assert.ok(
    errors.some((e) => e.includes(text)),
    `expected a problem mentioning "${text}", got:\n${errors.join("\n")}`,
  );

test("the real specs pass", () => {
  assert.deepEqual(
    withChange(() => {}),
    [],
  );
});

test("contrast maths matches known values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff").toFixed(2), "21.00");
  assert.equal(contrastRatio("#d8d4cc", "#141210").toFixed(2), "12.64");
});

test("an undefined variable is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/buttons/clear-button.md", (t) =>
      t.replace("var(--clear-glass)", "var(--no-such-token)"),
    ),
  );
  has(e, "--no-such-token");
});

test("a missing section is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/buttons/clear-button.md", (t) =>
      t.replace("## Constraints", "## Rules"),
    ),
  );
  has(e, 'missing section "## Constraints"');
});

test("a duplicate id is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/buttons/clear-button.md", (t) =>
      t.replace("id: clear-btn", "id: push-btn"),
    ),
  );
  has(e, 'id "push-btn" is also used by');
});

test("a duplicate class is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/buttons/clear-button.md", (t) =>
      t.replace("class: .clear-btn", "class: .push-btn"),
    ),
  );
  has(e, 'class ".push-btn" is also used by');
});

test("a wrong category count is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/_index.yaml", (t) => t.replace("count: 9", "count: 10")),
  );
  has(e, "says count 10");
});

test("a file missing from the index is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/components/_index.yaml", (t) =>
      t.replace(/  - id: clear-button\n(?:    .*\n)+/, ""),
    ),
  );
  has(e, "buttons/clear-button.md is not listed in the index");
});

test("a composition naming a missing component is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/compositions/gameboy.md", (t) => t.replace("rubber-button", "rubber-buttom")),
  );
  has(e, 'component "rubber-buttom"');
});

test("a token that drifts from the docs stylesheet is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/tokens.md", (t) =>
      t.replace("`#141210` | `#f5f0e8`", "`#151210` | `#f5f0e8`"),
    ),
  );
  has(e, "--bg-base (dark)");
});

test("a wrong contrast number is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/accessibility.md", (t) => t.replace("14.47:1", "11.20:1")),
  );
  has(e, "--text-primary on --bg-base (dark)");
});

test("a false pass mark is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/accessibility.md", (t) =>
      t.replace(/(`--red-alert` on `--bg-inset` \| Dark \| 3\.53:1 \| )Fail/, "$1Pass"),
    ),
  );
  has(e, "pass/fail marks");
});

test("a deleted contrast row is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/accessibility.md", (t) =>
      t.replace(/^\| `--amber-dim` on `--bg-inset` \| Dark .*\n/m, ""),
    ),
  );
  has(e, "no row for --amber-dim on --bg-inset (dark)");
});

test("a text colour that fails 4.5:1 is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/tokens.md", (t) =>
      t.replace("`#938f8a` | `#67645f`", "`#6a6662` | `#9a9690`"),
    ),
  );
  has(e, "below the 4.5:1 rule for text colours");
});

test("an ink colour that fails 4.5:1 is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/tokens.md", (t) =>
      t.replace("`#f5a623` | `#904f00`", "`#f5a623` | `#c16a00`"),
    ),
  );
  has(e, "below the 4.5:1 rule for ink colours");
});

test("a line colour that fails 3:1 is caught", () => {
  const e = withChange((d) =>
    edit(d, "spec/foundation/tokens.md", (t) =>
      t.replace("`#33cc66` | `#259249`", "`#33cc66` | `#66ee88`"),
    ),
  );
  has(e, "below the 3:1 rule for line colours");
});
