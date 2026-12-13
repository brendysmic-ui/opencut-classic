// node --experimental-wasm-modules --test rust/wasm/tests/frame-contract.mjs
// WASM_PACKAGE_DIR selects a bundler package. FRAME_PROBE selects the test-only
// wasm-bindgen --target nodejs wrapper built from frame_contract.rs.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const entry = resolve(
	process.env.WASM_PACKAGE_DIR ?? "node_modules/opencut-wasm",
	"opencut_wasm.js",
);
const { renderFrame } = await import(pathToFileURL(entry));
const probe = process.env.FRAME_PROBE
	? createRequire(import.meta.url)(resolve(process.env.FRAME_PROBE))
	: null;
const needsProbe = {
	skip: probe ? false : "Requires the Rust frame_contract probe",
};

const layer = {
	type: "layer",
	textureId: "image",
	transform: {
		centerX: 960,
		centerY: 540,
		width: 1920,
		height: 1080,
		rotationDegrees: 0,
		flipX: false,
		flipY: false,
	},
	opacity: 1,
	blendMode: "normal",
	effectPassGroups: [],
	mask: null,
};

function blur(sigma) {
	return [
		[1, 0],
		[0, 1],
	].map((direction) => ({
		shader: "gaussian-blur",
		uniforms: { u_sigma: sigma, u_step: 1, u_direction: direction },
	}));
}

function scene(groups = [blur(4)]) {
	return { type: "sceneEffect", effectPassGroups: groups };
}

function frame(...items) {
	return { width: 1920, height: 1080, clear: { color: [0, 0, 0, 1] }, items };
}

// renderFrame deserializes before accessing the GPU. No GPU is initialized here.
// Match the entire thrown value, including errors thrown as strings by Rust.
function expectError(input, message) {
	assert.throws(
		() => renderFrame(input),
		(error) => {
			assert.equal(String(error), message);
			return true;
		},
	);
}

function accepts(input) {
	expectError(
		input,
		"GPU context not initialized. Call initializeGpu() first.",
	);
}

const invalid = "Invalid frame descriptor: Error: ";
const missing = invalid + "missing field `effectPassGroups`";

test("CT-01 layer without scene effects", () => {
	accepts(frame(layer));
});

test("CT-02 camelCase scene with two Blur passes", () => {
	accepts(frame(scene()));
});

test("CT-03 snake_case alone cannot supply the required field", () => {
	expectError(
		frame({ type: "sceneEffect", effect_pass_groups: [blur(4)] }),
		missing,
	);
});

test("CT-04 a flat pass array is not a sequence of groups", () => {
	expectError(
		frame(scene(blur(4))),
		invalid + "invalid type: map, expected a sequence",
	);
});

test("CT-05 scene groups are mandatory", () => {
	expectError(frame({ type: "sceneEffect" }), missing);
});

test(
	"CT-06 group boundaries and pass order survive a round trip",
	needsProbe,
	() => {
		const groups = [blur(2), [...blur(4), ...blur(8)]];
		const output = probe.round_trip_frame(frame(scene(groups)));
		assert.deepEqual(output.items[0].effectPassGroups, groups);
	},
);

test("CT-07 each shader and scalar/vector uniform survives", needsProbe, () => {
	const passes = blur(3.5);
	passes[1].uniforms.u_step = 2;
	const output = probe.round_trip_frame(frame(scene([passes])));
	assert.deepEqual(output.items[0].effectPassGroups, [passes]);
});

test("CT-08 Rust emits only the camelCase scene property", needsProbe, () => {
	assert.deepEqual(probe.serialize_scene_effect(), scene([]));
});

const filtered = { ...layer, effectPassGroups: [blur(2)] };

test("CT-09 layer groups are accepted and dimension checked", () => {
	accepts(frame(filtered));
	expectError(
		frame({ ...layer, effectPassGroups: blur(2) }),
		invalid + "invalid type: map, expected a sequence",
	);
});

test("CT-10 layers and scene effects coexist", () => {
	accepts(frame(filtered, scene(), { ...layer, textureId: "title" }));
});

test("CT-09 layer groups survive a round trip", needsProbe, () => {
	assert.deepEqual(probe.round_trip_frame(frame(filtered)), frame(filtered));
});

test("CT-10 round trip preserves mixed item order", needsProbe, () => {
	const input = frame(filtered, scene(), { ...layer, textureId: "title" });
	assert.deepEqual(probe.round_trip_frame(input), input);
});
