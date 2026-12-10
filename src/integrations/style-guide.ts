import { toHex } from "../core/color";
import type {
	ColorLike,
	ThemeDefinition,
	TokenAssignments,
} from "../themes/types";
import { get } from "../themes/types";

type Swatch = {
	label: string;
	value: string;
};

type SwatchGroup = {
	label: string;
	items: Swatch[];
};

type SyntaxRole = Swatch & {
	sample: string;
	token: string;
};

type StyleGuideTheme = {
	name: string;
	slug: string;
	type: ThemeDefinition["type"];
	core: SwatchGroup[];
	palette: Swatch[];
	syntax: Record<string, string>;
	syntaxReference: SyntaxRole[];
};

export type StyleGuideSource = {
	theme: ThemeDefinition;
	slug: string;
};

function color(value: ColorLike | undefined): string {
	return value === undefined ? "transparent" : toHex(value);
}

function swatch(label: string, value: ColorLike | undefined): Swatch {
	return { label, value: color(value) };
}

function collectCorePalette(theme: ThemeDefinition): SwatchGroup[] {
	const { ui } = theme;

	return [
		{
			label: "Backgrounds",
			items: Object.entries(ui.backgrounds).map(([name, value]) =>
				swatch(name, value),
			),
		},
		{
			label: "Foregrounds",
			items: Object.entries(ui.foregrounds).map(([name, value]) =>
				swatch(name, value),
			),
		},
		{
			label: "Borders",
			items: Object.entries(ui.borders).map(([name, value]) =>
				swatch(name, value),
			),
		},
		{
			label: "Accent & selection",
			items: [
				swatch("accent.primary", ui.accent.primary),
				swatch("accent.primaryForeground", ui.accent.primaryForeground),
				ui.accent.secondary && swatch("accent.secondary", ui.accent.secondary),
				swatch("selection.background", ui.selection.background),
				ui.selection.backgroundActive &&
					swatch("selection.backgroundActive", ui.selection.backgroundActive),
				ui.selection.backgroundInactive &&
					swatch("selection.backgroundInactive", ui.selection.backgroundInactive),
			].filter((item): item is Swatch => item !== undefined),
		},
		{
			label: "Status",
			items: Object.entries(ui.status).flatMap(([name, status]) =>
				status
					? [
							swatch(`${name}.foreground`, status.foreground),
							swatch(`${name}.background`, status.background),
							swatch(`${name}.border`, status.border),
						]
					: [],
			),
		},
	];
}

function collectSyntax(tokens: TokenAssignments): Record<string, string> {
	return {
		source: color(tokens.source),
		comment: color(tokens.comments),
		keyword: color(get(tokens.keywords, "declaration")),
		control: color(get(tokens.keywords, "control")),
		import: color(get(tokens.keywords, "import")),
		modifier: color(get(tokens.keywords, "modifier")),
		type: color(get(tokens.types, "class")),
		primitive: color(get(tokens.types, "primitive")),
		function: color(get(tokens.functions, "declaration")),
		call: color(get(tokens.functions, "call")),
		variable: color(get(tokens.variables, "local")),
		parameter: color(get(tokens.variables, "parameter")),
		property: color(get(tokens.variables, "property")),
		constant: color(get(tokens.constants, "userDefined")),
		string: color(get(tokens.strings, "default")),
		number: color(get(tokens.literals, "number")),
		boolean: color(get(tokens.literals, "boolean")),
		null: color(get(tokens.literals, "null")),
		operator: color(get(tokens.operators, "default")),
		tag: color(get(tokens.meta, "tag")),
		decorator: color(get(tokens.meta, "decorator")),
		punctuation: color(get(tokens.punctuation, "delimiter")),
	};
}

