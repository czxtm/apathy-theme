/**
 * Verbatim darkmatter Obsidian override blocks.
 *
 * The apathy Obsidian integration generates its `.theme-dark { … }` variable
 * block from the ThemeDefinition's UI primitives. For the darkmatter theme we
 * want the generated snippet to match ~/git/darkmatter/obsidian exactly —
 * including the shared `:root` semantic palette (--bg*, --tx*, --ax*, --hl*,
 * --ui*, --accent-h/s/l, --color-*), the `.theme-dark` per-context aliases
 * (--background-primary, --text-normal, --menu-background, --file-line-width,
 * --source-font-text-size, …), and the callout color mapping.
 *
 * Rather than encode three subtly-different palettes through one
 * ThemeDefinition (which the advisory rightly flagged as impossible), we
 * append these blocks verbatim after the integration's generated variables so
 * they win by source order. The generated block still provides values for
 * any token the override blocks don't mention.
 *
 * Sources (lifted verbatim):
 *   - theme.common.css :root + callout mapping
 *   - theme.src.css   .theme-dark + blog-post style declarations
 */

// ----------------------------------------------------------------------------
// Shared semantic palette — theme.common.css :root (lines 148-198) + callouts
// ----------------------------------------------------------------------------

const rootPalette = `:root {
  --color-red-rgb: 217, 106, 146;
  --color-orange-rgb: 235, 216, 190;
  --color-yellow-rgb: 235, 216, 190;
  --color-green-rgb: 204, 241, 172;
  --color-cyan-rgb: 147, 167, 230;
  --color-purple-rgb: 205, 92, 242;
  --color-pink-rgb: 171, 171, 255;
  --color-red: #d96a92ff;
  --color-orange: #ebd8bee8;
  --color-yellow: #ebd8bee8;
  --color-green: #ccf1acff;
  --color-cyan: #93a7e6f0;
  --color-purple: #cd5cf2ff;
  --color-pink: #ababffff;
  --accent-h: 210.73;
  --accent-s: 50.78%;
  --accent-l: 75.29%;
  --bg1: #09090b;
  --bg2: #07070944;
  --bg3: #10101bff;
  --divider-color: #14151ee6;
  --ui1: #14151ee6;
  --ui2: #52559e14;
  --ui3: #4b3f8166;
  --tx1: #c9d8ffd1;
  --tx2: #676597ab;
  --tx3: #2a2d4dff;
  --tx4: #b4c4f4e6;
  --ax1: #9a8ff1cf;
  --ax2: #a59afdcf;
  --ax3: #9a8ff1cf;
  --hl1: #2d3143f3;
  --mono100: white;
  --mono0: black;

  --font-monospace-default: "Monaspace Xenon Var";
  --font-interface-theme: "Inter Variable";
  --font-interface: var(--font-interface-theme, var(--font-default));
  --font-text-theme: "Lora";
  --font-text: var(--font-text-theme), var(--font-default);
  --font-monospace-theme: var(--font-monospace-default);
  --font-monospace: var(--font-monospace-theme), var(--font-monospace-default);
  --font-mermaid: var(--font-text);
  --font-text-size: 13px;
  --blog-font-family: var(--font-text);
  --font-sans: var(--font-interface-theme);
  --font-mono: var(--font-monospace-default);
}`;

const calloutMapping = `.callout[data-callout="note"],
.callout[data-callout="abstract"],
.callout[data-callout="summary"],
.callout[data-callout="tldr"],
.callout[data-callout="example"] {
  --callout-color: 180, 231, 223;
}

.callout[data-callout="info"],
.callout[data-callout="todo"] {
  --callout-color: 147, 167, 230;
}

.callout[data-callout="tip"],
.callout[data-callout="success"],
.callout[data-callout="check"],
.callout[data-callout="done"] {
  --callout-color: 204, 241, 172;
}

.callout[data-callout="question"],
.callout[data-callout="help"],
.callout[data-callout="faq"],
.callout[data-callout="warning"],
.callout[data-callout="caution"],
.callout[data-callout="attention"] {
  --callout-color: 235, 216, 190;
}

.callout[data-callout="failure"],
.callout[data-callout="fail"],
.callout[data-callout="missing"],
.callout[data-callout="danger"],
.callout[data-callout="error"],
.callout[data-callout="bug"] {
  --callout-color: 217, 106, 146;
}

.callout[data-callout="quote"] {
  --callout-color: 103, 101, 151;
}`;

