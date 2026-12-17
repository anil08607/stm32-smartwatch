import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { sep } from "node:path";

const read = (file) => JSON.parse(readFileSync(file));
const hash = (file) =>
	createHash("sha256").update(readFileSync(file)).digest("hex");
const manifest = read("release/manifest.json");
const readiness = read("release/readiness.json");
const stock = read("sourcing/stock.json");
const source = hash("routing/source.circuit.json");
assert.equal(manifest.source_sha256, source, "Stale release source");
assert.equal(readiness.source_sha256, source, "Stale order review");
assert.equal(stock.circuit_sha256, source, "Stale inventory evidence");
assert.equal(
	manifest.native_board_sha256,
	hash("hardware/smartwatch-nrf52810.kicad_pcb"),
);
assert.equal(manifest.status, "REVIEW_ONLY_NOT_ORDER_APPROVED");
if (readiness.holds.length) assert.equal(readiness.status, manifest.status);

const files = readdirSync("release", { recursive: true })
	.map((path) => path.split(sep).join("/"))
	.filter(
		(path) => path !== "manifest.json" && statSync(`release/${path}`).isFile(),
	)
	.sort();
assert.deepEqual(
	files,
	Object.keys(manifest.files).sort(),
	"Release file list changed",
);
for (const file of files)
	assert.equal(
		manifest.files[file],
		hash(`release/${file}`),
		`Stale release file: ${file}`,
	);
console.log(
	`PASS: ${files.length} review files, source, native board, inventory and readiness match.`,
);
