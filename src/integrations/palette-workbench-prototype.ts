/**
 * PROTOTYPE — throw away after choosing a palette-reduction workflow.
 *
 * Three palette-workbench layouts, switchable with ?variant=A|B|C.
 * The estimator is intentionally exploratory: it clusters resolved VS Code
 * colors in OKLab, ignores alpha while choosing base swatches, and surfaces
 * semantic collisions for human review.
 */

import ColorJS from "colorjs.io";
import { toHex } from "../core/color";
import type { ThemeDefinition, TokenAssignments } from "../themes/types";
import { get } from "../themes/types";
import type { VSCodeThemeFile } from "./vscode";

type Usage = {
  alpha: number;
  hex: string;
  opaque: string;
  path: string;
  role: string;
};

type Point = {
  hex: string;
  paths: string[];
  roles: string[];
  uses: number;
  value: [number, number, number];
};

type Cluster = {
  core: string;
  label: string;
  maxDelta: number;
  meanDelta: number;
  originals: Array<{
    delta: number;
    hex: string;
    paths: string[];
    roles: string[];
    uses: number;
  }>;
  risk: string | null;
  roles: string[];
  uses: number;
};

type Estimate = {
  clusters: Cluster[];
  size: number;
};

export type PaletteWorkbenchSource = {
  slug: string;
  theme: ThemeDefinition;
  vscodeTheme: VSCodeThemeFile;
};

const protectedRoles = new Set(["error", "warning", "success", "info"]);

function classifyRole(path: string): string {
  const value = path.toLowerCase();
  if (/(error|deleted|removed|conflict|offline)/.test(value)) return "error";
  if (/(warning|modified|changed)/.test(value)) return "warning";
  if (/(added|inserted|created|success|untracked)/.test(value)) return "success";
  if (/(info|hint)/.test(value)) return "info";
  if (value.includes("terminal")) return "terminal";
  if (value.startsWith("syntax.")) return "syntax";
  return "ui";
}

function parseUsage(value: string, path: string): Usage | null {
  try {
    const color = new ColorJS(value);
    const hex = color.toString({ format: "hex", collapse: false, alpha: true });
    const opaque = color
      .clone()
      .set({ alpha: () => 1 })
      .toString({ format: "hex", collapse: false, alpha: false });
    return {
      alpha: color.alpha,
      hex,
      opaque,
      path,
      role: classifyRole(path),
    };
  } catch {
    return null;
  }
}

function collectUsages(theme: VSCodeThemeFile): Usage[] {
  const usages: Usage[] = [];
  const add = (value: string | undefined, path: string) => {
    if (!value) return;
    const usage = parseUsage(value, path);
    if (usage) usages.push(usage);
  };

  for (const [path, value] of Object.entries(theme.colors)) {
    add(value, `ui.${path}`);
  }

  theme.tokenColors.forEach((token, index) => {
    const scope = Array.isArray(token.scope) ? token.scope.join(", ") : token.scope;
    add(token.settings.foreground, `syntax.textmate.${scope || index}`);
  });

  for (const [token, value] of Object.entries(theme.semanticTokenColors)) {
    add(
      typeof value === "string" ? value : value.foreground,
      `syntax.semantic.${token}`,
    );
  }

  return usages;
}

function distance(
  left: [number, number, number],
  right: [number, number, number],
): number {
  return Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2]);
}

function describeColor(hex: string): string {
  const color = new ColorJS(hex).to("oklch");
  const lightness = color.coords[0] ?? 0;
  const chroma = color.coords[1] ?? 0;
  const rawHue = color.coords[2] ?? 0;
  const hue = Number.isNaN(rawHue) ? 0 : rawHue;

  if (chroma < 0.035) {
    if (lightness < 0.18) return "Ink";
    if (lightness < 0.3) return "Surface";
    if (lightness < 0.48) return "Edge";
    if (lightness < 0.68) return "Muted";
    return "Text";
  }
  if (hue < 30 || hue >= 345) return "Red";
  if (hue < 75) return "Peach";
  if (hue < 115) return "Gold";
  if (hue < 175) return "Green";
  if (hue < 230) return "Cyan";
  if (hue < 265) return "Blue";
  if (hue < 310) return "Violet";
  return "Magenta";
}

function toPoints(usages: Usage[]): Point[] {
  const grouped = new Map<
    string,
    { paths: string[]; roles: Set<string>; uses: number }
  >();
  for (const usage of usages) {
    const current = grouped.get(usage.opaque) ?? {
      paths: [],
      roles: new Set<string>(),
      uses: 0,
    };
    current.paths.push(usage.path);
    current.roles.add(usage.role);
    current.uses += 1;
    grouped.set(usage.opaque, current);
  }

  return [...grouped].map(([hex, entry]) => {
    const color = new ColorJS(hex).to("oklab");
    return {
      hex,
      paths: entry.paths,
      roles: [...entry.roles],
      uses: entry.uses,
      value: [color.coords[0] ?? 0, color.coords[1] ?? 0, color.coords[2] ?? 0],
    };
  });
}

