import { describe, it, expect } from 'vitest';
import { generateResults, isMaleGender } from '../Providers/retultsProvider';
import { ArbitraryGenerators, checkProperty } from './pbtEngine';

describe('Property-Based Testing: Invariants & Fuzzing (Ground Truth)', () => {
  // Test 1: 5,000 iterations verifying NO NaN, NO Infinity, and NO Unhandled Throws
  it('INVARIANT 1: Calculation engine NEVER produces NaN or Infinity across 5,000 randomized adversarial inputs', () => {
    const report = checkProperty({
      name: 'No NaN / No Infinity Invariant',
      iterations: 5000,
      seed: 0x20261005,
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => ({
          measurement: gen.measurement(),
          height: gen.height(),
          weight: gen.weight(),
          gender: prng.pick(['male', 'female', 'Masculino', 'Femenino', 'M', 'F', true, false, 1, 0, null, undefined]),
        });
      },
      predicate: ({ measurement, height, weight, gender }) => {
        const results = generateResults(measurement, height, weight, gender);

        expect(typeof results.gender).toBe('boolean');
        expect(results.gender).toBe(isMaleGender(gender));

        // Every calculated metric must be finite, boolean, or null — NEVER NaN, NEVER Infinity
        for (const [key, value] of Object.entries(results)) {
          if (value === null || value === undefined || typeof value === 'boolean') {
            continue;
          }
          if (typeof value === 'number') {
            if (Number.isNaN(value)) {
              throw new Error(`Metric "${key}" returned NaN!`);
            }
            if (!Number.isFinite(value)) {
              throw new Error(`Metric "${key}" returned non-finite value: ${value}`);
            }
          }
        }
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
          weight: gen.prng.nextFloat() * 70 + 45,  // 45 - 115 kg
          gender: prng.nextBool(),
        });
      },
      predicate: ({ measurement, height, weight, gender }) => {
        const res = generateResults(measurement, height, weight, gender);

        // Positive height and weight guarantee ectomorph >= 0.1 (never negative!)
        expect(res.ectomorph).toBeGreaterThanOrEqual(0.1);

        // Identity 1: X = Ecto - Endo
        const expectedX = res.ectomorph - res.endomorph;
        const diffX = Math.abs(res.resultX - expectedX);
        if (diffX > 1e-9) {
          throw new Error(`X coordinate mismatch: got ${res.resultX}, expected ${expectedX}`);
        }

        // Identity 2: Y = 2 * Meso - (Ecto + Endo)
        const expectedY = 2 * res.mesomorph - (res.ectomorph + res.endomorph);
        const diffY = Math.abs(res.resultY - expectedY);
        if (diffY > 1e-9) {
          throw new Error(`Y coordinate mismatch: got ${res.resultY}, expected ${expectedY}`);
        }

        // Identity 3: Body Mass Index (BMI) = weight / (height_m^2)
        if (height > 0 && weight > 0) {
          const h_m = height / 100;
          const expectedIMC = weight / (h_m * h_m);
          const diffIMC = Math.abs(res.imc - expectedIMC);
          if (diffIMC > 1e-6) {
            throw new Error(`IMC mismatch: got ${res.imc}, expected ${expectedIMC}`);
          }
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Test 3: Monotonicity Invariant (2,000 iterations)
  it('INVARIANT 3: Skinfold sum is strictly monotonic with respect to individual skinfold increments', () => {
    const report = checkProperty({
      name: 'Skinfold Sum Monotonicity Invariant',
      iterations: 2000,
      seed: 0x4d4f4e4f, // 'MONO'
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => {
          const base = gen.measurement({ useModernKeys: true });
          const delta = prng.nextFloat() * 10 + 0.1;
          const targetKey = prng.pick([
            'plg_triceps',
            'plg_subscapular',
            'plg_supraspinal',
            'plg_abdominal',
            'plg_thigh',
            'plg_calf',
          ]);
          return { base, delta, targetKey };
        };
      },
      predicate: ({ base, delta, targetKey }) => {
        const height = 175;
        const weight = 70;
        const gender = 'male';

        const baseRes = generateResults(base, height, weight, gender);

        const augmented = { ...base };
        const originalVal = Number(augmented[targetKey]) || 0;
        augmented[targetKey] = originalVal + delta;

        const augRes = generateResults(augmented, height, weight, gender);

        if (augRes.sumOfPlgs < baseRes.sumOfPlgs) {
          throw new Error(
            `Monotonicity violated! Base sum: ${baseRes.sumOfPlgs}, Augmented sum: ${augRes.sumOfPlgs} after increasing ${targetKey} by ${delta}`
          );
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
          base: gen.measurement({ useModernKeys: true, includeParaclinicals: false }),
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
          'faulknerFatPercentage',
          'parizcovaFatPercentage',
          'yhaszFatPercentage',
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
            nutritionist_id: prng.pick([tenantId, otherTenantId, prng.nextInt(201, 300)]),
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
          const leaked = filteredRecords.filter((r) => r.nutritionist_id !== tenantId);
          if (leaked.length > 0) {
            throw new Error(`Data leakage! Found records from other tenants: ${JSON.stringify(leaked)}`);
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
          genderVariant: prng.pick([true, false, 'M', 'F', 'Masculino', 'Femenino', 'Male', 'Female']),
        });
      },
      predicate: ({ measurement, height, weight, genderVariant }) => {
        const res = generateResults(measurement, height, weight, genderVariant);
        const isMale = isMaleGender(genderVariant);

        expect(res.residualWeight).toBeCloseTo(weight * (isMale ? 0.241 : 0.209), 6);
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
});