function collectSyntaxReference(tokens: TokenAssignments): SyntaxRole[] {
	return [
		{
			label: "Comments",
			token: "comment",
			value: color(tokens.comments),
			sample: "// explain intent",
		},
		{
			label: "Strings",
			token: "string",
			value: color(get(tokens.strings, "default")),
			sample: '"apathy"',
		},
		{
			label: "Numbers",
			token: "number",
			value: color(get(tokens.literals, "number")),
			sample: "3.14159",
		},
		{
			label: "Booleans",
			token: "boolean",
			value: color(get(tokens.literals, "boolean")),
			sample: "true false",
		},
		{
			label: "Control keywords",
			token: "control",
			value: color(get(tokens.keywords, "control")),
			sample: "if else return",
		},
		{
			label: "Declarations",
			token: "keyword",
			value: color(get(tokens.keywords, "declaration")),
			sample: "const function class",
		},
		{
			label: "Variables",
			token: "variable",
			value: color(get(tokens.variables, "local")),
			sample: "palette theme",
		},
		{
			label: "Parameters",
			token: "parameter",
			value: color(get(tokens.variables, "parameter")),
			sample: "name options",
		},
		{
			label: "Properties",
			token: "property",
			value: color(get(tokens.variables, "property")),
			sample: "theme.name",
		},
		{
			label: "Constants",
			token: "constant",
			value: color(get(tokens.constants, "userDefined")),
			sample: "MAX_RETRIES",
		},
		{
			label: "Functions",
			token: "function",
			value: color(get(tokens.functions, "declaration")),
			sample: "createPalette()",
		},
		{
			label: "Function calls",
			token: "call",
			value: color(get(tokens.functions, "call")),
			sample: "render(theme)",
		},
		{
			label: "Types",
			token: "type",
			value: color(get(tokens.types, "class")),
			sample: "ThemeDefinition",
		},
		{
			label: "Primitive types",
			token: "primitive",
			value: color(get(tokens.types, "primitive")),
			sample: "string boolean",
		},
		{
			label: "Operators",
			token: "operator",
			value: color(get(tokens.operators, "default")),
			sample: "= ?? =>",
		},
		{
			label: "Tags",
			token: "tag",
			value: color(get(tokens.meta, "tag")),
			sample: "<Swatch />",
		},
	];
}

function collectTheme({ theme, slug }: StyleGuideSource): StyleGuideTheme {
	return {
		name: theme.name,
		slug,
		type: theme.type,
		core: collectCorePalette(theme),
		palette: Object.entries(theme.palette).map(([name, value]) =>
			swatch(name, value),
		),
		syntax: collectSyntax(theme.tokens),
		syntaxReference: collectSyntaxReference(theme.tokens),
	};
}