function clusterRisk(roles: string[]): string | null {
  const semantic = roles.filter((role) => protectedRoles.has(role));
  if (semantic.length > 1) {
    return `Combines protected roles: ${semantic.join(", ")}`;
  }
  if (semantic.length === 1 && roles.some((role) => role !== semantic[0])) {
    return `Combines ${semantic[0]} with ${roles.filter((role) => role !== semantic[0]).join(", ")}`;
  }
  if (roles.includes("terminal") && roles.some((role) => role !== "terminal")) {
    return "Combines terminal colors with editor roles";
  }
  return null;
}

function estimate(points: Point[], requestedSize: number): Estimate {
  const size = Math.min(requestedSize, points.length);
  const mostUsed = points.reduce((left, right) =>
    left.uses >= right.uses ? left : right,
  );
  const centers: Point[] = [mostUsed];

  while (centers.length < size) {
    let next = points[0];
    let nextScore = -1;
    for (const point of points) {
      const nearest = Math.min(
        ...centers.map((center) => distance(point.value, center.value)),
      );
      const score = nearest * Math.sqrt(point.uses);
      if (score > nextScore) {
        next = point;
        nextScore = score;
      }
    }
    centers.push(next);
  }

  for (let iteration = 0; iteration < 12; iteration += 1) {
    const groups = Array.from({ length: size }, () => [] as Point[]);
    for (const point of points) {
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      centers.forEach((center, index) => {
        const currentDistance = distance(point.value, center.value);
        if (currentDistance < bestDistance) {
          bestDistance = currentDistance;
          bestIndex = index;
        }
      });
      groups[bestIndex].push(point);
    }

    let changed = false;
    groups.forEach((group, index) => {
      if (group.length === 0) return;
      let medoid = centers[index];
      let medoidCost = Number.POSITIVE_INFINITY;
      for (const candidate of group) {
        const cost = group.reduce(
          (sum, point) => sum + distance(candidate.value, point.value) * point.uses,
          0,
        );
        if (cost < medoidCost) {
          medoid = candidate;
          medoidCost = cost;
        }
      }
      if (medoid.hex !== centers[index].hex) changed = true;
      centers[index] = medoid;
    });
    if (!changed) break;
  }

  const assigned = Array.from({ length: size }, () => [] as Point[]);
  for (const point of points) {
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    centers.forEach((center, index) => {
      const currentDistance = distance(point.value, center.value);
      if (currentDistance < bestDistance) {
        bestDistance = currentDistance;
        bestIndex = index;
      }
    });
    assigned[bestIndex].push(point);
  }

  const clusters = centers
    .map((center, index): Cluster => {
      const members = assigned[index];
      const uses = members.reduce((sum, member) => sum + member.uses, 0);
      const roles = [...new Set(members.flatMap((member) => member.roles))].sort();
      const originals = members
        .map((member) => ({
          delta: distance(center.value, member.value) * 100,
          hex: member.hex,
          paths: member.paths,
          roles: member.roles,
          uses: member.uses,
        }))
        .sort((left, right) => right.uses - left.uses || right.delta - left.delta);
      const weightedDistance = originals.reduce(
        (sum, original) => sum + original.delta * original.uses,
        0,
      );
      return {
        core: center.hex,
        label: describeColor(center.hex),
        maxDelta: Math.max(...originals.map((original) => original.delta)),
        meanDelta: weightedDistance / uses,
        originals,
        risk: clusterRisk(roles),
        roles,
        uses,
      };
    })
    .sort((left, right) => right.uses - left.uses);

  const labelCounts = new Map<string, number>();
  for (const cluster of clusters) {
    const count = (labelCounts.get(cluster.label) ?? 0) + 1;
    labelCounts.set(cluster.label, count);
    if (count > 1) cluster.label = `${cluster.label} ${count}`;
  }

  return { clusters, size };
}

function syntaxColors(tokens: TokenAssignments): Record<string, string> {
  return {
    source: toHex(tokens.source),
    comment: toHex(tokens.comments),
    keyword: toHex(get(tokens.keywords, "declaration")),
    control: toHex(get(tokens.keywords, "control")),
    type: toHex(get(tokens.types, "class")),
    primitive: toHex(get(tokens.types, "primitive")),
    function: toHex(get(tokens.functions, "declaration")),
    call: toHex(get(tokens.functions, "call")),
    variable: toHex(get(tokens.variables, "local")),
    parameter: toHex(get(tokens.variables, "parameter")),
    property: toHex(get(tokens.variables, "property")),
    constant: toHex(get(tokens.constants, "userDefined")),
    string: toHex(get(tokens.strings, "default")),
    number: toHex(get(tokens.literals, "number")),
    boolean: toHex(get(tokens.literals, "boolean")),
    null: toHex(get(tokens.literals, "null")),
    operator: toHex(get(tokens.operators, "default")),
    tag: toHex(get(tokens.meta, "tag")),
    punctuation: toHex(get(tokens.punctuation, "delimiter")),
  };
}

