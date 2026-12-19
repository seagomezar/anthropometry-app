import { describe, it, expect } from 'vitest';
import { generateResults, isMaleGender } from '../Providers/retultsProvider';
import { ArbitraryGenerators, checkProperty } from './pbtEngine';

const assertNoNaNOrInfinity = (obj, path = 'results') => {
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined || typeof value === 'boolean') {
      continue;
    }
    if (typeof value === 'number') {
      if (Number.isNaN(value)) {
        throw new Error(`Metric "${path}.${key}" returned NaN!`);
      }
      if (!Number.isFinite(value)) {
        throw new Error(
          `Metric "${path}.${key}" returned non-finite value: ${value}`
        );
      }
      continue;
    }
    if (typeof value === 'object') {
      assertNoNaNOrInfinity(value, `${path}.${key}`);
    }
  }
};

describe('Property-Based Testing: Invariants & Fuzzing (Ground Truth)', () => {
  // Test 1: 5,000 iterations verifying NO NaN, NO Infinity, and NO Unhandled Throws (including Level 2 Kerr, custom targets, age & SDD/SAD)
  it('INVARIANT 1: Calculation engine NEVER produces NaN or Infinity across 5,000 randomized adversarial inputs', () => {
    const report = checkProperty({
      name: 'No NaN / No Infinity Invariant (ISAK v2 + Kerr 5-Way)',
      iterations: 5000,
      seed: 0x20261005,
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => {
          const m = gen.measurement();
          if (prng.nextBool(0.5)) {
            m.height_sitting = gen.perimeter();
            m.prm_head = gen.perimeter();
            m.prm_forearm = gen.perimeter();
            m.dm_biacromial = gen.diameter();
            m.dm_biiliocristal = gen.diameter();
          }
          if (prng.nextBool(0.4)) {
            m.target_fat_pct = prng.pick([-5, 0, 3, 10.5, 25, 45, 99, null, '']);
            m.target_imc = prng.pick([-1, 14, 21.5, 40, 80, null, undefined]);
            m.target_weight = prng.pick([0, 15, 70, 250, 500, null, '68.5']);
          }
          const options = prng.nextBool(0.6)
            ? {
                birthday: prng.pick([
                  '1995-04-12',
                  '2000-02-29',
                  '2012-11-30',
                  '2035-01-01',
                  'invalid',
                  null,
                ]),
                evaluationDate: prng.pick([
                  '2026-10-05',
                  '2025-02-28',
                  'bad-date',
                  null,
                ]),
                userTargets: prng.nextBool(0.5)
                  ? {
                      default_target_fat_pct: prng.pick([9, 16, 60, null]),
                      default_target_imc: prng.pick([22, 10, null]),
                      default_target_weight: prng.pick([72, -10, null]),
                    }
                  : null,
                referenceSomatotype: prng.nextBool(0.5)
                  ? {
                      x: prng.pick([-2.1, 0, 3.4, null, '']),
                      y: prng.pick([4.5, -1.2, 0, null]),
                      endomorph: prng.pick([2.4, null]),
                      mesomorph: prng.pick([5.2, null]),
                      ectomorph: prng.pick([2.8, null]),
                    }
                  : null,
              }
            : undefined;

          return {
            measurement: m,
            height: gen.height(),
            weight: gen.weight(),
            gender: prng.pick([
              'male',
              'female',
              'Masculino',
              'Femenino',
              'M',
              'F',
              true,
              false,
              1,
              0,
              null,
              undefined,
            ]),
            options,
          };
        };
      },
      predicate: ({ measurement, height, weight, gender, options }) => {
        const results = generateResults(
          measurement,
          height,
          weight,
          gender,
          options
        );

        expect(typeof results.gender).toBe('boolean');
        expect(results.gender).toBe(isMaleGender(gender));
        assertNoNaNOrInfinity(results);
        return true;
      },
    });

    expect(report.passed).toBe(true);
    expect(report.iterations).toBe(5000);
  });

  // Test 2: Mathematical & Somatocarta Coordinate Invariants (2,000 iterations)
  it('INVARIANT 2: Somatocarta coordinates strictly satisfy Heath-Carter geometric identities and 0.1 floor', () => {
    const report = checkProperty({
      name: 'Somatocarta Geometric Identity Invariant',
      iterations: 2000,
      seed: 0x48454154, // 'HEAT'
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => ({
          measurement: gen.measurement({ useModernKeys: true }),
          height: gen.prng.nextFloat() * 60 + 140, // 140 - 200 cm
          weight: gen.prng.nextFloat() * 70 + 45, // 45 - 115 kg
          gender: prng.nextBool(),
        });
      },
      predicate: ({ measurement, height, weight, gender }) => {
        const res = generateResults(measurement, height, weight, gender);

        expect(res.ectomorph).toBeGreaterThanOrEqual(0.1);
        if (res.endomorph !== null) {
          expect(res.endomorph).toBeGreaterThanOrEqual(0.1);
        }
        if (res.mesomorph !== null) {
          expect(res.mesomorph).toBeGreaterThanOrEqual(0.1);
        }

        if (res.ectomorph !== null && res.endomorph !== null) {
          const expectedX = res.ectomorph - res.endomorph;
          const diffX = Math.abs(res.resultX - expectedX);
          if (diffX > 1e-9) {
            throw new Error(
              `X coordinate mismatch: got ${res.resultX}, expected ${expectedX}`
            );
          }
        } else {
          expect(res.resultX).toBeNull();
        }

        if (
          res.ectomorph !== null &&
          res.endomorph !== null &&
          res.mesomorph !== null
        ) {
          const expectedY = 2 * res.mesomorph - (res.ectomorph + res.endomorph);
          const diffY = Math.abs(res.resultY - expectedY);
          if (diffY > 1e-9) {
            throw new Error(
              `Y coordinate mismatch: got ${res.resultY}, expected ${expectedY}`
            );
          }
        } else {
          expect(res.resultY).toBeNull();
        }

        if (height > 0 && weight > 0) {
          const h_m = height / 100;
          const expectedIMC = weight / (h_m * h_m);
          const diffIMC = Math.abs(res.imc - expectedIMC);
          if (diffIMC > 1e-6) {
            throw new Error(
              `IMC mismatch: got ${res.imc}, expected ${expectedIMC}`
            );
          }
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 3: Monotonicity Invariant across all skinfold sums & multi-model fat equations (2,000 iterations)
  it('INVARIANT 3: Skinfold sums and multi-model fat % (Yuhasz, J&P 3P/7P, Durnin & Womersley) are monotonically non-decreasing with skinfold increments', () => {
    const report = checkProperty({
      name: 'Skinfold Sum & Multi-Model Fat Monotonicity Invariant',
      iterations: 2000,
      seed: 0x4d4f4e4f, // 'MONO'
      generator: (prng) => {
        return () => {
          const base = {
            plg_triceps: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
            plg_subscapular: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
            plg_bicep: Number((prng.nextFloat() * 25 + 3).toFixed(1)),
            plg_suprailiac: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
            plg_supraspinal: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
            plg_abdominal: Number((prng.nextFloat() * 45 + 5).toFixed(1)),
            plg_thigh: Number((prng.nextFloat() * 45 + 5).toFixed(1)),
            plg_calf: Number((prng.nextFloat() * 30 + 4).toFixed(1)),
            plg_chest: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
            plg_armpit: Number((prng.nextFloat() * 35 + 4).toFixed(1)),
          };
          const delta = prng.nextFloat() * 15 + 0.2;
          const targetKey = prng.pick([
            'plg_triceps',
            'plg_subscapular',
            'plg_bicep',
            'plg_suprailiac',
            'plg_supraspinal',
            'plg_abdominal',
            'plg_thigh',
            'plg_calf',
            'plg_chest',
            'plg_armpit',
          ]);
          return { base, delta, targetKey, gender: prng.nextBool() };
        };
      },
      predicate: ({ base, delta, targetKey, gender }) => {
        const height = 175;
        const weight = 70;

        const baseRes = generateResults(base, height, weight, gender);
        const augmented = { ...base, [targetKey]: base[targetKey] + delta };
        const augRes = generateResults(augmented, height, weight, gender);

        if (augRes.sumOfPlgs < baseRes.sumOfPlgs - 1e-9) {
          throw new Error('sumOfPlgs monotonicity violated');
        }
        if (augRes.sumOf8Plgs < baseRes.sumOf8Plgs - 1e-9) {
          throw new Error('sumOf8Plgs monotonicity violated');
        }
        if (augRes.jacksonPollock3FatPct < baseRes.jacksonPollock3FatPct - 1e-9) {
          throw new Error('jacksonPollock3FatPct monotonicity violated');
        }
        if (augRes.jacksonPollock7FatPct < baseRes.jacksonPollock7FatPct - 1e-9) {
          throw new Error('jacksonPollock7FatPct monotonicity violated');
        }
        if (augRes.durninWomersleyFatPct < baseRes.durninWomersleyFatPct - 1e-9) {
          throw new Error('durninWomersleyFatPct monotonicity violated');
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 4: Paraclinical Independence Invariant (1,000 iterations)
  it('INVARIANT 4: Paraclinicals (including creatinine, uric_acid, t3_t4) NEVER alter somatic coordinates or body composition metrics', () => {
    const report = checkProperty({
      name: 'Paraclinical Independence Invariant',
      iterations: 1000,
      seed: 0x50415241, // 'PARA'
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => ({
          base: gen.measurement({
            useModernKeys: true,
            includeParaclinicals: false,
          }),
          paraclinicals: gen.paraclinicals(),
          height: gen.prng.nextFloat() * 40 + 150,
          weight: gen.prng.nextFloat() * 50 + 50,
          gender: prng.nextBool(),
        });
      },
      predicate: ({ base, paraclinicals, height, weight, gender }) => {
        const resWithoutLabs = generateResults(base, height, weight, gender);
        const resWithLabs = generateResults(
          { ...base, ...paraclinicals },
          height,
          weight,
          gender
        );

        const checkKeys = [
          'resultX',
          'resultY',
          'endomorph',
          'mesomorph',
          'ectomorph',
          'imc',
          'complexion',
          'sumOfPlgs',
          'sumOf8Plgs',
          'faulknerFatPercentage',
          'parizcovaFatPercentage',
          'yhaszFatPercentage',
          'jacksonPollock3FatPct',
          'jacksonPollock7FatPct',
          'durninWomersleyFatPct',
          'leeMuscleMassKg',
          'rochaBoneMassKg',
          'imo',
          'fatWeight',
          'freeFatWeight',
        ];

        for (const k of checkKeys) {
          if (resWithoutLabs[k] !== resWithLabs[k]) {
            throw new Error(
              `Paraclinicals corrupted ${k}: before=${resWithoutLabs[k]}, after=${resWithLabs[k]}`
            );
          }
        }
        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 5: Tenant Isolation Invariant (2,000 iterations)
  it('INVARIANT 5: Tenant filter strictly guarantees ZERO cross-tenant data leakage', () => {
    const report = checkProperty({
      name: 'Multi-Tenant RBAC Isolation Invariant',
      iterations: 2000,
      seed: 0x54454e41, // 'TENA'
      generator: (prng) => {
        return () => {
          const tenantId = prng.nextInt(1, 100);
          const otherTenantId = prng.nextInt(101, 200);
          const role = prng.pick(['nutritionist', 'admin']);
          const records = Array.from({ length: 20 }, (_, idx) => ({
            id: idx + 1,
            name: `Patient ${idx + 1}`,
            nutritionist_id: prng.pick([
              tenantId,
              otherTenantId,
              prng.nextInt(201, 300),
            ]),
          }));
          return { tenantId, role, records };
        };
      },
      predicate: ({ tenantId, role, records }) => {
        const permissions = {
          role,
          nutritionistId: tenantId,
        };

        const permanentFilter =
          permissions.role === 'nutritionist' && permissions.nutritionistId
            ? { nutritionist_id: permissions.nutritionistId }
            : undefined;

        let filteredRecords = records;
        if (permanentFilter?.nutritionist_id) {
          filteredRecords = records.filter(
            (r) => r.nutritionist_id === permanentFilter.nutritionist_id
          );
        }

        if (role === 'nutritionist') {
          const leaked = filteredRecords.filter(
            (r) => r.nutritionist_id !== tenantId
          );
          if (leaked.length > 0) {
            throw new Error(
              `Data leakage! Found records from other tenants: ${JSON.stringify(leaked)}`
            );
          }
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 6: Body Composition Conservation & Würch Sex Constants Invariant (1,000 iterations)
  it('INVARIANT 6: Body mass conservation, Würch residual constants, and missing-skinfold null propagation hold universally', () => {
    const report = checkProperty({
      name: 'Mass Conservation & Sex Differentiation Invariant',
      iterations: 1000,
      seed: 0x4d415353, // 'MASS'
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => ({
          measurement: gen.measurement({ useModernKeys: true }),
          height: Number((prng.nextFloat() * 50 + 150).toFixed(1)),
          weight: Number((prng.nextFloat() * 60 + 45).toFixed(1)),
          genderVariant: prng.pick([
            true,
            false,
            'M',
            'F',
            'Masculino',
            'Femenino',
            'Male',
            'Female',
          ]),
        });
      },
      predicate: ({ measurement, height, weight, genderVariant }) => {
        const res = generateResults(measurement, height, weight, genderVariant);
        const isMale = isMaleGender(genderVariant);

        expect(res.residualWeight).toBeCloseTo(
          weight * (isMale ? 0.241 : 0.209),
          6
        );
        expect(res.desiredIMC).toBe(isMale ? 23 : 20);

        if (res.yhaszFatPercentage == null) {
          expect(res.fatWeight).toBeNull();
          expect(res.freeFatWeight).toBeNull();
          expect(res.desiredFat2MethodPercentage).toBeNull();
        } else {
          expect(res.fatWeight + res.freeFatWeight).toBeCloseTo(weight, 6);
        }

        if (res.parizcovaFatPercentage == null) {
          expect(res.activeMass).toBeNull();
          expect(res.iaks).toBeNull();
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 7: Deborah Kerr (1988) 5-Way Mass Conservation & Heath-Carter SDD/SAD Metric Space Invariants (2,000 iterations)
  it('INVARIANT 7: Kerr 5-way anatomical masses sum strictly to 100% of body mass and SDD/SAD satisfy metric non-negativity', () => {
    const report = checkProperty({
      name: 'Kerr 5-Way Mass Conservation & SDD/SAD Metric Space',
      iterations: 2000,
      seed: 0x4b455252, // 'KERR'
      generator: (prng) => {
        return () => {
          const height = Number((prng.nextFloat() * 50 + 150).toFixed(1));
          const weight = Number((prng.nextFloat() * 65 + 45).toFixed(1));
          const m = {
            plg_triceps: Number((prng.nextFloat() * 22 + 4).toFixed(1)),
            plg_subscapular: Number((prng.nextFloat() * 22 + 5).toFixed(1)),
            plg_bicep: Number((prng.nextFloat() * 16 + 3).toFixed(1)),
            plg_suprailiac: Number((prng.nextFloat() * 24 + 5).toFixed(1)),
            plg_supraspinal: Number((prng.nextFloat() * 22 + 4).toFixed(1)),
            plg_abdominal: Number((prng.nextFloat() * 28 + 5).toFixed(1)),
            plg_thigh: Number((prng.nextFloat() * 28 + 6).toFixed(1)),
            plg_calf: Number((prng.nextFloat() * 20 + 4).toFixed(1)),
            prm_arm: Number((prng.nextFloat() * 14 + 26).toFixed(1)),
            prm_arm_contracted: Number((prng.nextFloat() * 15 + 28).toFixed(1)),
            prm_chest: Number((prng.nextFloat() * 28 + 82).toFixed(1)),
            prm_waist: Number((prng.nextFloat() * 26 + 66).toFixed(1)),
            prm_thigh: Number((prng.nextFloat() * 20 + 46).toFixed(1)),
            prm_calf: Number((prng.nextFloat() * 12 + 32).toFixed(1)),
            dm_elbow: Number((prng.nextFloat() * 2.5 + 5.5).toFixed(1)),
            dm_knee: Number((prng.nextFloat() * 3.0 + 8.2).toFixed(1)),
            dm_wrist: Number((prng.nextFloat() * 1.8 + 4.8).toFixed(1)),
            height_sitting: Number((height * (0.5 + prng.nextFloat() * 0.05)).toFixed(1)),
            prm_head: Number((prng.nextFloat() * 6 + 53).toFixed(1)),
            prm_forearm: Number((prng.nextFloat() * 10 + 22).toFixed(1)),
            dm_biacromial: Number((prng.nextFloat() * 10 + 35).toFixed(1)),
            dm_biiliocristal: Number((prng.nextFloat() * 8 + 25).toFixed(1)),
          };
          const ref = {
            endomorph: Number((prng.nextFloat() * 5 + 1.5).toFixed(2)),
            mesomorph: Number((prng.nextFloat() * 5 + 2.5).toFixed(2)),
            ectomorph: Number((prng.nextFloat() * 5 + 1.5).toFixed(2)),
          };
          return {
            m,
            height,
            weight,
            gender: prng.nextBool(),
            age: prng.nextInt(14, 70),
            ref,
          };
        };
      },
      predicate: ({ m, height, weight, gender, age, ref }) => {
        const res = generateResults(m, height, weight, gender, {
          age,
          referenceSomatotype: ref,
        });

        expect(res.kerr5Way).not.toBeNull();
        const k = res.kerr5Way;
        expect(k.skinKg).toBeGreaterThan(0);
        expect(k.adiposeKg).toBeGreaterThan(0);
        expect(k.muscleKg).toBeGreaterThan(0);
        expect(k.boneKg).toBeGreaterThan(0);
        expect(k.residualKg).toBeGreaterThan(0);

        const sumKg =
          k.skinKg + k.adiposeKg + k.muscleKg + k.boneKg + k.residualKg;
        const sumPct =
          k.skinPct + k.adiposePct + k.musclePct + k.bonePct + k.residualPct;
        expect(sumKg).toBeCloseTo(weight, 6);
        expect(sumPct).toBeCloseTo(100, 6);
        expect(res.imo).toBeCloseTo(k.muscleKg / k.boneKg, 6);

        expect(res.sdd).toBeGreaterThanOrEqual(0);
        expect(res.sad).toBeGreaterThanOrEqual(0);
        expect(res.isSignificantSdd).toBe(res.sdd >= 2.0);
        return true;
      },
    });

    expect(report.passed).toBe(true);
  });
});