function escapeHTML(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

/** Generate the self-contained palette and syntax reference used as preview index. */
export function generateStyleGuideHTML(themes: StyleGuideSource[]): string {
	if (themes.length === 0) {
		throw new Error("Style guide requires at least one theme");
	}

	const guideThemes = themes.map(collectTheme);
	const slugs = new Set(guideThemes.map(({ slug }) => slug));
	if (slugs.size !== guideThemes.length) {
		throw new Error("Style guide theme slugs must be unique");
	}

	const options = guideThemes
		.map(
			({ name, slug }) =>
				`<option value="${escapeHTML(slug)}">${escapeHTML(name)}</option>`,
		)
		.join("");
	const themeData = JSON.stringify(guideThemes).replace(/</g, "\\u003c");

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Apathy Theme Style Guide</title>
<style>
	:root {
		--shell-background: oklch(0.12 0.01 285);
		--shell-surface: oklch(0.17 0.015 285);
		--shell-foreground: oklch(0.92 0.015 285);
		--shell-muted: oklch(0.68 0.02 285);
		--shell-border: oklch(0.34 0.02 285 / 0.55);
		--theme-background: var(--shell-background);
		--theme-surface: var(--shell-surface);
		--theme-raised: oklch(0.2 0.02 285);
		--theme-foreground: var(--shell-foreground);
		--theme-muted: var(--shell-muted);
		--theme-accent: oklch(0.72 0.14 285);
		--theme-border: var(--shell-border);
		--syntax-source: var(--theme-foreground);
		--radius-sm: 0.5rem;
		--radius-md: 0.875rem;
		--radius-lg: 1.25rem;
	}

	*, *::before, *::after { box-sizing: border-box; }

	html { scroll-behavior: smooth; }

	body {
		margin: 0;
		min-width: 20rem;
		background: var(--theme-background);
		color: var(--theme-foreground);
		font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
		font-size: 1rem;
		line-height: 1.5;
		transition: background-color 180ms ease-out, color 180ms ease-out;
	}

	button, select { font: inherit; }
	code, pre { font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace; }

	.skip-link {
		position: fixed;
		inset: 0 auto auto 0;
		z-index: 100;
		padding: 0.75rem 1rem;
		background: var(--theme-accent);
		color: var(--theme-background);
		transform: translateY(-120%);
	}

	.skip-link:focus { transform: translateY(0); }

	.toolbar {
		position: sticky;
		top: 0;
		z-index: 20;
		border-bottom: 1px solid var(--theme-border);
		background: color-mix(in oklch, var(--theme-background) 90%, transparent);
		backdrop-filter: blur(1rem);
	}

	.toolbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		width: min(100% - 2rem, 80rem);
		min-height: 4.5rem;
		margin-inline: auto;
	}

	.brand { display: grid; gap: 0.125rem; }
	.brand strong { font-size: 0.875rem; letter-spacing: 0.03em; }
	.brand span { color: var(--theme-muted); font-size: 0.75rem; }

	.theme-control {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.theme-control label {
		color: var(--theme-muted);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.theme-control select {
		min-height: 2.75rem;
		max-width: 18rem;
		border: 1px solid var(--theme-border);
		border-radius: var(--radius-sm);
		padding: 0.5rem 2.5rem 0.5rem 0.75rem;
		background: var(--theme-raised);
		color: var(--theme-foreground);
		cursor: pointer;
	}

	.theme-control select:focus-visible {
		outline: 3px solid color-mix(in oklch, var(--theme-accent) 65%, transparent);
		outline-offset: 2px;
	}

	main {
		width: min(100% - 2rem, 80rem);
		margin-inline: auto;
		padding-block: clamp(3rem, 8vw, 7rem) 6rem;
	}

	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(16rem, 0.65fr);
		gap: clamp(2rem, 7vw, 6rem);
		align-items: end;
		margin-bottom: clamp(4rem, 10vw, 8rem);
	}

	.eyebrow {
		margin: 0 0 1rem;
		color: var(--theme-accent);
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	h1 {
		max-width: 13ch;
		margin: 0;
		font-size: clamp(2.75rem, 8vw, 6.5rem);
		font-weight: 650;
		letter-spacing: -0.065em;
		line-height: 0.92;
	}

	.hero-copy {
		max-width: 34rem;
		margin: 1.5rem 0 0;
		color: var(--theme-muted);
		font-size: clamp(1rem, 2vw, 1.2rem);
	}

	.theme-facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin: 0;
		border-block: 1px solid var(--theme-border);
	}

	.theme-facts div { padding: 1rem 0; }
	.theme-facts dt {
		color: var(--theme-muted);
		font-size: 0.7rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.theme-facts dd { margin: 0.25rem 0 0; font-family: "SFMono-Regular", Consolas, monospace; }

	.guide-section { scroll-margin-top: 6rem; }
	.guide-section + .guide-section { margin-top: clamp(4rem, 9vw, 7rem); }

	.section-heading {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(16rem, 0.6fr);
		gap: 2rem;
		align-items: end;
		margin-bottom: 1.75rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid var(--theme-border);
	}

	.section-heading h2 {
		margin: 0;
		font-size: clamp(1.75rem, 4vw, 3rem);
		letter-spacing: -0.04em;
		line-height: 1;
	}

	.section-heading p { margin: 0; color: var(--theme-muted); }

	.swatch-groups { display: grid; gap: 2.5rem; }
	.swatch-group h3 {
		margin: 0 0 0.85rem;
		color: var(--theme-muted);
		font-size: 0.75rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.swatch-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		gap: 0.75rem;
	}

	.swatch {
		min-width: 0;
		border: 1px solid var(--theme-border);
		border-radius: var(--radius-md);
		background: color-mix(in oklch, var(--theme-surface) 88%, transparent);
		overflow: hidden;
	}

	.swatch-color {
		height: 5.5rem;
		border-bottom: 1px solid var(--theme-border);
		background-color: var(--swatch);
		background-image:
			linear-gradient(var(--swatch), var(--swatch)),
			linear-gradient(45deg, oklch(0.75 0 0 / 0.16) 25%, transparent 25%, transparent 75%, oklch(0.75 0 0 / 0.16) 75%),
			linear-gradient(45deg, oklch(0.75 0 0 / 0.16) 25%, transparent 25%, transparent 75%, oklch(0.75 0 0 / 0.16) 75%);
		background-position: 0 0, 0 0, 0.5rem 0.5rem;
		background-size: auto, 1rem 1rem, 1rem 1rem;
	}

	.swatch-meta { display: grid; gap: 0.25rem; padding: 0.75rem; }
	.swatch-name { overflow-wrap: anywhere; font-size: 0.8rem; font-weight: 650; }
	.swatch-value {
		overflow-wrap: anywhere;
		color: var(--theme-muted);
		font-size: 0.68rem;
		font-variant-numeric: tabular-nums;
	}

	.empty-state {
		grid-column: 1 / -1;
		margin: 0;
		padding: 1.25rem;
		border: 1px dashed var(--theme-border);
		border-radius: var(--radius-md);
		color: var(--theme-muted);
		background: color-mix(in oklch, var(--theme-surface) 72%, transparent);
	}

	.specimen {
		border: 1px solid var(--theme-border);
		border-radius: var(--radius-lg);
		background: var(--theme-surface);
		overflow: hidden;
	}

	.specimen-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 3rem;
		padding-inline: 1rem;
		border-bottom: 1px solid var(--theme-border);
		color: var(--theme-muted);
		font-size: 0.75rem;
	}

	.specimen-header span:last-child { color: var(--theme-accent); }

	.specimen pre {
		margin: 0;
		padding: clamp(1.25rem, 4vw, 2.5rem);
		color: var(--syntax-source);
		font-size: clamp(0.76rem, 1.7vw, 0.95rem);
		line-height: 1.75;
		overflow-x: auto;
		tab-size: 2;
	}

	[data-token="comment"] { color: var(--syntax-comment); }
	[data-token="keyword"] { color: var(--syntax-keyword); }
	[data-token="control"] { color: var(--syntax-control); }
	[data-token="import"] { color: var(--syntax-import); }
	[data-token="modifier"] { color: var(--syntax-modifier); }
	[data-token="type"] { color: var(--syntax-type); }
	[data-token="primitive"] { color: var(--syntax-primitive); }
	[data-token="function"] { color: var(--syntax-function); }
	[data-token="call"] { color: var(--syntax-call); }
	[data-token="variable"] { color: var(--syntax-variable); }
	[data-token="parameter"] { color: var(--syntax-parameter); }
	[data-token="property"] { color: var(--syntax-property); }
	[data-token="constant"] { color: var(--syntax-constant); }
	[data-token="string"] { color: var(--syntax-string); }
	[data-token="number"] { color: var(--syntax-number); }
	[data-token="boolean"] { color: var(--syntax-boolean); }
	[data-token="null"] { color: var(--syntax-null); }
	[data-token="operator"] { color: var(--syntax-operator); }
	[data-token="tag"] { color: var(--syntax-tag); }
	[data-token="decorator"] { color: var(--syntax-decorator); }
	[data-token="punctuation"] { color: var(--syntax-punctuation); }

	.token-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.75rem;
	}

	.token-card {
		display: grid;
		gap: 0.55rem;
		min-width: 0;
		padding: 1rem;
		border: 1px solid var(--theme-border);
		border-radius: var(--radius-md);
		background: color-mix(in oklch, var(--theme-surface) 88%, transparent);
	}

	.token-card-header { display: flex; align-items: center; gap: 0.5rem; }
	.token-dot { width: 0.75rem; height: 0.75rem; border-radius: 50%; background: var(--swatch); }
	.token-label { font-size: 0.75rem; font-weight: 700; }
	.token-card code { overflow-wrap: anywhere; font-size: 0.82rem; }
	.token-value { color: var(--theme-muted); font-size: 0.68rem; }

	footer {
		margin-top: 6rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--theme-border);
		color: var(--theme-muted);
		font-size: 0.75rem;
	}

	@media (max-width: 48rem) {
		.toolbar-inner { align-items: stretch; flex-direction: column; padding-block: 0.75rem; }
		.theme-control { justify-content: space-between; }
		.theme-control select { flex: 1; min-width: 0; }
		.hero, .section-heading { grid-template-columns: 1fr; }
		.hero { align-items: start; }
		h1 { max-width: none; }
	}

	@media (max-width: 30rem) {
		main, .toolbar-inner { width: min(100% - 1.25rem, 80rem); }
		.brand span, .theme-control label { display: none; }
		.swatch-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.swatch-color { height: 4.25rem; }
	}

	@media (prefers-reduced-motion: reduce) {
		*, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
	}