export function generatePaletteWorkbenchPrototypeHTML(
  sources: PaletteWorkbenchSource[],
): string {
  if (sources.length === 0) {
    throw new Error("Palette workbench requires at least one theme");
  }

  const themes = sources.map(({ slug, theme, vscodeTheme }) => {
    const usages = collectUsages(vscodeTheme);
    const points = toPoints(usages);
    return {
      slug,
      estimates: Object.fromEntries(
        [8, 12, 16, 20].map((size) => [size, estimate(points, size)]),
      ),
      exactColors: new Set(usages.map((usage) => usage.hex)).size,
      opaqueColors: points.length,
      assignments: usages.length,
      theme: theme.name,
      syntax: syntaxColors(theme.tokens),
      surface: {
        background: toHex(theme.ui.backgrounds.base),
        foreground: toHex(theme.ui.foregrounds.default),
        muted: toHex(theme.ui.foregrounds.muted),
        border: toHex(theme.ui.borders.default),
      },
    };
  });
  const data = JSON.stringify({ themes }).replace(/</g, "\\u003c");

  return String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Apathy Palette Workbench Prototype</title>
<style>
  :root {
    color-scheme: dark;
    forced-color-adjust: none;
    --bg: #08080cff;
    --surface: #0c0c13ff;
    --raised: #141521ff;
    --text: #d8dae4ff;
    --muted: #8389a3ff;
    --edge: #34374bff;
    --focus: #9ff0e3ff;
    --danger: #d96a92ff;
    --warning: #ebd8beff;
    --radius-sm: 8px;
    --radius-md: 14px;
    --radius-lg: 22px;
  }
  * { box-sizing: border-box; }
  html { background: var(--bg); scroll-behavior: smooth; }
  body {
    margin: 0;
    min-width: 320px;
    background: var(--bg);
    color: var(--text);
    font: 14px/1.5 Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    padding-bottom: 104px;
  }
  button { font: inherit; }
  button, [role="button"] { cursor: pointer; }
  button:focus-visible, [tabindex]:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
  code, pre, .mono { font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace; }
  .shell { width: min(100% - 32px, 1440px); margin-inline: auto; }
  .topbar {
    position: sticky;
    inset: 0 0 auto;
    z-index: 20;
    border-bottom: 1px solid var(--edge);
    background: #08080cf2;
    backdrop-filter: blur(16px);
  }
  .topbar-inner {
    min-height: 72px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
  .brand { display: grid; gap: 2px; }
  .brand strong { font-size: 14px; letter-spacing: .01em; }
  .brand span { color: var(--muted); font-size: 12px; }
  .workbench-controls { display: flex; align-items: center; gap: 18px; }
  .theme-control, .target-control { display: flex; align-items: center; gap: 10px; }
  .theme-control label, .target-control > span { color: var(--muted); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; }
  .theme-control select {
    min-width: 190px;
    min-height: 44px;
    border: 1px solid var(--edge);
    border-radius: 999px;
    padding: 0 36px 0 14px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    cursor: pointer;
  }
  .theme-control select:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  .segmented { display: flex; border: 1px solid var(--edge); border-radius: 999px; padding: 3px; background: var(--surface); }
  .segmented button {
    min-width: 44px;
    min-height: 38px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
  }
  .segmented button[aria-pressed="true"] { background: var(--text); color: var(--bg); font-weight: 800; }
  main { padding-block: 56px; }
  .intro { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: end; margin-bottom: 44px; }
  .kicker { margin: 0 0 10px; color: var(--focus); font-size: 12px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 0; max-width: 13ch; font-size: clamp(36px, 6vw, 76px); line-height: .96; letter-spacing: -.055em; }
  .lede { max-width: 720px; margin: 18px 0 0; color: var(--muted); font-size: clamp(15px, 2vw, 18px); }
  .stats { display: grid; grid-template-columns: repeat(3, minmax(92px, 1fr)); border: 1px solid var(--edge); border-radius: var(--radius-md); overflow: hidden; }
  .stat { min-width: 110px; padding: 16px; background: var(--surface); border-left: 1px solid var(--edge); }
  .stat:first-child { border-left: 0; }
  .stat strong { display: block; font-size: 24px; line-height: 1; font-variant-numeric: tabular-nums; }
  .stat span { display: block; margin-top: 7px; color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .07em; }
  .section { margin-top: 56px; }
  .section-heading { display: flex; justify-content: space-between; gap: 24px; align-items: end; margin-bottom: 16px; }
  .section-heading h2 { margin: 0; font-size: 22px; letter-spacing: -.025em; }
  .section-heading p { max-width: 620px; margin: 0; color: var(--muted); }
  .panel { border: 1px solid var(--edge); border-radius: var(--radius-lg); background: var(--surface); overflow: hidden; }
  .panel-head { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0 16px; border-bottom: 1px solid var(--edge); color: var(--muted); font-size: 12px; }
  .palette-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(54px, 1fr)); min-height: 120px; }
  .palette-swatch { position: relative; min-width: 0; background: var(--swatch); border-right: 1px solid #ffffff14; }
  .palette-swatch:last-child { border-right: 0; }
  .palette-swatch span { position: absolute; inset: auto 8px 8px; color: #fff; font-size: 10px; text-shadow: 0 1px 4px #000, 0 0 12px #000; writing-mode: vertical-rl; transform: rotate(180deg); }
  .core-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
  .core-card { min-width: 0; border: 1px solid var(--edge); border-radius: var(--radius-md); background: var(--surface); overflow: hidden; }
  .core-color { height: 96px; background: var(--swatch); }
  .core-meta { padding: 12px; }
  .core-meta strong { display: block; }
  .core-meta code { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; }
  .core-facts { display: flex; gap: 12px; margin-top: 10px; color: var(--muted); font-size: 11px; }
  .risk { margin-top: 10px; padding: 7px 9px; border: 1px solid #d96a9266; border-radius: 7px; color: #f0a9be; background: #d96a9212; font-size: 11px; }
  .role-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
  .role { border: 1px solid var(--edge); border-radius: 999px; padding: 2px 7px; color: var(--muted); font-size: 10px; }
  .compare { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .code-pane + .code-pane { border-left: 1px solid var(--edge); }
  .code-title { min-height: 45px; display: flex; align-items: center; justify-content: space-between; padding-inline: 16px; border-bottom: 1px solid var(--edge); color: var(--muted); font-size: 12px; }
  pre { margin: 0; padding: clamp(18px, 3vw, 32px); overflow-x: auto; color: var(--code-source); font-size: clamp(12px, 1.4vw, 14px); line-height: 1.8; tab-size: 2; }
  [data-token="comment"] { color: var(--code-comment); }
  [data-token="keyword"] { color: var(--code-keyword); }
  [data-token="control"] { color: var(--code-control); }
  [data-token="type"] { color: var(--code-type); }
  [data-token="primitive"] { color: var(--code-primitive); }
  [data-token="function"] { color: var(--code-function); }
  [data-token="call"] { color: var(--code-call); }
  [data-token="variable"] { color: var(--code-variable); }
  [data-token="parameter"] { color: var(--code-parameter); }
  [data-token="property"] { color: var(--code-property); }
  [data-token="constant"] { color: var(--code-constant); }
  [data-token="string"] { color: var(--code-string); }
  [data-token="number"] { color: var(--code-number); }
  [data-token="boolean"] { color: var(--code-boolean); }
  [data-token="null"] { color: var(--code-null); }
  [data-token="operator"] { color: var(--code-operator); }
  [data-token="tag"] { color: var(--code-tag); }
  [data-token="punctuation"] { color: var(--code-punctuation); }
  .mapping-table { width: 100%; border-collapse: collapse; }
  .mapping-table th, .mapping-table td { padding: 12px 14px; border-bottom: 1px solid var(--edge); text-align: left; vertical-align: middle; }
  .mapping-table th { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
  .mapping-table tr:last-child td { border-bottom: 0; }
  .mini-swatch { display: inline-block; width: 22px; height: 22px; margin-right: 8px; border: 1px solid #ffffff20; border-radius: 6px; background: var(--swatch); vertical-align: middle; }
  .delta { font-variant-numeric: tabular-nums; color: var(--muted); }
  .cluster-layout { display: grid; grid-template-columns: minmax(220px, .42fr) minmax(0, 1fr); min-height: 620px; }
  .cluster-nav { border-right: 1px solid var(--edge); padding: 10px; }
  .cluster-button { width: 100%; min-height: 54px; display: grid; grid-template-columns: 34px 1fr auto; gap: 10px; align-items: center; border: 0; border-radius: 10px; padding: 8px; background: transparent; color: var(--text); text-align: left; }
  .cluster-button:hover { background: var(--raised); }
  .cluster-button[aria-pressed="true"] { background: #ffffff0d; box-shadow: inset 0 0 0 1px var(--edge); }
  .cluster-button-swatch { width: 34px; height: 34px; border-radius: 9px; background: var(--swatch); }
  .cluster-button small { color: var(--muted); }
  .cluster-detail { padding: clamp(20px, 4vw, 44px); }
  .cluster-hero { display: grid; grid-template-columns: 160px 1fr; gap: 28px; align-items: end; }
  .cluster-hero-color { aspect-ratio: 1; border-radius: var(--radius-lg); background: var(--swatch); box-shadow: inset 0 0 0 1px #ffffff1c; }
  .cluster-hero h2 { margin: 0; font-size: 38px; letter-spacing: -.04em; }
  .cluster-hero code { display: block; margin-top: 8px; color: var(--muted); }
  .source-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 32px; }
  .source-card { border: 1px solid var(--edge); border-radius: 10px; overflow: hidden; }
  .source-color { height: 66px; background: var(--swatch); }
  .source-meta { padding: 9px; font-size: 11px; }
  .source-meta code { display: block; }
  .source-meta span { display: block; margin-top: 4px; color: var(--muted); }
  .language-tabs { display: flex; gap: 6px; }
  .language-tabs button { min-height: 40px; border: 1px solid var(--edge); border-radius: 999px; padding-inline: 14px; background: transparent; color: var(--muted); }
  .language-tabs button[aria-pressed="true"] { background: var(--text); color: var(--bg); }
  .code-first-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 18px; align-items: start; }
  .audit-panel { position: sticky; top: 92px; }
  .audit-list { padding: 8px; }
  .audit-item { padding: 12px; border-bottom: 1px solid var(--edge); }
  .audit-item:last-child { border-bottom: 0; }
  .audit-item strong { display: block; font-size: 12px; }
  .audit-item span { display: block; margin-top: 4px; color: var(--muted); font-size: 11px; }
  .palette-dock { display: flex; min-height: 86px; overflow-x: auto; }
  .dock-swatch { flex: 1 0 72px; position: relative; background: var(--swatch); }
  .dock-swatch span { position: absolute; inset: auto 7px 7px; color: #fff; font-size: 9px; text-shadow: 0 1px 6px #000; }
  .prototype-switcher {
    position: fixed;
    z-index: 100;
    left: 50%;
    bottom: max(18px, env(safe-area-inset-bottom));
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: 48px minmax(190px, auto) 48px;
    align-items: center;
    padding: 5px;
    border: 1px solid #ffffff30;
    border-radius: 999px;
    background: #e8eaf2;
    color: #0a0a10;
    box-shadow: 0 18px 60px #000a;
  }
  .prototype-switcher button { min-width: 44px; min-height: 44px; border: 0; border-radius: 50%; background: transparent; color: inherit; font-size: 20px; }
  .prototype-switcher button:hover { background: #0a0a1012; }
  .variant-label { padding-inline: 12px; text-align: center; font-size: 12px; font-weight: 800; }
  .prototype-note { position: fixed; right: 16px; bottom: 18px; color: var(--muted); font-size: 10px; }
  @media (max-width: 900px) {
    .intro, .code-first-grid { grid-template-columns: 1fr; }
    .stats { width: 100%; }
    .cluster-layout { grid-template-columns: 1fr; }
    .cluster-nav { display: flex; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--edge); }
    .cluster-button { min-width: 190px; }
    .audit-panel { position: static; }
  }
  @media (max-width: 680px) {
    .shell { width: min(100% - 20px, 1440px); }
    .topbar-inner { align-items: flex-start; flex-direction: column; padding-block: 12px; }
    .workbench-controls { width: 100%; flex-wrap: wrap; }
    .theme-control, .target-control { flex: 1 1 280px; justify-content: space-between; }
    .theme-control select { min-width: 0; max-width: 220px; }
    main { padding-block: 36px; }
    .intro { margin-bottom: 28px; }
    .stats { grid-template-columns: 1fr; }
    .stat { border-left: 0; border-top: 1px solid var(--edge); }
    .stat:first-child { border-top: 0; }
    .compare { grid-template-columns: 1fr; }
    .code-pane + .code-pane { border-left: 0; border-top: 1px solid var(--edge); }
    .cluster-hero { grid-template-columns: 90px 1fr; }
    .prototype-note { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; }
  }
</style>
</head>
<body>
<header class="topbar">
  <div class="shell topbar-inner">
    <div class="brand"><strong>Palette reduction workbench</strong><span id="theme-name"></span></div>
    <div class="workbench-controls">
      <div class="theme-control">
        <label for="theme-selector">Theme</label>
        <select id="theme-selector"></select>
      </div>
      <div class="target-control">
        <span>Target swatches</span>
        <div class="segmented" id="size-control" aria-label="Estimated palette size"></div>
      </div>
    </div>
  </div>
</header>
<main class="shell" id="app"></main>
<nav class="prototype-switcher" aria-label="Prototype variations">
  <button id="previous-variant" aria-label="Previous prototype variation">&larr;</button>
  <div class="variant-label" id="variant-label"></div>
  <button id="next-variant" aria-label="Next prototype variation">&rarr;</button>
</nav>
<div class="prototype-note">PROTOTYPE &mdash; choose a direction, then delete or absorb</div>
<script id="workbench-data" type="application/json">${data}</script>
<script>
  const workbench = JSON.parse(document.getElementById("workbench-data").textContent);
  const app = document.getElementById("app");
  const sizeControl = document.getElementById("size-control");
  const themeSelector = document.getElementById("theme-selector");
  const variants = [
    { key: "A", name: "Workbench" },
    { key: "B", name: "Clusters" },
    { key: "C", name: "Code-first" },
  ];
  const samples = {
    TypeScript: '<span data-token="comment">// Compare semantic hierarchy, not just isolated chips.</span>\n<span data-token="keyword">type</span> <span data-token="type">Palette</span> <span data-token="operator">=</span> <span data-token="punctuation">{</span>\n  <span data-token="property">name</span><span data-token="punctuation">:</span> <span data-token="primitive">string</span><span data-token="punctuation">;</span>\n  <span data-token="property">colors</span><span data-token="punctuation">:</span> <span data-token="type">ReadonlyArray</span><span data-token="punctuation">&lt;</span><span data-token="primitive">string</span><span data-token="punctuation">&gt;;</span>\n<span data-token="punctuation">};</span>\n\n<span data-token="keyword">const</span> <span data-token="constant">TARGET_SIZE</span> <span data-token="operator">=</span> <span data-token="number">16</span><span data-token="punctuation">;</span>\n<span data-token="keyword">function</span> <span data-token="function">reducePalette</span><span data-token="punctuation">(</span><span data-token="parameter">input</span><span data-token="punctuation">:</span> <span data-token="type">Palette</span><span data-token="punctuation">)</span> <span data-token="punctuation">{</span>\n  <span data-token="control">return</span> <span data-token="parameter">input</span><span data-token="property">.colors</span><span data-token="property">.map</span><span data-token="punctuation">((</span><span data-token="variable">color</span><span data-token="punctuation">)</span> <span data-token="operator">=&gt;</span> <span data-token="call">nearestCore</span><span data-token="punctuation">(</span><span data-token="variable">color</span><span data-token="punctuation">));</span>\n<span data-token="punctuation">}</span>',
    Rust: '<span data-token="comment">// Keep errors distinct even when they are visually close.</span>\n<span data-token="keyword">struct</span> <span data-token="type">Cluster</span> <span data-token="punctuation">{</span>\n    <span data-token="property">swatch</span><span data-token="punctuation">:</span> <span data-token="type">Oklab</span><span data-token="punctuation">,</span>\n    <span data-token="property">uses</span><span data-token="punctuation">:</span> <span data-token="primitive">usize</span><span data-token="punctuation">,</span>\n    <span data-token="property">protected</span><span data-token="punctuation">:</span> <span data-token="primitive">bool</span><span data-token="punctuation">,</span>\n<span data-token="punctuation">}</span>\n\n<span data-token="keyword">fn</span> <span data-token="function">score</span><span data-token="punctuation">(</span><span data-token="parameter">cluster</span><span data-token="punctuation">:</span> <span data-token="operator">&amp;</span><span data-token="type">Cluster</span><span data-token="punctuation">)</span> <span data-token="operator">-&gt;</span> <span data-token="primitive">f32</span> <span data-token="punctuation">{</span>\n    <span data-token="control">if</span> <span data-token="parameter">cluster</span><span data-token="property">.protected</span> <span data-token="punctuation">{</span> <span data-token="control">return</span> <span data-token="number">0.0</span><span data-token="punctuation">;</span> <span data-token="punctuation">}</span>\n    <span data-token="parameter">cluster</span><span data-token="property">.uses</span> <span data-token="keyword">as</span> <span data-token="primitive">f32</span>\n<span data-token="punctuation">}</span>',
    Python: '<span data-token="comment"># A compact palette is a hypothesis until rendered.</span>\n<span data-token="keyword">class</span> <span data-token="type">PaletteAudit</span><span data-token="punctuation">:</span>\n    <span data-token="keyword">def</span> <span data-token="function">compare</span><span data-token="punctuation">(</span><span data-token="parameter">self</span><span data-token="punctuation">,</span> <span data-token="parameter">original</span><span data-token="punctuation">,</span> <span data-token="parameter">reduced</span><span data-token="punctuation">):</span>\n        <span data-token="variable">distance</span> <span data-token="operator">=</span> <span data-token="call">delta_e</span><span data-token="punctuation">(</span><span data-token="parameter">original</span><span data-token="punctuation">,</span> <span data-token="parameter">reduced</span><span data-token="punctuation">)</span>\n        <span data-token="control">return</span> <span data-token="punctuation">{</span>\n            <span data-token="string">"acceptable"</span><span data-token="punctuation">:</span> <span data-token="variable">distance</span> <span data-token="operator">&lt;</span> <span data-token="number">4.0</span><span data-token="punctuation">,</span>\n            <span data-token="string">"needs_review"</span><span data-token="punctuation">:</span> <span data-token="variable">distance</span> <span data-token="operator">&gt;=</span> <span data-token="number">8.0</span><span data-token="punctuation">,</span>\n        <span data-token="punctuation">}</span>',
  };
  let targetSize = 16;
  let selectedCluster = 0;
  let selectedLanguage = "TypeScript";
  let data = themeFromURL();

  themeSelector.innerHTML = workbench.themes.map((theme) => '<option value="' + escapeText(theme.slug) + '">' + escapeText(theme.theme) + '</option>').join("");

  function themeFromURL() {
    const requested = new URLSearchParams(location.search).get("theme") || workbench.themes[0].slug;
    return workbench.themes.find((theme) => theme.slug === requested) || workbench.themes[0];
  }

  function setTheme(slug) {
    data = workbench.themes.find((theme) => theme.slug === slug) || workbench.themes[0];
    const url = new URL(location.href);
    url.searchParams.set("theme", data.slug);
    history.replaceState(null, "", url);
    selectedCluster = 0;
    render();
  }

  function variantFromURL() {
    const requested = new URLSearchParams(location.search).get("variant") || "A";
    return variants.some((variant) => variant.key === requested) ? requested : "A";
  }

  function currentEstimate() { return data.estimates[String(targetSize)]; }

  function setVariant(key) {
    const url = new URL(location.href);
    url.searchParams.set("variant", key);
    history.replaceState(null, "", url);
    selectedCluster = 0;
    render();
  }

  function cycleVariant(direction) {
    const current = variants.findIndex((variant) => variant.key === variantFromURL());
    setVariant(variants[(current + direction + variants.length) % variants.length].key);
  }

  function swatchStyle(hex) { return ' style="--swatch:' + hex + '"'; }
  function escapeText(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function rolePills(roles) { return '<div class="role-list">' + roles.map((role) => '<span class="role">' + escapeText(role) + '</span>').join("") + '</div>'; }
  function riskNote(cluster) { return cluster.risk ? '<div class="risk">Review: ' + escapeText(cluster.risk) + '</div>' : ''; }

  function intro() {
    const estimate = currentEstimate();
    return '<section class="intro"><div><p class="kicker">Reduction hypothesis · visual clustering</p><h1>How few colors still feel like ' + escapeText(data.theme) + '?</h1><p class="lede">Explore a reversible estimate. Alpha variants share one base swatch; semantic collisions remain visible for review before any source color changes.</p></div><div class="stats"><div class="stat"><strong>' + data.assignments + '</strong><span>assignments</span></div><div class="stat"><strong>' + data.exactColors + '</strong><span>exact RGBA</span></div><div class="stat"><strong>' + estimate.size + '</strong><span>estimated core</span></div></div></section>';
  }

  function coreCard(cluster) {
    return '<article class="core-card"><div class="core-color"' + swatchStyle(cluster.core) + '></div><div class="core-meta"><strong>' + escapeText(cluster.label) + '</strong><code>' + cluster.core + '</code><div class="core-facts"><span>' + cluster.uses + ' uses</span><span>' + cluster.originals.length + ' colors</span><span>mean Δ ' + cluster.meanDelta.toFixed(1) + '</span></div>' + rolePills(cluster.roles) + riskNote(cluster) + '</div></article>';
  }

  function paletteStrip(clusters, limit) {
    return '<div class="palette-row">' + clusters.slice(0, limit || clusters.length).map((cluster) => '<div class="palette-swatch"' + swatchStyle(cluster.core) + '><span>' + cluster.core + '</span></div>').join("") + '</div>';
  }

  function nearestCore(hex, clusters) {
    const source = hexToLab(hex);
    let best = clusters[0].core;
    let bestDistance = Infinity;
    for (const cluster of clusters) {
      const value = hexToLab(cluster.core);
      const distance = Math.hypot(source[0] - value[0], source[1] - value[1], source[2] - value[2]);
      if (distance < bestDistance) { bestDistance = distance; best = cluster.core; }
    }
    return best;
  }

  function hexToLab(hex) {
    const value = hex.replace("#", "").slice(0, 6);
    const rgb = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4));
    const x = rgb[0] * 0.4122214708 + rgb[1] * 0.5363325363 + rgb[2] * 0.0514459929;
    const y = rgb[0] * 0.2119034982 + rgb[1] * 0.6806995451 + rgb[2] * 0.1073969566;
    const z = rgb[0] * 0.0883024619 + rgb[1] * 0.2817188376 + rgb[2] * 0.6299787005;
    const l = 0.2104542553 * Math.cbrt(x) + 0.793617785 * Math.cbrt(y) - 0.0040720468 * Math.cbrt(z);
    const a = 1.9779984951 * Math.cbrt(x) - 2.428592205 * Math.cbrt(y) + 0.4505937099 * Math.cbrt(z);
    const b = 0.0259040371 * Math.cbrt(x) + 0.7827717662 * Math.cbrt(y) - 0.808675766 * Math.cbrt(z);
    return [l, a, b];
  }

  function codeVariables(colors) {
    return Object.entries(colors).map(([token, value]) => '--code-' + token + ':' + value).join(';');
  }

  function codeComparison(language) {
    const estimate = currentEstimate();
    const reduced = Object.fromEntries(Object.entries(data.syntax).map(([token, value]) => [token, nearestCore(value, estimate.clusters)]));
    const sample = samples[language];
    return '<div class="panel compare"><section class="code-pane" style="' + codeVariables(data.syntax) + '"><div class="code-title"><span>Current theme</span><span>' + language + '</span></div><pre><code>' + sample + '</code></pre></section><section class="code-pane" style="' + codeVariables(reduced) + '"><div class="code-title"><span>' + targetSize + '-swatch estimate</span><span>' + language + '</span></div><pre><code>' + sample + '</code></pre></section></div>';
  }

  function renderWorkbench() {
    const estimate = currentEstimate();
    const mappings = estimate.clusters.flatMap((cluster) => cluster.originals.map((original) => ({ ...original, core: cluster.core, label: cluster.label }))).sort((left, right) => right.uses - left.uses).slice(0, 18);
    return intro() + '<section class="section"><div class="section-heading"><div><h2>Estimated core palette</h2></div><p>Representative colors are existing high-usage values near each perceptual cluster center.</p></div><div class="core-grid">' + estimate.clusters.map(coreCard).join("") + '</div></section><section class="section"><div class="section-heading"><div><h2>Code comparison</h2></div><p>The right side remaps syntax roles to their nearest estimated core swatch.</p></div>' + codeComparison("TypeScript") + '</section><section class="section"><div class="section-heading"><div><h2>Highest-impact mappings</h2></div><p>Start review with colors used by the most resolved theme assignments.</p></div><div class="panel"><table class="mapping-table"><thead><tr><th>Current</th><th>Proposed core</th><th>Uses</th><th>Difference</th></tr></thead><tbody>' + mappings.map((item) => '<tr><td><span class="mini-swatch"' + swatchStyle(item.hex) + '></span><code>' + item.hex + '</code></td><td><span class="mini-swatch"' + swatchStyle(item.core) + '></span><code>' + item.core + '</code> · ' + escapeText(item.label) + '</td><td>' + item.uses + '</td><td class="delta">Δ ' + item.delta.toFixed(1) + '</td></tr>').join("") + '</tbody></table></div></section>';
  }

  function clusterDetail(cluster) {
    return '<div class="cluster-hero"><div class="cluster-hero-color"' + swatchStyle(cluster.core) + '></div><div><p class="kicker">Estimated core swatch</p><h2>' + escapeText(cluster.label) + '</h2><code>' + cluster.core + ' · ' + cluster.uses + ' assignments · mean Δ ' + cluster.meanDelta.toFixed(1) + '</code>' + rolePills(cluster.roles) + riskNote(cluster) + '</div></div><div class="source-grid">' + cluster.originals.map((original) => '<article class="source-card"><div class="source-color"' + swatchStyle(original.hex) + '></div><div class="source-meta"><code>' + original.hex + '</code><span>' + original.uses + ' uses · Δ ' + original.delta.toFixed(1) + '</span><span>' + escapeText(original.paths[0] || "") + '</span></div></article>').join("") + '</div>';
  }

  function renderClusters() {
    const estimate = currentEstimate();
    const cluster = estimate.clusters[Math.min(selectedCluster, estimate.clusters.length - 1)];
    return intro() + '<section class="section"><div class="section-heading"><div><h2>Cluster anatomy</h2></div><p>Select a proposed core color to see every opaque source color it would absorb.</p></div><div class="panel cluster-layout"><nav class="cluster-nav" id="cluster-nav" aria-label="Estimated core swatches">' + estimate.clusters.map((item, index) => '<button class="cluster-button" data-cluster="' + index + '" aria-pressed="' + (index === selectedCluster) + '"><span class="cluster-button-swatch"' + swatchStyle(item.core) + '></span><span><strong>' + escapeText(item.label) + '</strong><small>' + item.originals.length + ' colors · ' + item.uses + ' uses</small></span><code>' + item.core + '</code></button>').join("") + '</nav><section class="cluster-detail" id="cluster-detail">' + clusterDetail(cluster) + '</section></div></section>';
  }

  function renderCodeFirst() {
    const estimate = currentEstimate();
    const risky = estimate.clusters.filter((cluster) => cluster.risk).sort((left, right) => right.uses - left.uses);
    return intro() + '<section class="section"><div class="section-heading"><div><h2>Judge the code first</h2></div><div class="language-tabs" id="language-tabs">' + Object.keys(samples).map((language) => '<button data-language="' + language + '" aria-pressed="' + (language === selectedLanguage) + '">' + language + '</button>').join("") + '</div></div><div class="code-first-grid"><div>' + codeComparison(selectedLanguage) + '<div class="panel" style="margin-top:18px"><div class="panel-head"><span>' + targetSize + ' estimated core swatches</span><span>ordered by assignment count</span></div><div class="palette-dock">' + estimate.clusters.map((cluster) => '<div class="dock-swatch"' + swatchStyle(cluster.core) + '><span>' + escapeText(cluster.label) + '</span></div>').join("") + '</div></div></div><aside class="panel audit-panel"><div class="panel-head"><span>Review queue</span><span>' + risky.length + ' risks</span></div><div class="audit-list">' + (risky.length ? risky.map((cluster) => '<div class="audit-item"><strong><span class="mini-swatch"' + swatchStyle(cluster.core) + '></span>' + escapeText(cluster.label) + '</strong><span>' + escapeText(cluster.risk) + '</span><span>' + cluster.uses + ' assignments · max Δ ' + cluster.maxDelta.toFixed(1) + '</span></div>').join("") : '<div class="audit-item"><strong>No semantic collisions detected</strong><span>Visual review is still required.</span></div>') + '</div></aside></div></section>';
  }

  function renderSizeControl() {
    sizeControl.innerHTML = [8, 12, 16, 20].map((size) => '<button data-size="' + size + '" aria-pressed="' + (size === targetSize) + '">' + size + '</button>').join("");
    sizeControl.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => { targetSize = Number(button.dataset.size); selectedCluster = 0; render(); }));
  }

  function bindVariantInteractions(key) {
    if (key === "B") {
      document.querySelectorAll("[data-cluster]").forEach((button) => button.addEventListener("click", () => { selectedCluster = Number(button.dataset.cluster); render(); }));
    }
    if (key === "C") {
      document.querySelectorAll("[data-language]").forEach((button) => button.addEventListener("click", () => { selectedLanguage = button.dataset.language; render(); }));
    }
  }

  function render() {
    const key = variantFromURL();
    renderSizeControl();
    themeSelector.value = data.slug;
    document.getElementById("theme-name").textContent = data.theme + " · resolved VS Code output";
    document.title = data.theme + " — Palette Workbench Prototype";
    app.innerHTML = key === "B" ? renderClusters() : key === "C" ? renderCodeFirst() : renderWorkbench();
    const variant = variants.find((item) => item.key === key);
    document.getElementById("variant-label").textContent = variant.key + " — " + variant.name;
    bindVariantInteractions(key);
  }

  themeSelector.addEventListener("change", () => setTheme(themeSelector.value));
  document.getElementById("previous-variant").addEventListener("click", () => cycleVariant(-1));
  document.getElementById("next-variant").addEventListener("click", () => cycleVariant(1));
  window.addEventListener("popstate", () => { data = themeFromURL(); render(); });
  window.addEventListener("keydown", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable) return;
    if (event.key === "ArrowLeft") cycleVariant(-1);
    if (event.key === "ArrowRight") cycleVariant(1);
  });
  render();
</script>
</body>
</html>`;
}
