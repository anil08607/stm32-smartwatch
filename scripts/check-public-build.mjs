import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	renameSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
const config = JSON.parse(readFileSync("tscircuit.config.json"));
const copper = JSON.parse(readFileSync("routing/native-copper.json"));
// Exercise the actual hosted site command, including packaging and previews.
assert.equal(config.buildCommand, "bun run build:site");
// The CLI reuses old 3D previews. Keep prior outputs out of the new site.
if (existsSync("dist")) {
	mkdirSync("build", { recursive: true });
	renameSync("dist", `${mkdtempSync("build/previous-site-")}/dist`);
}
const started = Date.now();
const result = spawnSync("bun", ["run", "build:site"], {
	encoding: "utf8",
	maxBuffer: 16 * 1024 * 1024,
});
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
assert.equal(result.status, 0, "Public multi-entry build failed");
assert(
	!/Warning:|Build error:|Fatal error|Failed to generate/.test(
		result.stdout + result.stderr,
	),
);
function fresh(path) {
	assert(statSync(path).mtimeMs >= started, `${path}: stale CLI output`);
	return readFileSync(path);
}
const html = fresh("dist/index.html").toString();
assert.match(
	html,
	/src="https:\/\/jscdn\.tscircuit\.com\/@tscircuit\/runframe\/[^"]+\/dist\/standalone\.min\.js"/,
);
assert(
	!existsSync("dist/standalone.min.js"),
	"Local RunFrame bundle cannot be published by the hosted builder",
);
const previewDir = config.previewComponentPath.replace(/\.circuit\.tsx$/, "");
for (const name of ["pcb", "schematic"])
	assert.match(fresh(`dist/${previewDir}/${name}.svg`).toString(), /<svg\b/);
const entries = config.includeBoardFiles.map((file) => {
	const dir = file.replace(/\.circuit\.tsx$/, "");
	assert(
		html.includes(`"./${dir}/circuit.json"`),
		`${file}: missing viewer link`,
	);
	assert.equal(fresh(`dist/${dir}/3d.png`).readUInt32BE(0), 0x89504e47);
	const bytes = fresh(`dist/${dir}/circuit.json`);
	const c = JSON.parse(bytes);
	assert.deepEqual(
		c.filter((x) => /error|warning/.test(x.type)),
		[],
	);
	assert.equal(
		c.filter((x) => x.type === "pcb_trace").length,
		copper.tracks.length,
	);
	assert.equal(
		c.filter((x) => x.type === "pcb_via").length,
		copper.vias.length,
	);
	const mechanical = c.filter(
		(x) =>
			x.type === "cad_component" &&
			x.model_glb_url?.startsWith("data:model/gltf-binary;base64,"),
	);
	assert.equal(
		mechanical.length,
		file === "pcb.circuit.tsx"
			? 0
			: JSON.parse(readFileSync("mechanical/assembly-model.json")).parts.length,
	);
	return {
		file,
		mechanical_parts: mechanical.length,
		circuit_sha256: createHash("sha256").update(bytes).digest("hex"),
	};
});
writeFileSync(
	"docs/checks/public-build.json",
	JSON.stringify(
		{
			command: config.buildCommand,
			html_sha256: createHash("sha256").update(html).digest("hex"),
			entries,
			diagnostics: 0,
		},
		null,
		2,
	) + "\n",
);
console.log(
	"PASS: hosted entry discovery builds all four views with full routing and every mechanical part.",
);