</style>
</head>
<body>
<a class="skip-link" href="#content">Skip to style guide</a>
<header class="toolbar">
	<div class="toolbar-inner">
		<div class="brand">
			<strong>Apathy theme system</strong>
			<span>Palette and syntax reference</span>
		</div>
		<div class="theme-control">
			<label for="theme-selector">Theme</label>
			<select id="theme-selector" aria-label="Select a theme">${options}</select>
		</div>
	</div>
</header>
<main id="content">
	<section class="hero" aria-labelledby="theme-name">
		<div>
			<p class="eyebrow">Theme style guide</p>
			<h1 id="theme-name" aria-live="polite"></h1>
			<p class="hero-copy">Core semantic colors, the complete named palette, and syntax assignments generated from the same definitions that ship to every editor integration.</p>
		</div>
		<dl class="theme-facts">
			<div><dt>Mode</dt><dd id="theme-type"></dd></div>
			<div><dt>Named colors</dt><dd id="palette-count"></dd></div>
		</dl>
	</section>

	<section class="guide-section" aria-labelledby="core-palette-heading">
		<div class="section-heading">
			<h2 id="core-palette-heading">Core UI palette</h2>
			<p>Semantic surfaces, text, borders, accents, selections, and status colors used across integrations.</p>
		</div>
		<div id="core-palette" class="swatch-groups"></div>
	</section>

	<section class="guide-section" aria-labelledby="syntax-specimen-heading">
		<div class="section-heading">
			<h2 id="syntax-specimen-heading">Syntax specimen</h2>
			<p>A compact TSX sample exercises the major syntax roles rather than presenting isolated color chips.</p>
		</div>
		<div class="specimen">
			<div class="specimen-header"><span>palette.tsx</span><span>TypeScript React</span></div>
			<pre aria-label="Highlighted TypeScript example"><code><span data-token="comment">// Theme colors stay semantic at the call site.</span>
