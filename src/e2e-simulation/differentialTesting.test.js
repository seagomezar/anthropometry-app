import { describe, it, expect } from 'vitest';
import { generateResults as modernGenerateResults } from '../Providers/retultsProvider';
import authProvider from '../Providers/authProvider';
import byPassAuthProvider from '../Providers/byPassAuthProvider';
import { DeterministicPRNG, ArbitraryGenerators, checkProperty } from './pbtEngine';

/**
 * Historical Legacy Implementation of generateResults prior to safety & clinical refactor.
 * Uses strict bare keys and standard arithmetic without null-safe coercion or 0.1 Heath-Carter floors.
 */
function legacyGenerateResults(measurement, height, weight, gender) {
  function legacyYhasz(m, g) {
    if (!m) return null;
    const { subscapular, triceps, supraspinale, abdominal, front_thigh, medial_calf } = m;
    if (!subscapular || !triceps || !supraspinale || !abdominal || !front_thigh || !medial_calf) return null;
    const sum = subscapular + triceps + supraspinale + abdominal + front_thigh + medial_calf;
    return g ? 0.1051 * sum + 2.585 : 0.1548 * sum + 3.58;
  }

  function legacyFaulkner(m, g) {
    if (!m) return 0;
    const sum = m.subscapular + m.triceps + m.iliac_crest + m.abdominal;
    return g ? 0.153 * sum + 5.783 : 0.213 * sum + 7.9;
  }

  function legacyParizcova(m) {
    if (!m) return 0;
    return 2.745 + 0.0008 * m.triceps + 0.002 * m.subscapular + 0.637 * m.iliac_crest + 0.809 * m.biceps;
  }

  function legacyEndo(m, h) {
    if (!m || !h) return 0;
    const sum = m.subscapular + m.triceps + m.supraspinale;
    const factor = sum * (170.18 / h);
    return -0.7182 + 0.1451 * factor - 0.00068 * Math.pow(factor, 2) + 0.0000014 * Math.pow(factor, 3);
  }

  function legacyMeso(m, h) {
    if (!m || !h) return 0;
    return (
      0.858 * m.dm_elbow +
      0.601 * m.dm_knee +
      0.188 * (m.arm_flexed - m.triceps / 10) +
      0.161 * (m.calf - m.medial_calf / 10) -
      h * 0.131 +
      4.5
    );
  }

  function legacyPonderal(h, w) {
    if (!h || !w) return 0;
    return h / Math.pow(w, 1 / 3);
  }

  function legacyEcto(pIndex) {
    if (!pIndex) return 0;
    return pIndex > 40.75 ? pIndex * 0.732 - 28.58 : pIndex * 0.463 - 17.63;
  }

  const pInd = legacyPonderal(height, weight);
  const endo = legacyEndo(measurement, height);
  const meso = legacyMeso(measurement, height);
  const ecto = legacyEcto(pInd);

  return {
    ponderalIndex: pInd,
    endomorph: endo,
    mesomorph: meso,
    ectomorph: ecto,
    resultX: ecto - endo,
    resultY: 2 * meso - (ecto + endo),
    imc: weight && height ? weight / (((height / 100) * height) / 100) : 0,
    faulknerFatPercentage: legacyFaulkner(measurement, gender),
    parizcovaFatPercentage: legacyParizcova(measurement),
    yhaszFatPercentage: legacyYhasz(measurement, gender),
  };
}

