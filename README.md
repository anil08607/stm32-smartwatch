# Anil nRF52810 Smartwatch V1

A 46 × 46 mm, four-layer Bluetooth smartwatch PCB with a Nordic nRF52810-QFAA, 240 × 240 SPI LCD interface, BMA456 accelerometer, battery-backed PCF8563 RTC, USB-C 5 V charging, protected single-cell battery interface, bonded battery NTC, two buttons and haptic motor output. USB-C faces the left side, clear of both straps; two buttons form a centred pair on the right side.

**Release status: engineering review / prototype handoff. Production ordering is blocked until the explicit gates in `release/readiness.json` are closed.** Passing software checks does not establish RF performance, battery safety, assembly orientation or enclosure fit. No hardware test results or working smartwatch firmware are claimed.

## Open the design

- `index.circuit.tsx`: complete compact product assembly by default, with the actual routed PCB underneath.
- `pcb.circuit.tsx`: dedicated routed PCB/schematic view and PCB-only inspection.
- `assembly-exploded.circuit.tsx`: separated product stack for battery, display, buttons, wiring and enclosure inspection.
- `assembly.circuit.tsx`: routed PCB plus external product assembly in the tscircuit 3D viewer.
- `SMARTWATCH_V1_NRF52810.circuit.tsx`: editable electrical design, exact parts, placement and protected critical routes.
- `hardware/smartwatch-nrf52810.kicad_pro`: portable native KiCad 10 project, seven electrical sheets and local symbol/footprint libraries.
- `mechanical/index.html`: interactive compact/exploded assembly. Run `bun run preview:assembly`, then open http://127.0.0.1:8766/mechanical/.
- `mechanical/`: compact/exploded GLB, five printable STL parts and dimension/part manifest. The provisional case is 54 × 54 × 18 mm with 22 mm strap lugs. Bodies and harnesses are fit envelopes.
- `release/full-purchase-list.csv`: fitted SMT parts, LCD, battery, NTC, motor, harnesses, enclosure, lens, fastening, strap and tools, with purchase URLs.

## Reproduce the checks

Use Bun 1.3.14 and run `bun install --frozen-lockfile`. The lockfile pins tscircuit 0.0.3366 and @tscircuit/core 0.0.2536 for both local and hosted builds.

1. Run `bun run verify` to check formatting and types, rebuild the circuit, validate routing, assembly and schematics, and exercise all four viewer entries. The viewer test also checks that a changed board rejects stale copper.
2. Run `bun run check:native` with KiCad 10 for DRC, ERC and schematic netlist comparison. Set `KICAD_CLI` if needed. See [native routing](routing/README.md) for the KiCad Python geometry and replay checks.
3. Run `bun run check:manifest` to compare the committed review files, board, circuit, inventory and readiness record against their hashes. CI runs this after checking the native evidence.
4. Run `bun run check:stock` for fresh JLCPCB inventory and `bun run check:order` to assess purchasing and qualification. The order check writes a new readiness record and fails while any gate remains open. Regenerate the review package after refreshing these records.

The hosted build uses `bun run build:site` for the four public entrypoints. RunFrame loads from the official tscircuit CDN so the release host does not need to transfer a large standalone JavaScript bundle. Building the site needs npm registry access. Viewing it needs access to the CDN.

Run `bun run check:build` to exercise that same command and validate the viewer links, PCB and schematic SVGs, four 3D thumbnails, routing and assembly models. After a push, check both GitHub Actions `verify` and the separate `tscircuit/build` status on the same commit.

The optional parts engine is off because footprints and exact MPNs are committed and audited separately. Inventory is checked by `check:stock`. All DRC and warning checks remain enabled. Connector pin-1 display annotations can change without invalidating routing. Changes to pads, positions, nets or copper invalidate it.

Source/geometry edits invalidate the routed artifact and release evidence. Follow `routing/README.md`; never bypass the fingerprint or regenerate only the screenshots. Manufacturing outputs come from the reviewed native board, not from an unrouted viewer export.

## Hardware boundaries

The J1 courtyard spans the inboard connector area up to the left board edge. Two silk marks identify the sides. The USB-C mouth projects into the enclosure opening, where the mechanical model accounts for plug access.

The nRF52810 has 192 KiB flash and 24 KiB RAM. A 240 × 240 RGB565 framebuffer needs 115,200 bytes; firmware must use line/tile rendering. This revision has BLE, a no-touch LCD, motion sensing, RTC, buttons and haptics. It does not include Wi-Fi, a touch controller or an optical heart-rate sensor.

The main rail is nominally 3.05 V (510 kΩ / 100 kΩ feedback). The MCU uses its internal LDO; DCC is unconnected and firmware must leave DCDCEN=0. RF matching values are reference starting values. The antenna keepout spans all copper layers; final fabricator stackup, impedance and enclosure tuning remain mandatory.

Only the 70 fitted top-side parts belong in the SMT BOM/CPL. M1 is a pair of motor wire pads with no paste; the motor is installed after reflow. J2 and J5 use identical connector families but carry battery power and NTC respectively: label harnesses and verify polarity before connection.

See [assembly](docs/assembly.md), [fabrication](docs/fabrication.md), [bring-up](docs/bring-up.md), [sourcing](sourcing/README.md), [firmware interface](firmware/README.md) and [manufacturer references](REFERENCES.md).
