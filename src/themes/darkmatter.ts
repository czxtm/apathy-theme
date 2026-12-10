/**
 * Darkmatter theme — Minted syntax with the darkmatter Obsidian UI palette.
 *
 * This is a duplicate of the Minted theme whose UI primitives (surfaces,
 * foregrounds, borders, accent, selection, status) are overridden with the
 * primary colors and styles from ~/git/darkmatter/obsidian so the generated
 * Obsidian snippet and Publish theme match the darkmatter vault exactly.
 *
 * Syntax highlighting is inherited unchanged from Minted — only the Obsidian
 * chrome (backgrounds, text, borders, accent, callout status colors) is
 * rebased onto the darkmatter palette.
 */

import { Color } from "@/core/color";
import {
	type ColorLike,
	type ThemeDefinition,
	type UserInterface,
	Variant,
} from "./types";
import { minted } from "./minted";

// ============================================================================
// Darkmatter primary palette
//
// Values are lifted verbatim from ~/git/darkmatter/obsidian/theme.common.css
// (:root block) and theme.src.css (.theme-dark block) so the Obsidian
// integration — which reads ui.backgrounds.*, ui.foregrounds.*, ui.borders.*,
// ui.accent.*, ui.selection.*, ui.highlights.*, ui.status.* — emits the
// exact darkmatter primary colors.
// ============================================================================

/** Opaque accent purple — --ax1 / --text-accent in darkmatter */
const accentPrimary = new Color("#9a8ff1cf");
/** Hover-lifted accent — --ax2 / --text-accent-hover in darkmatter */
const accentHover = new Color("#a59afdcf");

// --- Surfaces (--bg1 / --bg2 / --bg3 in theme.common.css) ---
const bgBase = new Color("#09090b"); // --bg1
const bgSurface = new Color("#07070944"); // --bg2 (semi-transparent)
const bgRaised = new Color("#10101bff"); // --bg3

// Editor/titlebar surfaces from theme.src.css .theme-dark
const bgDarker = new Color("#07070eff"); // --background-primary-alt
const bgCodeBlock = new Color("#060609ff"); // --code-background
const bgOverlay = new Color("#3a3f541a"); // --background-modifier-cover

// --- Foregrounds (--tx1..--tx4 in theme.common.css) ---
const txDefault = new Color("#c9d8ffd1"); // --tx1 (primary text on surfaces)
const txMuted = new Color("#676597ab"); // --tx2 (muted/secondary)
const txSubtle = new Color("#2a2d4dff"); // --tx3 (faint)
const txEditor = new Color("#b4c4f4e6"); // --tx4 (code/editor foreground)

// theme.src.css overrides --text-normal to a softer slate for the app
const textNormal = new Color("#afbac4");

// --- Borders (--ui1 / --ui2 / --ui3 in theme.common.css) ---
const borderSubtle = new Color("#14151ee6"); // --ui1 (divider)
const borderDefault = new Color("#52559e14"); // --ui2
const borderActive = new Color("#4b3f8166"); // --ui3

// --- Selection / highlight (--hl1 in theme.common.css) ---
const selection = new Color("#2d3143f3"); // --hl1

// --- Status colors (callout / interactive semantic colors) ---
const statusError = new Color("#d96a92ff"); // --color-red
const statusWarning = new Color("#ebd8bee8"); // --color-orange/--color-yellow
const statusSuccess = new Color("#ccf1acff"); // --color-green
const statusInfo = new Color("#93a7e6f0"); // --color-cyan

// ============================================================================
// UI override — only the primitives the Obsidian integration reads.
// Everything else (git, cursor, icons, menus, …) is inherited from Minted.
// ============================================================================

const darkmatterUI: UserInterface<ColorLike> = {
	...minted.ui,

	backgrounds: {
		...minted.ui.backgrounds,
		base: bgBase,
		darker: bgDarker,
		surface: bgSurface,
		raised: bgRaised,
		overlay: bgOverlay,
		codeBlock: bgCodeBlock,
	},

	foregrounds: {
		...minted.ui.foregrounds,
		default: textNormal,
		muted: txMuted,
		subtle: txSubtle,
		accent: accentPrimary,
		focused: accentHover,
	},

	borders: {
		...minted.ui.borders,
		default: borderDefault,
		active: borderActive,
		subtle: borderSubtle,
		separator: borderSubtle,
	},

	accent: {
		...minted.ui.accent,
		primary: accentPrimary,
		primaryForeground: txDefault,
		secondary: accentHover,
	},

	selection: {
		...minted.ui.selection,
		background: selection,
		backgroundActive: selection,
	},

	highlights: {
		...(minted.ui.highlights as NonNullable<typeof minted.ui.highlights>),
		activeLine: {
			background: selection,
		},
		word: {
			...minted.ui.highlights?.word,
			background: selection,
		},
		selection: {
			backgroundInactive:
				minted.ui.highlights?.selection?.backgroundInactive ?? selection,
			backgroundActive: selection,
		},
	},

	status: {
		...minted.ui.status,
		error: {
			...minted.ui.status.error,
			foreground: statusError,
		},
		warning: {
			...minted.ui.status.warning,
			foreground: statusWarning,
		},
		info: {
			...minted.ui.status.info,
			foreground: statusInfo,
		},
		success: {
			...minted.ui.status.success,
			foreground: statusSuccess,
		},
	},
};

// ============================================================================
// Theme assembly — Minted syntax + darkmatter UI, new variant + name.
//
// We merge into the already-normalized Minted ThemeDefinition (which carries
// the derived `tokens`) rather than re-running normalizeTheme, so we only
// override the scalar identity fields and the UI primitives the Obsidian
// integration reads. editor.foreground is repointed at --tx4 so the Publish
// integration's --tx4 (code text) matches the darkmatter editor plane.
// ============================================================================

export const darkmatter: ThemeDefinition = {
	...minted,
	variant: Variant.Default,
	name: "apathy /// darkmatter",
	background: bgBase,
	ui: darkmatterUI as typeof minted.ui,
	extraColors: {
		...minted.extraColors,
		"editor.foreground": txEditor.render(),
	},
};

export default darkmatter;