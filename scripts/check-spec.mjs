// Checks that the written specs agree with each other and with the docs stylesheet.
//   node scripts/check-spec.mjs            -> run every check, exit 1 on any failure
//   node scripts/check-spec.mjs --contrast -> print the contrast table rows for accessibility.md
//
// What it checks:
//   1. Every component and composition has complete front matter and the required sections.
//   2. Ids are unique; classes are unique (a short allow-list below is intentional).
//   3. spec/components/_index.yaml lists exactly the files on disk, with matching counts.
//   4. Every var(--x) in a spec is defined in spec/foundation or in the same file.
//   5. The token tables in spec/foundation/tokens.md match docs/src/styles/tokens.css.
//   6. The contrast table in spec/foundation/accessibility.md matches the real ratios.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const REQUIRED_KEYS = [
  "name",
  "id",
  "class",
  "category",
  "index",
  "materials",
  "sizes",
  "interactive",
  "requires_js",
  "canvas",
];
const REQUIRED_SECTIONS = [
  "Physical Analog",
  "Geometry",
  "CSS Recipe",
  "HTML Structure",
  "Size Variants",
  "Material Variants",
  "Theme Behavior",
  "Constraints",
  "Accessibility",
];
const MIN_CONSTRAINTS = 3;
// Classes that two specs share on purpose. Assembled Panel is a composition that
// reuses the base Panel container, so both use `.panel`.
const SHARED_CLASSES = new Set([".panel"]);
const TEXT_TOKENS = ["--text-primary", "--text-secondary", "--text-muted"];
const SURFACE_TOKENS = ["--bg-base", "--bg-raised", "--bg-surface", "--bg-inset", "--bg-panel"];
const ACCENT_TOKENS = [
  "--amber",
  "--green-on",
  "--red-alert",
  "--blue-info",
  "--pink-action",
  "--amber-dim",
];
// Accent shades for reading (ink, 4.5:1) and for icons and borders (line, 3:1).
const INK_TOKENS = ["--amber-ink", "--green-ink"];
const LINE_TOKENS = ["--amber-line", "--green-line"];
const AA_NORMAL = 4.5;
const AA_LARGE = 3;
const RATIO_TOLERANCE = 0.05;

const read = (p) => readFileSync(p, "utf8");
const mdFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .sort()
        .map((f) => join(dir, f))
    : [];

export function parseFrontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: null, body: text };
  let data = null;
  try {
    data = parseYaml(m[1]);
  } catch {
    data = null;
  }
  return { data, body: text.slice(m[0].length) };
}