// ----------------------------------------------------------------------------
// App chrome — canonical darkmatter Obsidian theme .theme-dark block
// (~/personal/.obsidian/themes/Darkmatter/darkmatter.css lines 169-269).
// Uses the near-black #09090b surface family for sidebars/tabs/editor so
// chrome reads as near-black, not purple.
// ----------------------------------------------------------------------------

const themeDarkBlock = `.theme-dark.apathy-theme-apathy-darkmatter,
body.theme-dark.apathy-theme-apathy-darkmatter,
.theme-dark {
  --background-primary: #09090bff !important;
  --background-primary-alt: #07070eff !important;
  --background-secondary: #070709ff !important;
  --background-secondary-alt: #10101bff !important;
  --background-modifier-cover: #3a3f541a !important;
  --background-modifier-hover: #10101bff !important;
  --background-modifier-active-hover: #2d3143f3 !important;
  --background-modifier-border: #52559e14 !important;
  --background-modifier-border-hover: #4b3f8166 !important;
  --background-modifier-border-focus: #252527ff !important;
  --background-modifier-form-field: #100f1cd6 !important;
  --text-normal: #afbac4ff !important;
  --text-muted: #676597ab !important;
  --text-faint: #2a2d4dff !important;
  --text-accent: #9a8ff1cf !important;
  --text-accent-hover: #a59afdcf !important;
  --interactive-normal: #07070944 !important;
  --interactive-hover: #10101bff !important;
  --interactive-accent: #9a8ff1cf !important;
  --interactive-accent-hover: #a59afdcf !important;
  --interactive-success: #ccf1acff !important;
  --interactive-warning: #ebd8bee8 !important;
  --interactive-accent-rgb: 154, 143, 241 !important;
  --text-highlight-bg: #2d3143f3 !important;
  --text-selection: #2d3143f3 !important;
  --titlebar-background: #07070eff !important;
  --titlebar-background-focused: #09090bff !important;
  --titlebar-text-color: #676597ab !important;
  --titlebar-text-color-focused: #afbac4ff !important;
  --nav-item-background-hover: #10101bff !important;
  --nav-item-background-active: #2d3143f3 !important;
  --nav-item-color: #676597ab !important;
  --nav-item-color-hover: #afbac4ff !important;
  --nav-item-color-active: #afbac4ff !important;
  --tab-background-active: #09090bff !important;
  --tab-background-inactive: #07070eff !important;
  --tab-text-color: #676597ab !important;
  --tab-text-color-active: #afbac4ff !important;
  --tab-outline-color: #52559e14 !important;
  --tab-divider-color: #14151ee6 !important;
  --icon-color: #676597ab !important;
  --icon-color-hover: #afbac4ff !important;
  --icon-color-focused: #9a8ff1cf !important;
  --code-background: #060609ff !important;
  --code-normal: #b4c4f4e6 !important;
  --code-comment: #282948de !important;
  --code-function: #f2cdcdff !important;
  --code-keyword: #4a5585ff !important;
  --code-string: #c6d4cbee !important;
  --code-value: #7bc2dfff !important;
  --code-tag: #c0c7e8ff !important;
  --h1-color: #b5bdcbff !important;
  --h2-color: #b5bdcbff !important;
  --h3-color: #b5bdcbff !important;
  --h4-color: #b5bdcbff !important;
  --h5-color: #b5bdcbff !important;
  --h6-color: #b5bdcbff !important;

  --code-operator: #adaca2ff !important;
  --cursor-line-background: #19163154 !important;
  --editor-foreground: #b4c4f4e6 !important;
  --blockquote-background-color: #10101bff !important;
  --blockquote-border-color: #52559e14 !important;
  --hr-color: #14151ee6 !important;
  --prompt-border-color: #52559e14 !important;
  --prompt-results-background: #07070944 !important;
  --prompt-results-border-color: #52559e14 !important;
  --caret-color: #9a8ff1cf !important;
  --editor-background: #09090fcc !important;
  --input-shadow: none !important;
  --text-error: #d96a92ff !important;
  --text-warning: #ebd8bee8 !important;
  --text-success: #ccf1acff !important;
  --text-on-accent: #c9d8ffd1 !important;
  --callout-border-width: 1px !important;
  --callout-radius: 8px !important;
  --font-text-size: 16px !important;
  --font-small: 13px !important;
  --cards-min-width: 180px !important;
  --cards-max-width: 1fr !important;
  --cards-mobile-width: 180px !important;
  --cards-image-height: 400px !important;
  --cards-padding: 1.2em !important;
  --cards-image-fit: contain !important;
  --cards-background: transparent !important;
  --cards-border-width: 1px !important;
  --cards-aspect-ratio: auto !important;
  --cards-columns: repeat(auto-fit, minmax(var(--cards-min-width), var(--cards-max-width))) !important;
  --image-radius: 8px !important;
  --img-grid-fit: cover !important;
  --img-grid-background: transparent !important;
  --image-grid-fit: var(--img-grid-fit) !important;
  --image-grid-background: var(--img-grid-background) !important;
  --img-grid-gap: 0.5rem !important;
  --metadata-label-text-color: #2a2d4dff !important;
  --metadata-input-background: #100f1cd6 !important;
  --metadata-input-text-color: #a8adc9c2 !important;
  --metadata-input-text-color-active: #a8adc9c2 !important;
  --metadata-input-text-color-placeholder: #555972c2 !important;
  --metadata-input-background-hover: #10101bff !important;
  --metadata-input-border-color: #52559e14 !important;
}`;