<span data-token="import">import</span> <span data-token="modifier">type</span> <span data-token="punctuation">{</span> <span data-token="type">ThemeDefinition</span> <span data-token="punctuation">}</span> <span data-token="import">from</span> <span data-token="string">"./theme"</span><span data-token="punctuation">;</span>

<span data-token="keyword">const</span> <span data-token="constant">MAX_RETRIES</span> <span data-token="operator">=</span> <span data-token="number">3</span><span data-token="punctuation">;</span>

<span data-token="import">export</span> <span data-token="keyword">function</span> <span data-token="function">createPalette</span><span data-token="punctuation">(</span>
  <span data-token="parameter">name</span><span data-token="punctuation">:</span> <span data-token="primitive">string</span><span data-token="punctuation">,</span>
  <span data-token="parameter">enabled</span> <span data-token="operator">=</span> <span data-token="boolean">true</span><span data-token="punctuation">,</span>
<span data-token="punctuation">)</span><span data-token="punctuation">:</span> <span data-token="type">ThemeDefinition</span> <span data-token="punctuation">{</span>
  <span data-token="keyword">const</span> <span data-token="variable">accent</span> <span data-token="operator">=</span> <span data-token="string">"oklch(0.68 0.13 285)"</span><span data-token="punctuation">;</span>

  <span data-token="control">if</span> <span data-token="punctuation">(</span><span data-token="operator">!</span><span data-token="parameter">name</span><span data-token="punctuation">)</span> <span data-token="punctuation">{</span>
    <span data-token="control">return</span> <span data-token="null">null</span><span data-token="punctuation">;</span>
  <span data-token="punctuation">}</span>

  <span data-token="control">return</span> <span data-token="punctuation">{</span>
    <span data-token="property">name</span><span data-token="punctuation">,</span>
    <span data-token="property">enabled</span><span data-token="punctuation">,</span>
    <span data-token="property">accent</span><span data-token="punctuation">,</span>
    <span data-token="property">render</span><span data-token="punctuation">:</span> <span data-token="punctuation">()</span> <span data-token="operator">=&gt;</span> <span data-token="tag">&lt;Swatch</span> <span data-token="property">color</span><span data-token="operator">=</span><span data-token="punctuation">{</span><span data-token="variable">accent</span><span data-token="punctuation">}</span> <span data-token="tag">/&gt;</span><span data-token="punctuation">,</span>
  <span data-token="punctuation">}</span><span data-token="punctuation">;</span>
<span data-token="punctuation">}</span></code></pre>
		</div>
	</section>

	<section class="guide-section" aria-labelledby="syntax-reference-heading">
		<div class="section-heading">
			<h2 id="syntax-reference-heading">Syntax reference</h2>
			<p>Representative assignments for comparing token hierarchy and contrast at a glance.</p>
		</div>
		<div id="syntax-reference" class="token-grid"></div>
	</section>

	<section class="guide-section" aria-labelledby="foundation-palette-heading">
		<div class="section-heading">
			<h2 id="foundation-palette-heading">Foundation palette</h2>
			<p>Every named source color exposed by the active theme definition, including alpha.</p>
		</div>
		<div id="foundation-palette" class="swatch-grid"></div>
	</section>

	<footer>Generated from registered ThemeDefinition objects. No palette values are duplicated by hand.</footer>
