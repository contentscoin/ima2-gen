import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

function readScript(name) {
  return readFileSync(join(root, "scripts", name), "utf8");
}

describe("dev scripts contract", () => {
  it("dev.mjs builds UI with dev flags then watches server.ts via local tsx", () => {
    const dev = readScript("dev.mjs");
    const pkg = readFileSync(join(root, "package.json"), "utf8");

    assert.match(pkg, /"dev": "node scripts\/dev\.mjs"/);
    assert.match(dev, /ui:build/);
    assert.match(dev, /VITE_IMA2_DEV/);
    assert.match(dev, /node_modules.*\.bin.*tsx/);
    assert.match(dev, /watch", "server\.ts"/);
    assert.doesNotMatch(dev, /--watch", "server\.js"/);
  });

  it("run-tests.mjs builds missing server/cli emit before node:test", () => {
    const runner = readScript("run-tests.mjs");

    assert.match(runner, /ensureEmitArtifacts/);
    assert.match(runner, /build:server/);
    assert.match(runner, /build:cli/);
    assert.match(runner, /--import", "tsx", "--test"/);
  });
});