describe('Differential & Metamorphic Testing: Legacy vs Upgraded Systems', () => {
  // Differential Test 1: Mathematical Equivalence on Unclamped Canonical Inputs & Heath-Carter Floor Verification (2,000 iterations)
  it('DIFFERENTIAL 1: Upgraded engine matches legacy on unclamped canonical inputs and enforces Heath-Carter 0.1 floors on low HWR', () => {
    const report = checkProperty({
      name: 'Calculation Engine Differential Equivalence & Heath-Carter Floor',
      iterations: 2000,
      seed: 0xd1ffe4, // 'DIFF'
      generator: (prng) => {
        return () => {
          const height = Number((prng.nextFloat() * 50 + 150).toFixed(1)); // 150 - 200 cm
          const weight = Number((prng.nextFloat() * 50 + 50).toFixed(1));  // 50 - 100 kg
          const gender = prng.nextBool();

          const legacyMeasurement = {
            subscapular: Number((prng.nextFloat() * 20 + 8).toFixed(1)),
            triceps: Number((prng.nextFloat() * 20 + 8).toFixed(1)),
            biceps: Number((prng.nextFloat() * 15 + 4).toFixed(1)),
            iliac_crest: Number((prng.nextFloat() * 25 + 10).toFixed(1)),
            supraspinale: Number((prng.nextFloat() * 20 + 7).toFixed(1)),
            abdominal: Number((prng.nextFloat() * 30 + 10).toFixed(1)),
            front_thigh: Number((prng.nextFloat() * 30 + 10).toFixed(1)),
            medial_calf: Number((prng.nextFloat() * 20 + 6).toFixed(1)),
            dm_elbow: Number((prng.nextFloat() * 4 + 6).toFixed(1)),
            dm_knee: Number((prng.nextFloat() * 5 + 8).toFixed(1)),
            arm_flexed: Number((prng.nextFloat() * 15 + 28).toFixed(1)),
            calf: Number((prng.nextFloat() * 15 + 32).toFixed(1)),
          };

          return { legacyMeasurement, height, weight, gender };
        };
      },
      predicate: ({ legacyMeasurement, height, weight, gender }) => {
        const legacyRes = legacyGenerateResults(legacyMeasurement, height, weight, gender);
        const modernRes = modernGenerateResults(legacyMeasurement, height, weight, gender);

        const epsilon = 1e-6;

        // Skinfold and BMI equations must always match on populated canonical inputs
        for (const metric of [
          'imc',
          'faulknerFatPercentage',
          'parizcovaFatPercentage',
          'yhaszFatPercentage',
        ]) {
          const diff = Math.abs(legacyRes[metric] - modernRes[metric]);
          if (diff > epsilon) {
            throw new Error(
              `Differential drift on metric "${metric}": Legacy=${legacyRes[metric]}, Modern=${modernRes[metric]}`
            );
          }
        }

        // Heath-Carter somatotype components must always respect >= 0.1 minimum floor
        expect(modernRes.endomorph).toBeGreaterThanOrEqual(0.1);
        expect(modernRes.mesomorph).toBeGreaterThanOrEqual(0.1);
        expect(modernRes.ectomorph).toBeGreaterThanOrEqual(0.1);

        if (modernRes.ponderalIndex <= 38.25) {
          expect(modernRes.ectomorph).toBe(0.1);
        } else if (
          Math.abs(modernRes.ponderalIndex - 40.75) > 1e-6 &&
          legacyRes.endomorph >= 0.1 &&
          legacyRes.mesomorph >= 0.1 &&
          legacyRes.ectomorph >= 0.1
        ) {
          expect(Math.abs(legacyRes.endomorph - modernRes.endomorph)).toBeLessThan(epsilon);
          expect(Math.abs(legacyRes.mesomorph - modernRes.mesomorph)).toBeLessThan(epsilon);
          expect(Math.abs(legacyRes.ectomorph - modernRes.ectomorph)).toBeLessThan(epsilon);
          expect(Math.abs(legacyRes.resultX - modernRes.resultX)).toBeLessThan(epsilon);
          expect(Math.abs(legacyRes.resultY - modernRes.resultY)).toBeLessThan(epsilon);
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Differential Test 2: Resiliency on Modern Hasura Schema & Sparse Inputs (2,000 iterations)
  it('DIFFERENTIAL 2: Upgraded engine successfully handles modern plg_* keys and partial data where legacy yields NaN', () => {
    const report = checkProperty({
      name: 'Modern Schema Resilience vs Legacy Fragility',
      iterations: 2000,
      seed: 0x53434845, // 'SCHE'
      generator: (prng) => {
        const gen = new ArbitraryGenerators(prng);
        return () => {
          const modernMeasurement = gen.measurement({ useModernKeys: true });
          const height = gen.height();
          const weight = gen.weight();
          const gender = prng.nextBool();
          return { modernMeasurement, height, weight, gender };
        };
      },
      predicate: ({ modernMeasurement, height, weight, gender }) => {
        const legacyRes = legacyGenerateResults(modernMeasurement, height, weight, gender);
        const modernRes = modernGenerateResults(modernMeasurement, height, weight, gender);

        const legacyHasNaN =
          Number.isNaN(legacyRes.mesomorph) ||
          Number.isNaN(legacyRes.faulknerFatPercentage) ||
          Number.isNaN(legacyRes.resultX);

        const modernHasNaN =
          Number.isNaN(modernRes.mesomorph) ||
          Number.isNaN(modernRes.faulknerFatPercentage) ||
          Number.isNaN(modernRes.resultX);

        if (modernHasNaN) {
          throw new Error('Modern engine unexpectedly produced NaN on modern Hasura input!');
        }

        if (legacyHasNaN) {
          expect(
            modernRes.resultX === null || Number.isFinite(modernRes.resultX)
          ).toBe(true);
          expect(
            modernRes.resultY === null || Number.isFinite(modernRes.resultY)
          ).toBe(true);
        }

        return true;
      },
    });

    expect(report.passed).toBe(true);
  });

  // Differential Test 3: Authentication & Security Matrix Comparison (1,000 iterations)
  it('DIFFERENTIAL 3: Modern authProvider enforces strict RBAC security whereas legacy byPassAuthProvider allowed open access', async () => {
    const prng = new DeterministicPRNG(0x41555448); // 'AUTH'
    const iterations = 1000;

    for (let i = 0; i < iterations; i++) {
      const randomUsername = `user_${prng.nextInt(1, 99999)}@test.com`;
      const emptyPassword = '';
      const spoofedAdmin = prng.nextBool() ? 'admin' : randomUsername;

      localStorage.clear();

      await expect(byPassAuthProvider.checkAuth()).resolves.toBeUndefined();
      await expect(authProvider.checkAuth()).rejects.toBeUndefined();

      const legacyPerms = await byPassAuthProvider.getPermissions();
      const modernPerms = await authProvider.getPermissions();

      expect(legacyPerms).toEqual({ role: 'admin' });
      expect(modernPerms).toBeNull();

      await expect(
        byPassAuthProvider.login({ username: spoofedAdmin, password: emptyPassword })
      ).resolves.toBeUndefined();

      await expect(
        authProvider.login({ username: spoofedAdmin, password: emptyPassword })
      ).rejects.toThrow();
    }
  });
});
