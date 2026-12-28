// Builds a copy of the app whose provider can be broken, then serves it.
import { execFileSync, spawn } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

const port = process.argv[2];
const root = process.cwd();
const copy = mkdtempSync(join(tmpdir(), "wattline-failure-"));
const skipped = new Set([
  ".git",
  ".next",
  ".claude",
  ".audit",
  "node_modules",
  "test-results",
  "playwright-report",
]);

cpSync(root, copy, {
  recursive: true,
  filter: (source) => !skipped.has(relative(root, source).split(sep)[0]),
});
cpSync(
  join(root, "e2e-failure/failing-composition.ts"),
  join(copy, "src/server/composition.ts"),
);

const run = (...args) =>
  execFileSync("pnpm", args, { cwd: copy, stdio: "inherit" });
run("install", "--frozen-lockfile", "--prefer-offline");
run("build");

const server = spawn("pnpm", ["start", "-p", port], {
  cwd: copy,
  stdio: "inherit",
});
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
