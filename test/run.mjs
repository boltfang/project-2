// Starts Vitest from the project's canonical path.
//
// VS Code terminals on Windows can report the project as "c:\..." instead of "C:\...".
// Vitest then gets loaded twice and every file fails with "Vitest failed to find the runner".
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";

const here = realpathSync.native(import.meta.dirname);
const root = path.dirname(here.replace(/^[a-z]:/, (drive) => drive.toUpperCase()));
const vitest = path.join(root, "node_modules", "vitest", "vitest.mjs");

const { status, error } = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});
if (error) throw error;
process.exit(status ?? 1);