// ----------------------------------------------------------------------------
// App style declarations — theme.src.css lines 397-703
// (blog-post layout + file-explorer hygiene; kept verbatim so the snippet



const translucentChromeStyles = `/* Opaque app chrome keeps macOS translucency from washing out the navbar. */
.is-translucent .workspace-ribbon.mod-left,
.is-translucent .workspace-ribbon.mod-right,
.is-translucent .workspace-tab-header-container,
.is-translucent .workspace-tabs,
.is-translucent .titlebar {
  background-color: #070709 !important;
}`;

const sourceModeHeadingStyles = `/* Source mode (CM6) heading colors — Obsidian's .HyperMD-header-* / .cm-header-*
 * selectors inherit --h*-color, but some base themes override them with higher
 * specificity. These rules ensure the blended color applies in source mode too. */
.markdown-source-view.mod-cm6 .HyperMD-header-1,
.markdown-source-view.mod-cm6 .cm-header-1 { color: #cbd5e4ff !important; }
.markdown-source-view.mod-cm6 .HyperMD-header-2,
.markdown-source-view.mod-cm6 .cm-header-2 { color: #cbd5e4ff !important; }
.markdown-source-view.mod-cm6 .HyperMD-header-3,
.markdown-source-view.mod-cm6 .cm-header-3 { color: #cbd5e4ff !important; }
.markdown-source-view.mod-cm6 .HyperMD-header-4,
.markdown-source-view.mod-cm6 .cm-header-4 { color: #cbd5e4ff !important; }
.markdown-source-view.mod-cm6 .HyperMD-header-5,
.markdown-source-view.mod-cm6 .cm-header-5 { color: #cbd5e4ff !important; }
.markdown-source-view.mod-cm6 .HyperMD-header-6,
.markdown-source-view.mod-cm6 .cm-header-6 { color: #cbd5e4ff !important; }`;


