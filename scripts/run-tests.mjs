#!/usr/bin/env node
// Cross-platform test runner. Avoids shell glob expansion differences
// between bash (linux/macos), pwsh (windows), and cmd.
import { existsSync, readdirSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { join } from "node:path";

const testDir = "tests";
const files = readdirSync(testDir)
  .filter((f) => /\.test\.[cm]?[jt]s$/.test(f))
  .map((f) => join(testDir, f))
  .sort();

if (files.length === 0) {
  console.error(`No test files found in ${testDir}/`);
  process.exit(1);
}

function ensureEmitArtifacts() {
  const needsServer = !existsSync("server.js") || !existsSync(join("lib", "composerSnapshot.js"));
  const needsCli = !existsSync(join("bin", "ima2.js"));
  if (!needsServer && !needsCli) return;

  console.log("[test] building emitted JS (server/cli) for contract tests …");
  if (needsServer) {
    const serverBuild = spawnSync("npm", ["run", "build:server"], { stdio: "inherit", shell: process.platform === "win32" });
    if (serverBuild.status !== 0) process.exit(serverBuild.status ?? 1);
  }
  if (needsCli) {
    const cliBuild = spawnSync("npm", ["run", "build:cli"], { stdio: "inherit", shell: process.platform === "win32" });
    if (cliBuild.status !== 0) process.exit(cliBuild.status ?? 1);
  }
}

ensureEmitArtifacts();

const child = spawn(process.execPath, ["--import", "tsx", "--test", ...files], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
