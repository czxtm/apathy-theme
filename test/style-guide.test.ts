import { describe, expect, test } from "bun:test";
import { generateStyleGuideHTML } from "../src/integrations/style-guide";
import { apathy } from "../src/themes/apathy";
import { minted } from "../src/themes/minted";

describe("theme style guide", () => {
	test("renders a self-contained, switchable guide from registered themes", () => {
		const html = generateStyleGuideHTML([
			{ theme: minted, slug: "minted" },
			{ theme: apathy, slug: "apathy" },
		]);

		expect(html).toContain('<select id="theme-selector"');
		expect(html).toContain('value="minted"');
		expect(html).toContain('value="apathy"');
		expect(html).toContain("Core UI palette");
		expect(html).toContain("Foundation palette");
		expect(html).toContain("Syntax specimen");
		expect(html).toContain("Syntax reference");
		expect(html).toContain('data-token="comment"');
		expect(html).toContain("window.location.hash");
		expect(html).toContain("--theme-background");
		expect(html).not.toMatch(/<(?:link|script)[^>]+(?:href|src)=/i);
	});

	test("explains when a normalized theme has no named source palette", () => {
		const html = generateStyleGuideHTML([{ theme: minted, slug: "minted" }]);

		expect(html).toContain(
			"This normalized theme does not expose named source colors.",
		);
	});
});