</main>
<script id="theme-data" type="application/json">${themeData}</script>
<script>
	const themes = JSON.parse(document.getElementById("theme-data").textContent);
	const selector = document.getElementById("theme-selector");
	const root = document.documentElement;
	const themeName = document.getElementById("theme-name");
	const themeType = document.getElementById("theme-type");
	const paletteCount = document.getElementById("palette-count");
	const corePalette = document.getElementById("core-palette");
	const foundationPalette = document.getElementById("foundation-palette");
	const syntaxReference = document.getElementById("syntax-reference");

	function element(tagName, className, text) {
		const node = document.createElement(tagName);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function createSwatch(item) {
		const card = element("article", "swatch");
		const color = element("div", "swatch-color");
		const meta = element("div", "swatch-meta");
		color.style.setProperty("--swatch", item.value);
		color.setAttribute("aria-label", item.label + ": " + item.value);
		meta.append(element("span", "swatch-name", item.label));
		meta.append(element("code", "swatch-value", item.value));
		card.append(color, meta);
		return card;
	}

	function renderCore(groups) {
		corePalette.replaceChildren();
		for (const group of groups) {
			const section = element("section", "swatch-group");
			const grid = element("div", "swatch-grid");
			section.append(element("h3", "", group.label));
			for (const item of group.items) grid.append(createSwatch(item));
			section.append(grid);
			corePalette.append(section);
		}
	}

	function renderFoundation(items) {
		foundationPalette.replaceChildren();
		if (items.length === 0) {
			foundationPalette.append(
				element(
					"p",
					"empty-state",
					"This normalized theme does not expose named source colors. Its semantic colors remain available in the Core UI palette above.",
				),
			);
			return;
		}
		for (const item of items) foundationPalette.append(createSwatch(item));
	}

	function renderSyntaxReference(items) {
		syntaxReference.replaceChildren();
		for (const item of items) {
			const card = element("article", "token-card");
			const header = element("div", "token-card-header");
			const dot = element("span", "token-dot");
			const sample = element("code", "", item.sample);
			dot.style.setProperty("--swatch", item.value);
			sample.style.color = item.value;
			header.append(dot, element("span", "token-label", item.label));
			card.append(header, sample, element("code", "token-value", item.value));
			syntaxReference.append(card);
		}
	}

	function applyTheme(theme, updateHash) {
		const groups = Object.fromEntries(theme.core.map((group) => [group.label, group.items]));
		const backgrounds = Object.fromEntries((groups.Backgrounds || []).map((item) => [item.label, item.value]));
		const foregrounds = Object.fromEntries((groups.Foregrounds || []).map((item) => [item.label, item.value]));
		const borders = Object.fromEntries((groups.Borders || []).map((item) => [item.label, item.value]));
		const accents = Object.fromEntries((groups["Accent & selection"] || []).map((item) => [item.label, item.value]));

		root.style.setProperty("--theme-background", backgrounds.base);
		root.style.setProperty("--theme-surface", backgrounds.surface);
		root.style.setProperty("--theme-raised", backgrounds.raised);
		root.style.setProperty("--theme-foreground", foregrounds.default);
		root.style.setProperty("--theme-muted", foregrounds.muted);
		root.style.setProperty("--theme-accent", accents["accent.primary"]);
		root.style.setProperty("--theme-border", borders.default);

		for (const [token, value] of Object.entries(theme.syntax)) {
			root.style.setProperty("--syntax-" + token, value);
		}

		themeName.textContent = theme.name;
		themeType.textContent = theme.type;
		paletteCount.textContent = String(theme.palette.length);
		selector.value = theme.slug;
		document.title = theme.name + " — Theme Style Guide";
		renderCore(theme.core);
		renderSyntaxReference(theme.syntaxReference);
		renderFoundation(theme.palette);

		if (updateHash) {
			window.history.replaceState(null, "", "#" + encodeURIComponent(theme.slug));
		}
	}

	function themeFromHash() {
		let slug = "";
		try {
			slug = decodeURIComponent(window.location.hash.slice(1));
		} catch (error) {
			if (!(error instanceof URIError)) throw error;
		}
		return themes.find((theme) => theme.slug === slug) || themes[0];
	}

	selector.addEventListener("change", () => {
		const theme = themes.find((item) => item.slug === selector.value) || themes[0];
		applyTheme(theme, true);
	});

	window.addEventListener("hashchange", () => applyTheme(themeFromHash(), true));
	applyTheme(themeFromHash(), true);
</script>
</body>
</html>`;
}