const noteContentTextStyles = `/* Note content text — dimmed slightly relative to UI text-normal.
 * Scoped to reading view and CM6 source editor content only so nav, tabs,
 * and other chrome retain the brighter --text-normal. */
.markdown-preview-view,
.markdown-rendered {
  --text-normal: #9aa8b4ff !important;
  --text-muted: #5c5b87b3 !important;
  --text-faint: #272946ff !important;
  font-weight: 380;
}
.markdown-preview-view pre code,
.markdown-preview-view code,
.markdown-rendered pre code,
.markdown-rendered code {
  --code-normal: #a1aed9e9 !important;
}
.markdown-source-view.mod-cm6 .cm-content,
.markdown-source-view.mod-cm6 .cm-line {
  color: #9aa8b4ff !important;
}
.markdown-source-view.mod-cm6 .cm-content .cm-hmd-indenter,
.markdown-source-view.mod-cm6 .cm-content .cm-formatting {
  color: #5c5b87b3 !important;
}`;
const appStyles = `/* Blog-post layout — mirrors theme.src.css so reading view and published
 * site share content-area values. Blog-post --blog-* tokens are defined in
 * the shared palette above. */

:is(.markdown-preview-view,
  .markdown-rendered,
  .markdown-source-view.mod-cm6).blog-post,
body.blog-post :is(.markdown-preview-view, .markdown-rendered, .markdown-source-view.mod-cm6) {
  color: var(--blog-text);
  background: var(--blog-background);
  --file-line-width: 700px;
}

.markdown-source-view.mod-cm6.blog-post,
body.blog-post .markdown-source-view.mod-cm6 {
  --source-font-text-size: var(--font-text-size);
  --source-line-height: 1.68;
  --source-syntax: color-mix(in srgb, var(--blog-muted) 72%, transparent);
  --source-active-line: color-mix(in srgb, var(--blog-surface) 78%, transparent);
  color: var(--blog-text);
  background: var(--blog-background);
  font-family: var(--blog-font-family);
}

.markdown-source-view.mod-cm6.blog-post .cm-editor,
body.blog-post .markdown-source-view.mod-cm6 .cm-editor,
.markdown-source-view.mod-cm6.blog-post .cm-scroller,
body.blog-post .markdown-source-view.mod-cm6 .cm-scroller {
  color: var(--blog-text);
  background: var(--blog-background);
  font-family: var(--blog-font-family);
  font-size: var(--source-font-text-size);
  line-height: var(--source-line-height);
}

.markdown-source-view.mod-cm6.blog-post .cm-contentContainer,
body.blog-post .markdown-source-view.mod-cm6 .cm-contentContainer {
  max-width: var(--blog-feed-line-width);
  margin-inline: auto;
  width: 100%;
}

.markdown-source-view.mod-cm6.blog-post .cm-content,
body.blog-post .markdown-source-view.mod-cm6 .cm-content {
  max-width: var(--file-line-width);
  margin-inline: auto;
  padding: 0 0 6rem !important;
  color: var(--blog-text);
  font-family: var(--blog-font-family);
  font-size: var(--source-font-text-size);
  font-weight: 360;
  line-height: var(--source-line-height);
  letter-spacing: -0.011em;
  caret-color: var(--blog-link);
}

.markdown-source-view.mod-cm6.blog-post .cm-line,
body.blog-post .markdown-source-view.mod-cm6 .cm-line {
  padding-inline: 0;
  color: var(--blog-text);
  line-height: var(--source-line-height);
}

.markdown-source-view.mod-cm6.blog-post .cm-active,
body.blog-post .markdown-source-view.mod-cm6 .cm-active {
  position: relative;
  overflow: visible;
}

.markdown-source-view.mod-cm6.blog-post .cm-active.cm-gutterElement::after,
body.blog-post .markdown-source-view.mod-cm6 .cm-active.cm-gutterElement::after {
  content: "";
  z-index: -1;
  background: hsla(240, 58%, 6%, 0.8);
  border-radius: 3px;
  position: absolute;
  top: 0;
  left: 4px;
  bottom: 0;
  right: 0px;
}

.markdown-source-view.mod-cm6.blog-post:not(.is-live-preview) :is(.cm-formatting,
  .cm-formatting-header,
  .cm-formatting-list,
  .cm-formatting-quote,
  .cm-formatting-link,
  .cm-url),
body.blog-post .markdown-source-view.mod-cm6:not(.is-live-preview) :is(.cm-formatting,
  .cm-formatting-header,
  .cm-formatting-list,
  .cm-formatting-quote,
  .cm-formatting-link,
  .cm-url) {
  color: var(--source-syntax);
  font-family: var(--font-monospace);
  font-size: 0.86em;
  font-weight: 400;
}

.markdown-source-view.mod-cm6.blog-post :is(.HyperMD-header, .cm-header),
body.blog-post .markdown-source-view.mod-cm6 :is(.HyperMD-header, .cm-header) {
  color: #fff;
  font-family: var(--blog-font-family);
  font-weight: 680;
  letter-spacing: -0.035em;
  line-height: 1.12;
}

.markdown-source-view.mod-cm6.blog-post :is(.HyperMD-header-1, .cm-header-1),
body.blog-post .markdown-source-view.mod-cm6 :is(.HyperMD-header-1, .cm-header-1) {
  font-size: clamp(2rem, 4vw, 3.1rem);
}

.markdown-source-view.mod-cm6.blog-post :is(.HyperMD-header-2, .cm-header-2),
body.blog-post .markdown-source-view.mod-cm6 :is(.HyperMD-header-2, .cm-header-2) {
  font-size: 1.65rem;
}

.markdown-source-view.mod-cm6.blog-post :is(.cm-strong, .cm-strong .cm-formatting),
body.blog-post .markdown-source-view.mod-cm6 :is(.cm-strong, .cm-strong .cm-formatting) {
  color: #fff;
  font-weight: 650;
}

.markdown-source-view.mod-cm6.blog-post :is(.cm-em, .cm-em .cm-formatting),
body.blog-post .markdown-source-view.mod-cm6 :is(.cm-em, .cm-em .cm-formatting) {
  color: color-mix(in srgb, var(--blog-text) 86%, var(--blog-muted));
}

.markdown-source-view.mod-cm6.blog-post :is(.cm-link, .cm-hmd-internal-link),
body.blog-post .markdown-source-view.mod-cm6 :is(.cm-link, .cm-hmd-internal-link) {
  color: var(--blog-link);
  text-decoration-color: color-mix(in srgb, var(--blog-link) 32%, transparent);
  text-underline-offset: 0.18em;
}

.markdown-source-view.mod-cm6.blog-post :is(.cm-inline-code, .HyperMD-codeblock, .cm-hmd-codeblock),
body.blog-post .markdown-source-view.mod-cm6 :is(.cm-inline-code, .HyperMD-codeblock, .cm-hmd-codeblock) {
  color: #d8d8ff;
  background: color-mix(in srgb, var(--blog-surface) 76%, transparent);
  font-family: var(--font-monospace);
  font-size: 0.92em;
}

.markdown-source-view.mod-cm6.blog-post .HyperMD-quote,
body.blog-post .markdown-source-view.mod-cm6 .HyperMD-quote {
  color: var(--blog-muted);
  border-left: 3px solid #3f3f46;
  padding-left: 1.1rem;
}

.markdown-reading-view h1 {
  font-family:
    "Inter Variable", ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji",
    "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
}

:is(.markdown-preview-view, .markdown-rendered).blog-post .markdown-preview-sizer,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) {
  position: relative;
  isolation: isolate;
  max-width: var(--file-line-width);
  margin-inline: auto;
  padding: clamp(2rem, 6vw, 5rem) clamp(1.25rem, 5vw, 4rem) 6rem;
  font-family: var(--blog-font-family);
}

.markdown-source-view.mod-cm6.source-mode-raw:not(.blog-post) .cm-scroller,
body:not(.blog-post) .markdown-source-view.mod-cm6.source-mode-raw .cm-scroller {
  padding: clamp(2rem, 6vw, 5rem) clamp(1.25rem, 5vw, 4rem) 6rem !important;
}

:is(.markdown-preview-view, .markdown-rendered, .markdown-source-view.mod-cm6).blog-post .inline-title,
body.blog-post :is(.markdown-preview-view, .markdown-rendered, .markdown-source-view.mod-cm6) .inline-title {
  max-width: var(--file-line-width);
  margin: 2.4rem auto 2rem 0;
  font-family: var(--blog-font-family);
  font-size: 32px;
  font-weight: 680;
  line-height: 1.02;
}

.markdown-source-view.mod-cm6.blog-post .inline-title,
body.blog-post .markdown-source-view.mod-cm6 .inline-title {
  width: min(100%, var(--file-line-width));
  margin: 2.4rem auto 2rem;
  padding-inline: 0;
  color: #fff;
}

:is(.markdown-preview-view, .markdown-rendered).blog-post :is(p, ul, ol, blockquote),
body.blog-post :is(.markdown-preview-view, .markdown-rendered) :is(p, ul, ol, blockquote) {
  max-width: var(--file-line-width);
  margin-inline: auto;
  color: var(--blog-text);
  font-family: var(--blog-font-family);
  font-size: var(--font-text-size);
  line-height: var(--line-height-normal);
}

:is(.markdown-preview-view, .markdown-rendered).blog-post p,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) p {
  margin-block: var(--p-spacing);
}

:is(.markdown-preview-view, .markdown-rendered).blog-post :is(h1, h2, h3, h4, h5, h6),
body.blog-post :is(.markdown-preview-view, .markdown-rendered) :is(h1, h2, h3, h4, h5, h6) {
  max-width: var(--file-line-width);
  margin-inline: auto;
  font-family: var(--blog-font-family);
  font-feature-settings:
    "calt",
    "liga",
    "ss01",
    "cv01" 2,
    "cv31" 1,
    "wdth" 100,
    "wght" 500;
  letter-spacing: -0.01rem;
}

:is(.markdown-preview-view, .markdown-rendered).blog-post h1,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) h1 {
  font-size: var(--h1-size);
}

:is(.markdown-preview-view, .markdown-rendered).blog-post h2,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) h2 {
  margin-top: 3.2rem;
  padding-top: 1rem;
  border-top: 1px solid var(--blog-border);
}

:is(.markdown-preview-view, .markdown-rendered).blog-post a,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) a {
  color: var(--blog-link);
  text-underline-offset: 0.18em;
}

:is(.markdown-preview-view, .markdown-rendered).blog-post blockquote,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) blockquote {
  padding: 0.35rem 0 0.35rem 1.35rem;
  color: var(--blog-muted);
  font-size: 1.15em;
  border-left: 3px solid #3f3f46;
}

:is(.markdown-preview-view, .markdown-rendered).blog-post img,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) img {
  display: block;
  width: min(100%, 920px);
  max-width: none;
  margin: 2.25rem auto;
  border-radius: calc(var(--image-radius) * 1.5);
}

:is(.markdown-preview-view, .markdown-rendered).blog-post hr,
body.blog-post :is(.markdown-preview-view, .markdown-rendered) hr {
  max-width: 8rem;
  margin: 3rem auto;
  border-color: var(--blog-border);
}

/* Hide tooling/theme files from the Obsidian file explorer */
.nav-file:has(.nav-file-title[data-path^="publish"]),
.nav-file:has(.nav-file-title[data-path^="theme"]),
.nav-file:has(.nav-file-title[data-path^="package"]) {
  display: none;
}`;

/**
 * Full override block appended after the integration's generated variables.
 * Order matters: :root palette → callouts → .theme-dark chrome → app styles.
 */
export const darkmatterObsidianOverrides = [
	rootPalette,
	calloutMapping,
	themeDarkBlock,
	sourceModeHeadingStyles,
	noteContentTextStyles,
	translucentChromeStyles,
	appStyles,
].join("\n\n");
