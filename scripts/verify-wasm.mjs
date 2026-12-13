import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const version = "0.2.10-vsa.1";
const name = "opencut-wasm";
const vendor = join(root, "vendor", name, version);
const archive = name + "-" + version + ".tgz";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const read = path => {
	assert(lstatSync(path).isFile(), "Expected regular file: " + path);
	return readFileSync(path);
};

function verify(mode) {
	assert(["pre", "post"].includes(mode), "Usage: node scripts/verify-wasm.mjs pre|post");
	assert.equal(digest(read(join(vendor, archive))),
		"f9946d9691c7d723b4227d85984c5ff558913933be131caf9c18db51c170030b", "Unexpected archive");
	const manifest = read(join(vendor, "PACKAGE-CONTENTS.sha256")).toString().replaceAll("\r\n", "\n");
	assert.equal(digest(manifest),
		"c40048d56407a5907f141e968a7121ac8f05b1f0449dee6f6eccac36f54b2d29", "Unexpected inventory");
	if (mode === "pre") return;

	const pkg = join(root, "node_modules", name);
	const web = join(root, "apps", "web");
	assert(!existsSync(join(web, "node_modules", name)), "Unexpected web copy");
	assert.equal(realpathSync(pkg), pkg, "Redirected package");
	for (const dir of [root, web]) {
		const entry = createRequire(join(dir, "package.json")).resolve(name);
		assert.equal(entry, join(pkg, "opencut_wasm.js"), "Unexpected entry from " + dir);
	}
	const info = JSON.parse(read(join(pkg, "package.json")));
	assert.equal(info.name, name);
	assert.equal(info.version, version, "Unexpected version");
	const files = manifest.trimEnd().split("\n").map(line => line.split("  "));
	assert.deepEqual(readdirSync(pkg).sort(), files.map(([, file]) => file).sort(), "Unexpected files");
	for (const [hash, file] of files) {
		assert.equal(digest(read(join(pkg, file))), hash, "SHA-256 mismatch: " + file);
	}
}

verify(process.argv[2]);
console.log(name, version, process.argv[2], "OK");

