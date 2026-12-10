# e2e-simulation

## Overview
Deterministic property-based testing (PBT) and anthropometry domain simulation engine (`pbtEngine.js`), providing a reproducible Mulberry32 pseudo-random number generator, adversarial/realistic clinical measurement generators across modern and legacy field schemas, and an iterative property runner.

## Interface
- `[pbtEngine.js:DeterministicPRNG]`: Exported Mulberry32 deterministic PRNG class exposing `constructor(seed = 0x1337cafe)`, `reset()`, `nextFloat()`, `nextInt(min, max)`, `pick(array)`, and `nextBool(prob = 0.5)`.
- `[pbtEngine.js:ArbitraryGenerators]`: Exported anthropometry and paraclinical generator class exposing `constructor(prng)`, `height()`, `weight()`, `skinfold()`, `diameter()`, `perimeter()`, `paraclinicals()` (emitting all 12 optional paraclinical markers including `creatinine`, `uric_acid`, and `t3_t4`), and `measurement(options = {})`.
- `[pbtEngine.js:checkProperty]`: Exported property-based test runner `checkProperty({ name, iterations = 1000, seed = 0x20261005, generator, predicate })` returning `{ name, iterations, seed, passed: true }`.

## Invariants
- `[pbtEngine.js:DeterministicPRNG]`: Normalizes `initialSeed` to an unsigned 32-bit integer (`seed >>> 0`) and restores `this.seed = this.initialSeed` on `reset()` for reproducible sequences.
- `[pbtEngine.js:DeterministicPRNG.nextFloat]`: Returns a normalized floating-point number strictly within `[0, 1)` via `((t ^ (t >>> 14)) >>> 0) / 4294967296`.
- `[pbtEngine.js:DeterministicPRNG.nextInt]`: Returns an integer in `[min, max]` inclusive when `min <= max`.
- `[pbtEngine.js:DeterministicPRNG.pick]`: Returns `undefined` when `array` is falsy or empty (`!array || array.length === 0`).
- `[pbtEngine.js:ArbitraryGenerators.measurement]`: Emits all 10 `plg_*` skinfolds, all 8 `prm_*` perimeters (including `prm_wrist`), and all 3 `dm_*` diameters when `options.useModernKeys ?? this.prng.nextBool(0.7)` is `true`, otherwise emits legacy bare ISAK skinfold/perimeter keys alongside `dm_*`, and merges all 12 `paraclinicals()` fields when `options.includeParaclinicals ?? this.prng.nextBool(0.5)` is `true`.
- `[pbtEngine.js:checkProperty]`: Requires `predicate(input, i)` to neither throw nor strictly return `false` across `0..iterations - 1`; otherwise throws an `Error` reporting the property `name`, failing iteration `i`, hexadecimal `seed`, error message, and JSON-serialized `input`.

## Side Effects
- `[pbtEngine.js:DeterministicPRNG.nextFloat]`: Mutates instance state `this.seed` in place on every draw (including draws invoked through `[pbtEngine.js:ArbitraryGenerators]`); performs no external I/O, DOM, storage, or network operations.
- `[pbtEngine.js:DeterministicPRNG.reset]`: Mutates instance state `this.seed` back to `this.initialSeed`.

## Verification
- Run: `npm run lint && npm test`