// ---------- colour maths ----------
export function parseHex(hex) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}
function luminance(hex) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- markdown tables ----------
function cells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}
const unTick = (c) => {
  const m = c.match(/^`([^`]*)`$/);
  return m ? m[1] : null;
};
// Returns [{header:[...], rows:[[...]]}] for every pipe table.
export function parseTables(md) {
  const lines = md.split("\n");
  const tables = [];
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].trim().startsWith("|") && /^\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1].trim())) {
      const header = cells(lines[i]);
      const rows = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith("|")) rows.push(cells(lines[j++]));
      tables.push({ header, rows });
      i = j;
    }
  }
  return tables;
}
const normValue = (v) =>
  v
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ",")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();

// Token values the spec states: { dark: {--x: v}, light: {--x: v} }
export function specTokens(tokensMd) {
  const out = { dark: {}, light: {} };
  for (const { header, rows } of parseTables(tokensMd)) {
    const h = header.map((c) => c.toLowerCase());
    const dark = h.findIndex((c) => c.startsWith("dark"));
    const light = h.findIndex((c) => c.startsWith("light"));
    const single = h.findIndex((c) => c === "value");
    for (const r of rows) {
      const name = unTick(r[0] ?? "");
      if (!name?.startsWith("--")) continue;
      if (dark >= 0 && light >= 0) {
        const d = unTick(r[dark] ?? "");
        const l = unTick(r[light] ?? "");
        if (d !== null) out.dark[name] = d;
        if (l !== null) out.light[name] = l;
      } else if (single >= 0) {
        const v = unTick(r[single] ?? "");
        if (v !== null) out.dark[name] = out.light[name] = v;
      }
    }
  }
  return out;
}

// Token values the docs stylesheet sets: { dark, light } (theme block wins over :root)
export function cssTokens(css) {
  const blocks = { root: {}, dark: {}, light: {} };
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css.replace(/\/\*[\s\S]*?\*\//g, "")))) {
    const sel = m[1].trim();
    const key =
      sel === ":root"
        ? "root"
        : sel.includes('"dark"')
          ? "dark"
          : sel.includes('"light"')
            ? "light"
            : null;
    if (!key) continue;
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) blocks[key][d[1]] = d[2].trim();
  }
  return {
    dark: { ...blocks.root, ...blocks.dark },
    light: { ...blocks.root, ...blocks.light },
  };
}

// ---------- the checks ----------
export function checkSpecs(root) {
  const errors = [];
  const err = (file, msg) => errors.push(`${file ? file.replace(root + "/", "") : "spec"}: ${msg}`);

  const compDir = join(root, "spec/components");
  const foundationDir = join(root, "spec/foundation");

  // --- index ---
  const indexPath = join(compDir, "_index.yaml");
  let index = { categories: [], components: [] };
  try {
    index = parseYaml(read(indexPath));
  } catch (e) {
    err(indexPath, `cannot read index: ${e.message}`);
  }
  const categories = index.categories ?? [];
  const listed = index.components ?? [];

  // --- component files ---
  const files = [];
  for (const cat of categories) {
    for (const f of mdFiles(join(compDir, cat.id))) files.push({ file: f, folder: cat.id });
  }
  const folders = existsSync(compDir)
    ? readdirSync(compDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
    : [];
  for (const f of folders)
    if (!categories.some((c) => c.id === f))
      err(null, `folder spec/components/${f} is not a category in _index.yaml`);

  const ids = new Map();
  const classes = new Map();
  const specs = [];
  for (const { file, folder } of files) {
    const { data, body } = parseFrontMatter(read(file));
    if (!data) {
      err(file, "missing or unreadable front matter");
      continue;
    }
    for (const k of REQUIRED_KEYS) if (!(k in data)) err(file, `front matter lacks "${k}"`);
    if (data.category !== folder)
      err(file, `category "${data.category}" does not match its folder "${folder}"`);
    if (data.id) {
      if (ids.has(data.id)) err(file, `id "${data.id}" is also used by ${ids.get(data.id)}`);
      else ids.set(data.id, file.replace(root + "/", ""));
    }
    if (data.class && !SHARED_CLASSES.has(data.class)) {
      if (classes.has(data.class))
        err(file, `class "${data.class}" is also used by ${classes.get(data.class)}`);
      else classes.set(data.class, file.replace(root + "/", ""));
    }
    for (const s of REQUIRED_SECTIONS) {
      if (!new RegExp(`^## ${s}\\s*$`, "m").test(body)) err(file, `missing section "## ${s}"`);
    }
    const constraints = body.split(/^## Constraints\s*$/m)[1]?.split(/^## /m)[0] ?? "";
    const n = (constraints.match(/^\d+\.\s/gm) ?? []).length;
    if (n < MIN_CONSTRAINTS)
      err(file, `has ${n} numbered constraints, needs at least ${MIN_CONSTRAINTS}`);
    specs.push({ file, text: read(file), data });
  }

  // --- index versus files ---
  const listedFiles = new Set();
  for (const c of listed) {
    const p = join(compDir, c.file ?? "");
    if (!c.file || !existsSync(p)) {
      err(indexPath, `entry "${c.id}" points to a missing file "${c.file}"`);
      continue;
    }
    if (listedFiles.has(c.file)) err(indexPath, `file "${c.file}" is listed twice`);
    listedFiles.add(c.file);
    const spec = specs.find((s) => s.file === p);
    if (!spec) continue;
    // The index id is the file's slug; the front-matter id is the component's CSS-style name.
    if (c.id !== basename(c.file, ".md"))
      err(indexPath, `entry "${c.id}" should be named after its file "${c.file}"`);
    for (const k of ["class", "category"]) {
      if (spec.data[k] !== c[k])
        err(indexPath, `entry "${c.id}": ${k} "${c[k]}" differs from the file's "${spec.data[k]}"`);
    }
  }
  for (const { file } of files) {
    const rel = file.slice(compDir.length + 1);
    if (!listedFiles.has(rel)) err(indexPath, `file ${rel} is not listed in the index`);
  }
  for (const cat of categories) {
    const actual = files.filter((f) => f.folder === cat.id).length;
    if (cat.count !== actual)
      err(indexPath, `category "${cat.id}" says count ${cat.count} but has ${actual} files`);
  }

  // --- compositions ---
  const slugs = new Set(listed.map((c) => c.id));
  const compositionIds = new Set();
  for (const file of mdFiles(join(root, "spec/compositions"))) {
    const { data } = parseFrontMatter(read(file));
    if (!data) {
      err(file, "missing or unreadable front matter");
      continue;
    }
    for (const k of ["name", "id", "components"])
      if (!(k in data)) err(file, `front matter lacks "${k}"`);
    if (data.id !== basename(file, ".md"))
      err(file, `id "${data.id}" does not match the file name`);
    if (compositionIds.has(data.id)) err(file, `duplicate composition id "${data.id}"`);
    compositionIds.add(data.id);
    for (const c of data.components ?? [])
      if (!slugs.has(c)) err(file, `uses component "${c}" which does not exist`);
  }

  // --- variables defined ---
  const foundationText = mdFiles(foundationDir).map(read).join("\n");
  const defined = new Set();
  for (const m of foundationText.matchAll(/^\|\s*`(--[\w-]+)`/gm)) defined.add(m[1]);
  for (const m of foundationText.matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
  const allSpecFiles = [
    ...specs.map((s) => ({ file: s.file, text: s.text })),
    ...mdFiles(join(root, "spec/compositions")).map((f) => ({ file: f, text: read(f) })),
  ];
  for (const { file, text } of allSpecFiles) {
    const local = new Set();
    for (const m of text.matchAll(/(--[\w-]+)\s*:/g)) local.add(m[1]);
    for (const m of text.matchAll(/setProperty\(\s*['"](--[\w-]+)['"]/g)) local.add(m[1]);
    const missing = new Set();
    for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g))
      if (!defined.has(m[1]) && !local.has(m[1])) missing.add(m[1]);
    if (missing.size) err(file, `uses undefined variable(s): ${[...missing].join(", ")}`);
  }

  // --- token tables versus docs stylesheet ---
  const tokensPath = join(foundationDir, "tokens.md");
  const cssPath = join(root, "docs/src/styles/tokens.css");
  let spec = { dark: {}, light: {} };
  if (existsSync(tokensPath) && existsSync(cssPath)) {
    spec = specTokens(read(tokensPath));
    const css = cssTokens(read(cssPath));
    for (const theme of ["dark", "light"]) {
      for (const [name, value] of Object.entries(spec[theme])) {
        if (name.startsWith("--font-")) continue; // the docs site adds fallback fonts
        if (!(name in css[theme])) {
          err(
            tokensPath,
            `${name} (${theme}) is in the spec but not in docs/src/styles/tokens.css`,
          );
        } else if (normValue(css[theme][name]) !== normValue(value)) {
          err(
            tokensPath,
            `${name} (${theme}): spec says ${value}, docs stylesheet says ${css[theme][name]}`,
          );
        }
      }
    }
  } else {
    err(tokensPath, "tokens.md or docs/src/styles/tokens.css not found");
  }

  // --- contrast table ---
  const accPath = join(foundationDir, "accessibility.md");
  if (existsSync(accPath)) errors.push(...checkContrast(root, read(accPath), spec));
  else err(accPath, "accessibility.md not found");

  return errors;
}

function colourOf(spec, theme, token) {
  const v = spec[theme][token];
  return v && /^#[0-9a-f]{3,6}$/i.test(v) ? v : null;
}

export function contrastRows(spec) {
  const rows = [];
  for (const theme of ["dark", "light"]) {
    for (const fg of TEXT_TOKENS) for (const bg of SURFACE_TOKENS) rows.push({ fg, bg, theme });
    for (const fg of ACCENT_TOKENS) rows.push({ fg, bg: "--bg-inset", theme });
    for (const fg of [...INK_TOKENS, ...LINE_TOKENS])
      for (const bg of SURFACE_TOKENS) rows.push({ fg, bg, theme });
  }
  return rows.map((r) => {
    const a = colourOf(spec, r.theme, r.fg);
    const b = colourOf(spec, r.theme, r.bg);
    return { ...r, ratio: a && b ? contrastRatio(a, b) : null };
  });
}

export function contrastMarkdown(spec) {
  const pass = (ok) => (ok ? "Pass" : "Fail");
  const head =
    "| Text on surface | Theme | Ratio | Normal text (4.5:1) | Large text and icons (3:1) |\n|---|---|---|---|---|";
  const rows = contrastRows(spec).map(
    (r) =>
      `| \`${r.fg}\` on \`${r.bg}\` | ${r.theme === "dark" ? "Dark" : "Light"} | ${r.ratio.toFixed(2)}:1 | ${pass(r.ratio >= AA_NORMAL)} | ${pass(r.ratio >= AA_LARGE)} |`,
  );
  return [head, ...rows].join("\n");
}

export function checkContrast(root, md, spec) {
  const errors = [];
  const where = "spec/foundation/accessibility.md";
  const seen = new Set();
  for (const { header, rows } of parseTables(md)) {
    if (!header.some((h) => /ratio/i.test(h))) continue;
    for (const r of rows) {
      const m = r[0].match(/^`(--[\w-]+)`\s+on\s+`(--[\w-]+)`$/);
      if (!m) {
        errors.push(`${where}: cannot read contrast row "${r[0]}"`);
        continue;
      }
      const theme = /dark/i.test(r[1]) ? "dark" : "light";
      const a = colourOf(spec, theme, m[1]);
      const b = colourOf(spec, theme, m[2]);
      if (!a || !b) {
        errors.push(`${where}: ${m[1]} or ${m[2]} has no hex value in tokens.md (${theme})`);
        continue;
      }
      seen.add(`${theme}|${m[1]}|${m[2]}`);
      const real = contrastRatio(a, b);
      const stated = parseFloat(r[2]);
      if (Number.isNaN(stated) || Math.abs(stated - real) > RATIO_TOLERANCE) {
        errors.push(
          `${where}: ${m[1]} on ${m[2]} (${theme}) says ${r[2]} but the real ratio is ${real.toFixed(2)}:1`,
        );
      }
      const claims = [r[3], r[4]].map((c) => /^pass$/i.test(c));
      const truth = [real >= AA_NORMAL, real >= AA_LARGE];
      if (claims[0] !== truth[0] || claims[1] !== truth[1]) {
        errors.push(
          `${where}: ${m[1]} on ${m[2]} (${theme}) pass/fail marks do not match ${real.toFixed(2)}:1`,
        );
      }
    }
  }
  for (const r of contrastRows(spec)) {
    if (r.ratio !== null && !seen.has(`${r.theme}|${r.fg}|${r.bg}`)) {
      errors.push(`${where}: no row for ${r.fg} on ${r.bg} (${r.theme})`);
    }
  }
  // Rule: the three text colours must pass 4.5:1 on every surface (only disabled text may fall below).
  for (const r of contrastRows(spec)) {
    if (r.ratio !== null && TEXT_TOKENS.includes(r.fg) && r.ratio < AA_NORMAL) {
      errors.push(
        `${where}: ${r.fg} on ${r.bg} (${r.theme}) is ${r.ratio.toFixed(2)}:1, below the 4.5:1 rule for text colours`,
      );
    }
  }
  // Rule: ink shades pass 4.5:1 and line shades pass 3:1 on every surface, in both themes.
  for (const r of contrastRows(spec)) {
    if (r.ratio === null) continue;
    if (INK_TOKENS.includes(r.fg) && r.ratio < AA_NORMAL) {
      errors.push(
        `${where}: ${r.fg} on ${r.bg} (${r.theme}) is ${r.ratio.toFixed(2)}:1, below the 4.5:1 rule for ink colours`,
      );
    }
    if (LINE_TOKENS.includes(r.fg) && r.ratio < AA_LARGE) {
      errors.push(
        `${where}: ${r.fg} on ${r.bg} (${r.theme}) is ${r.ratio.toFixed(2)}:1, below the 3:1 rule for line colours`,
      );
    }
  }
  if (/all text\/background combinations meet/i.test(md)) {
    errors.push(`${where}: still claims every combination meets WCAG AA`);
  }
  return errors;
}

// ---------- command line ----------
const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(here, "..");
  if (process.argv.includes("--contrast")) {
    console.log(contrastMarkdown(specTokens(read(join(root, "spec/foundation/tokens.md")))));
  } else {
    const errors = checkSpecs(root);
    if (errors.length) {
      console.error(`check:spec found ${errors.length} problem(s):\n`);
      for (const e of errors) console.error(`  - ${e}`);
      process.exit(1);
    }
    console.log("check:spec: all spec checks passed");
  }
}
