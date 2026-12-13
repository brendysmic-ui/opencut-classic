import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = "vendor/opencut-wasm/0.2.10-vsa.1";
const packageDir = "node_modules/opencut-wasm";
const script = "scripts/verify-wasm.mjs";

for (const [label, mode, change, error] of [
	["valid archive", "pre"],
	["valid installation", "post"],
	["corrupt archive", "pre", (_, v) => appendFileSync(join(v, "opencut-wasm-0.2.10-vsa.1.tgz"), "!"), /Unexpected archive/],
	["modified inventory", "pre", (_, v) => appendFileSync(join(v, "PACKAGE-CONTENTS.sha256"), "!"), /Unexpected inventory/],
	["missing types", "post", p => rmSync(join(p, "opencut_wasm.d.ts")), /Unexpected files/],
	["corrupt binary", "post", p => appendFileSync(join(p, "opencut_wasm_bg.wasm"), "!"), /SHA-256 mismatch/],
	["modified binding", "post", p => appendFileSync(join(p, "opencut_wasm_bg.js"), "!"), /SHA-256 mismatch/],
	["wrong version", "post", p => {
		const path = join(p, "package.json");
		writeFileSync(path, readFileSync(path, "utf8").replace("0.2.10-vsa.1", "0.2.10"));
	}, /Unexpected version/],
	["shadow package", "post", (p, _, temp) => cpSync(p, join(temp, "apps/web", packageDir), { recursive: true }), /Unexpected web copy/],
]) {
	test(label, t => {
		const temp = mkdtempSync(join(tmpdir(), "verify-wasm-"));
		t.after(() => rmSync(temp, { recursive: true, force: true }));
		mkdirSync(join(temp, "apps/web"), { recursive: true });
		for (const item of [script, dir, packageDir]) {
			cpSync(join(root, item), join(temp, item), { recursive: true });
		}
		change?.(join(temp, packageDir), join(temp, dir), temp);
		const result = spawnSync(process.execPath, [join(temp, script), mode], { encoding: "utf8" });
		assert.equal(result.status, error ? 1 : 0, result.stderr);
		if (error) assert.match(result.stderr, error);
	});
}

