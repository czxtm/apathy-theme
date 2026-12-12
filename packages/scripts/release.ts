import { existsSync } from "node:fs";

const args = Bun.argv.slice(2);

function run(
	cmd: string[],
	options?: { inherit?: boolean },
): { exitCode: number; stdout: string; stderr: string } {
	const result = Bun.spawnSync(cmd, {
		stdin: options?.inherit ? "inherit" : "ignore",
		stdout: options?.inherit ? "inherit" : "pipe",
		stderr: options?.inherit ? "inherit" : "pipe",
	});

	return {
		exitCode: result.exitCode,
		stdout: options?.inherit ? "" : result.stdout.toString().trim(),
		stderr: options?.inherit ? "" : result.stderr.toString().trim(),
	};
}

function runOrThrow(cmd: string[]): string {
	const result = run(cmd);
	if (result.exitCode !== 0) {
		throw new Error(
			`${cmd.join(" ")} failed (${result.exitCode}): ${result.stderr || result.stdout}`,
		);
	}
	return result.stdout;
}

function resolveJjBookmark(): string | null {
	for (const rev of ["@", "@-"]) {
		const out = run([
			"jj",
			"log",
			"-r",
			rev,
			"--no-graph",
			"-T",
			'local_bookmarks.map(|b| b.name()).join("\\n")',
		]);
		if (out.exitCode !== 0 || !out.stdout) continue;
		const bookmarks = out.stdout
			.split("\n")
			.map((line) => line.trim())
			.filter(Boolean);
		if (bookmarks.includes("main")) return "main";
		if (bookmarks.length === 1) return bookmarks[0] ?? null;
		if (bookmarks.length > 1) {
			throw new Error(
				`Multiple jj bookmarks on ${rev} (${bookmarks.join(", ")}). Pass a bookmark or attach git HEAD explicitly.`,
			);
		}
	}
	return null;
}

function isHeadDetached(): boolean {
	return run(["git", "symbolic-ref", "--quiet", "HEAD"]).exitCode !== 0;
}

async function main(): Promise<void> {
	const isJjColocated = existsSync(".jj") && existsSync(".git");

	if (!isJjColocated || !isHeadDetached()) {
		const res = run(["bunx", "release-it", ...args], { inherit: true });
		process.exit(res.exitCode);
	}

	const workingCopyEmpty =
		run(["jj", "log", "-r", "@", "--no-graph", "-T", "empty"]).stdout ===
		"true";
	const workingCopyChanges = run(["jj", "diff", "--summary"]).stdout;
	if (!workingCopyEmpty || workingCopyChanges.length > 0) {
		console.error(
			"jj working copy (@) has uncommitted changes. Describe/commit them before releasing.",
		);
		process.exit(1);
	}

	const bookmark = resolveJjBookmark();
	if (!bookmark) {
		console.error(
			"No jj bookmark found on @ or @-. Move a bookmark (e.g. `jj bookmark set main -r @-`) before releasing.",
		);
		process.exit(1);
	}

	const originalHead = runOrThrow(["git", "rev-parse", "HEAD"]);
	const bookmarkTarget = runOrThrow([
		"git",
		"rev-parse",
		`refs/heads/${bookmark}`,
	]);

	// Keep the working tree matching `bookmark` when attaching HEAD so git's index/tree stay clean.
	if (bookmarkTarget !== originalHead) {
		const diff = run(["git", "diff", "--quiet", originalHead, bookmarkTarget]);
		if (diff.exitCode !== 0) {
			console.error(
				`git HEAD (${originalHead.slice(0, 7)}) differs from bookmark '${bookmark}' (${bookmarkTarget.slice(0, 7)}). Sync them with jj first (e.g. \`jj bookmark set ${bookmark} -r @-\`).`,
			);
			process.exit(1);
		}
	}

	let releaseExitCode = 1;
	try {
		runOrThrow(["git", "symbolic-ref", "HEAD", `refs/heads/${bookmark}`]);
		// Reset index to match the attached branch ref without touching working files.
		runOrThrow(["git", "reset", "--quiet", "HEAD"]);

		const res = run(["bunx", "release-it", ...args], { inherit: true });
		releaseExitCode = res.exitCode;
	} finally {
		const newHead = run(["git", "rev-parse", "HEAD"]).stdout || originalHead;
		// Always return git HEAD to detached state (jj's expected colocated state) and sync jj.
		run(["git", "checkout", "--detach", "--quiet", newHead]);
		run(["jj", "git", "import"]);
		if (releaseExitCode === 0 && newHead !== originalHead) {
			run(["jj", "new", bookmark]);
		}
	}

	process.exit(releaseExitCode);
}

main().catch((err) => {
	console.error(err instanceof Error ? err.message : String(err));
	process.exit(1);
});
