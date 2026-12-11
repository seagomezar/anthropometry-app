/**
 * Atelier Antropometría v1.0 — In-Browser Instant Demo DataProvider ($0 server cost)
 * - Zero network calls to Hasura: persists a rich clinical dataset in `sessionStorage['atelier_demo_db']`
 * - Preloaded with 1 ISAK Level 2 specialist, 4 multi-sport athletes, 6 longitudinal controls
 *   (ISAK Level 1 + Level 2 Kerr 5-way fractionation, custom targets, and paraclinicals),
 *   and 7 canonical reference somatotypes.
 * - Implements the full React-Admin `dataProvider` contract.
 */

export const DEMO_DB_STORAGE_KEY = 'atelier_demo_db';

let memoryFallbackDb = null;

const deepClone = (val) => JSON.parse(JSON.stringify(val));

export function createInitialDemoSeed() {
  return {
    version: 1,
    nutritionist: [
      {
        id: 1,
        firstname: 'Elena',
        lastname: 'Montoya',
        email: 'demo@atelier-antropometria.org',
        phone: '+57 310 840 1920',
        address: 'Unidad de Ciencias del Deporte, Consultorio 302',
        clinic_name: 'Laboratorio de Cineantropometría Atelier',
        professional_license: 'MN-20489-COL',
        isak_certification: 'ISAK Nivel 2 (Perfil Completo)',
        specialty_tagline: 'Nutrición Deportiva & Composición Corporal',
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-03-25T14:30:00.000Z',
      },
    ],
    user: [
      {
        id: 1,
        nutritionist_id: 1,
        firstname: 'Mateo',
        lastname: 'Vargas',
        email: 'mateo.vargas@ciclismo.demo',
        phone: '+57 311 420 1001',
        address: 'Medellín, Antioquia',
        birthday: '1998-04-14',
        gender: true,
        sport_discipline: 'Ciclismo de Ruta',
        default_target_fat_pct: 7.2,
        default_target_imc: 21.2,
        default_target_weight: 66.5,
        created_at: '2026-01-10T09:00:00.000Z',
        updated_at: '2026-03-20T10:00:00.000Z',
      },
      {
        id: 2,
        nutritionist_id: 1,
        firstname: 'Sofía',
        lastname: 'Castellanos',
        email: 'sofia.castellanos@natacion.demo',
        phone: '+57 312 530 2002',
        address: 'Bogotá, Cundinamarca',
        birthday: '2001-08-22',
        gender: false,
        sport_discipline: 'Natación 100m',
        default_target_fat_pct: 14.5,
        default_target_imc: 21.0,
        default_target_weight: 61.5,
        created_at: '2026-01-12T11:00:00.000Z',
        updated_at: '2026-03-25T11:30:00.000Z',
      },
      {
        id: 3,
        nutritionist_id: 1,
        firstname: 'Lucas',
        lastname: 'Andrade',
        email: 'lucas.andrade@atletismo.demo',
        phone: '+57 315 640 3003',
        address: 'Paipa, Boyacá',
        birthday: '1996-11-05',
        gender: true,
        sport_discipline: 'Atletismo Fondo',
        default_target_fat_pct: 6.5,
        default_target_imc: 19.8,
        default_target_weight: 59.0,
        created_at: '2026-02-01T08:30:00.000Z',
        updated_at: '2026-02-18T09:15:00.000Z',
      },
      {
        id: 4,
        nutritionist_id: 1,
        firstname: 'Valentina',
        lastname: 'Ríos',
        email: 'valentina.rios@triatlon.demo',
        phone: '+57 318 750 4004',
        address: 'Cali, Valle del Cauca',
        birthday: '1999-02-18',
        gender: false,
        sport_discipline: 'Triatlón',
        default_target_fat_pct: 13.8,
        default_target_imc: 20.4,
        default_target_weight: 57.5,
        created_at: '2026-02-20T14:00:00.000Z',
        updated_at: '2026-03-10T16:00:00.000Z',
      },
    ],
    referenced_somatotype: [
      {
        id: 1,
        sport: 'Ciclismo de Ruta Élite',
        gender: true,
        endomorph: 1.8,
        mesomorph: 4.6,
        ectomorph: 3.4,
        x: 1.6,
        y: 4.0,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 2,
        sport: 'Natación Velocidad 100m',
        gender: false,
        endomorph: 2.6,
        mesomorph: 4.4,
        ectomorph: 3.0,
        x: 0.4,
        y: 3.2,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 3,
        sport: 'Atletismo Fondo / Maratón',
        gender: true,
        endomorph: 1.5,
        mesomorph: 3.8,
        ectomorph: 4.1,
        x: 2.6,
        y: 2.0,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 4,
        sport: 'Triatlón Olímpico',
        gender: false,
        endomorph: 2.2,
        mesomorph: 4.1,
        ectomorph: 3.3,
        x: 1.1,
        y: 2.7,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 5,
        sport: 'Fútbol Profesional',
        gender: true,
        endomorph: 2.0,
        mesomorph: 5.2,
        ectomorph: 2.4,
        x: 0.4,
        y: 6.0,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 6,
        sport: 'Tenis de Campo',
        gender: false,
        endomorph: 2.8,
        mesomorph: 4.2,
        ectomorph: 2.6,
        x: -0.2,
        y: 3.0,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
      {
        id: 7,
        sport: 'CrossFit / Halterofilia',
        gender: true,
        endomorph: 2.1,
        mesomorph: 6.4,
        ectomorph: 1.3,
        x: -0.8,
        y: 9.4,
        created_at: '2026-01-05T08:00:00.000Z',
        updated_at: '2026-01-05T08:00:00.000Z',
      },
    ],
    measurement: [
      // 1. Mateo Vargas (Ciclismo de Ruta) — Control #1 (Pretemporada Base, ISAK Nivel 2 Kerr)
      {
        id: 1,
        user_id: 1,
        nutritionist_id: 1,
        referenced_somatotype_id: 1,
        control: 1,
        evaluation_date: '2026-01-15',
        isak_profile_level: 'level2',
        height: 177.0,
        height_sitting: 92.8,
        weight: 69.4,
        wingspan: 179.5,
        training_period: 'Pretemporada Base Aeróbica',
        fitness_level: 5,
        notes: 'Inicio de bloque base; objetivo reducir 2.2 kg de tejido adiposo preservando potencia umbral.',
        target_fat_pct: 7.2,
        target_imc: 21.2,
        target_weight: 66.5,
        plg_triceps: 7.4,
        plg_subscapular: 8.6,
        plg_bicep: 3.8,
        plg_suprailiac: 10.2,
        plg_supraspinal: 6.8,
        plg_abdominal: 11.8,
        plg_thigh: 11.4,
        plg_calf: 6.2,
        plg_chest: 5.6,
        plg_armpit: 6.4,
        prm_head: 56.4,
        prm_arm: 29.2,
        prm_arm_contracted: 31.8,
        prm_forearm: 26.4,
        prm_wrist: 16.4,
        prm_chest: 94.5,
        prm_waist: 74.8,
        prm_hip: 93.2,
        prm_thigh: 55.2,
        prm_calf: 37.1,
        dm_biacromial: 39.8,
        dm_biiliocristal: 27.6,
        dm_elbow: 6.9,
        dm_knee: 9.6,
        dm_wrist: 5.6,
        blood_pressure: '112/68',
        glucose: 84,
        hba1c: 5.0,
        hemoglobin: 15.8,
        cholesterol_total: 168,
        cholesterol_hdl: 62,
        cholesterol_ldl: 88,
        triglycerides: 89,
        creatinine: 0.96,
        uric_acid: 4.8,
        t3_t4: 'TSH 1.8 mUI/L / T4L 1.24 ng/dL',
        paraclinicals_notes: 'Hematocrito 46.5%; perfil lipídico y férrico óptimos para carga de volumen.',
        created_at: '2026-01-15T10:00:00.000Z',
        updated_at: '2026-01-15T10:00:00.000Z',
      },
      // 2. Mateo Vargas (Ciclismo de Ruta) — Control #2 (Específico Competitivo, ISAK Nivel 2 Kerr + Δ evolución)
      {
        id: 2,
        user_id: 1,
        nutritionist_id: 1,
        referenced_somatotype_id: 1,
        control: 2,
        evaluation_date: '2026-03-20',
        isak_profile_level: 'level2',
        height: 177.0,
        height_sitting: 92.8,
        weight: 67.1,
        wingspan: 179.5,
        training_period: 'Específico Competitivo Vuelta Nacional',
        fitness_level: 5,
        notes: 'Reducción marcada de sumatoria de 8 pliegues (-12.0 mm) con ganancia neta de perímetro crural corregido (4.9 W/kg FTP).',
        target_fat_pct: 7.2,
        target_imc: 21.2,
        target_weight: 66.5,
        plg_triceps: 6.1,
        plg_subscapular: 7.4,
        plg_bicep: 3.2,
        plg_suprailiac: 8.1,
        plg_supraspinal: 5.5,
        plg_abdominal: 9.2,
        plg_thigh: 9.6,
        plg_calf: 5.1,
        plg_chest: 4.6,
        plg_armpit: 5.3,
        prm_head: 56.4,
        prm_arm: 29.4,
        prm_arm_contracted: 32.1,
        prm_forearm: 26.5,
        prm_wrist: 16.3,
        prm_chest: 94.8,
        prm_waist: 72.6,
        prm_hip: 92.0,
        prm_thigh: 56.1,
        prm_calf: 37.5,
        dm_biacromial: 39.8,
        dm_biiliocristal: 27.6,
        dm_elbow: 6.9,
        dm_knee: 9.6,
        dm_wrist: 5.6,
        blood_pressure: '110/66',
        glucose: 82,
        hba1c: 4.9,
        hemoglobin: 16.1,
        cholesterol_total: 162,
        cholesterol_hdl: 65,
        cholesterol_ldl: 82,
        triglycerides: 76,
        creatinine: 0.94,
        uric_acid: 4.6,
        t3_t4: 'TSH 1.7 mUI/L / T4L 1.28 ng/dL',
        paraclinicals_notes: 'Excelente adaptación hematológica; ferritina estable en 94 ng/mL.',
        created_at: '2026-03-20T10:30:00.000Z',
        updated_at: '2026-03-20T10:30:00.000Z',
      },
      // 3. Sofía Castellanos (Natación 100m) — Control #1 (Preparatorio General, ISAK Nivel 2 Kerr)
      {
        id: 3,
        user_id: 2,
        nutritionist_id: 1,
        referenced_somatotype_id: 2,
        control: 1,
        evaluation_date: '2026-01-22',
        isak_profile_level: 'level2',
        height: 171.5,
        height_sitting: 89.6,
        weight: 63.4,
        wingspan: 176.0,
        training_period: 'Preparatorio General Fuerza en Agua',
        fitness_level: 4,
        notes: 'Buena envergadura relativa; foco en hipertrofia funcional de cintura escapular y ajuste fino de masa adiposa.',
        target_fat_pct: 14.5,
        target_imc: 21.0,
        target_weight: 61.8,
        plg_triceps: 12.2,
        plg_subscapular: 10.4,
        plg_bicep: 6.1,
        plg_suprailiac: 12.8,
        plg_supraspinal: 9.4,
        plg_abdominal: 13.6,
        plg_thigh: 17.8,
        plg_calf: 10.6,
        plg_chest: 7.8,
        plg_armpit: 8.6,
        prm_head: 54.8,
        prm_arm: 28.1,
        prm_arm_contracted: 30.2,
        prm_forearm: 24.1,
        prm_wrist: 15.2,
        prm_chest: 91.4,
        prm_waist: 68.5,
        prm_hip: 95.2,
        prm_thigh: 54.6,
        prm_calf: 35.4,
        dm_biacromial: 38.4,
        dm_biiliocristal: 27.2,
        dm_elbow: 6.2,
        dm_knee: 8.9,
        dm_wrist: 5.1,
        blood_pressure: '108/68',
        glucose: 85,
        hba1c: 5.1,
        hemoglobin: 13.9,
        cholesterol_total: 174,
        cholesterol_hdl: 66,
        cholesterol_ldl: 91,
        triglycerides: 84,
        creatinine: 0.79,
        uric_acid: 3.9,
        t3_t4: 'Eutiroidea (TSH 1.9 mUI/L)',
        paraclinicals_notes: 'Vitamina D 42 ng/mL; suplementación con creatina monohidrato iniciada.',
        created_at: '2026-01-22T11:00:00.000Z',
        updated_at: '2026-01-22T11:00:00.000Z',
      },
      // 4. Sofía Castellanos (Natación 100m) — Control #2 (Tapering Campeonato Nacional, ISAK Nivel 2 Kerr + Δ evolución)
      {
        id: 4,
        user_id: 2,
        nutritionist_id: 1,
        referenced_somatotype_id: 2,
        control: 2,
        evaluation_date: '2026-03-25',
        isak_profile_level: 'level2',
        height: 171.5,
        height_sitting: 89.6,
        weight: 62.1,
        wingspan: 176.0,
        training_period: 'Puesta a Punto (Tapering) Nacional 100m Libre',
        fitness_level: 5,
        notes: 'Recomposición exitosa: incremento de mesomorfia braquial/torácica y convergencia hacia somatotipo de referencia de velocidad.',
        target_fat_pct: 14.5,
        target_imc: 21.0,
        target_weight: 61.8,
        plg_triceps: 10.6,
        plg_subscapular: 9.1,
        plg_bicep: 5.2,
        plg_suprailiac: 10.9,
        plg_supraspinal: 8.1,
        plg_abdominal: 11.4,
        plg_thigh: 15.9,
        plg_calf: 9.3,
        plg_chest: 6.9,
        plg_armpit: 7.4,
        prm_head: 54.8,
        prm_arm: 28.6,
        prm_arm_contracted: 31.0,
        prm_forearm: 24.4,
        prm_wrist: 15.2,
        prm_chest: 92.3,
        prm_waist: 66.9,
        prm_hip: 94.1,
        prm_thigh: 55.0,
        prm_calf: 35.7,
        dm_biacromial: 38.5,
        dm_biiliocristal: 27.2,
        dm_elbow: 6.2,
        dm_knee: 8.9,
        dm_wrist: 5.1,
        blood_pressure: '106/66',
        glucose: 83,
        hba1c: 5.0,
        hemoglobin: 14.3,
        cholesterol_total: 169,
        cholesterol_hdl: 68,
        cholesterol_ldl: 85,
        triglycerides: 78,
        creatinine: 0.82,
        uric_acid: 3.8,
        t3_t4: 'Eutiroidea (TSH 1.8 mUI/L)',
        paraclinicals_notes: 'Estado hídrico óptimo y recuperación muscular completa previo a competencia.',
        created_at: '2026-03-25T11:30:00.000Z',
        updated_at: '2026-03-25T11:30:00.000Z',
      },
      // 5. Lucas Andrade (Atletismo Fondo) — Control #1 (ISAK Nivel 1 Perfil Restringido)
      {
        id: 5,
        user_id: 3,
        nutritionist_id: 1,
        referenced_somatotype_id: 3,
        control: 1,
        evaluation_date: '2026-02-18',
        isak_profile_level: 'level1',
        height: 173.0,
        height_sitting: null,
        weight: 59.4,
        wingspan: 174.5,
        training_period: 'Concentración en Altura (2550 msnm) — Media Maratón',
        fitness_level: 5,
        notes: 'Perfil ecto-mesomorfo clásico de fondista; evaluación ISAK Nivel 1 de monitoreo rápido en campamento.',
        target_fat_pct: 6.5,
        target_imc: 19.8,
        target_weight: 59.0,
        plg_triceps: 5.2,
        plg_subscapular: 6.4,
        plg_bicep: 2.9,
        plg_suprailiac: 6.8,
        plg_supraspinal: 4.9,
        plg_abdominal: 7.4,
        plg_thigh: 7.8,
        plg_calf: 4.4,
        plg_chest: 4.1,
        plg_armpit: 4.6,
        prm_head: null,
        prm_arm: 26.8,
        prm_arm_contracted: 29.1,
        prm_forearm: null,
        prm_wrist: 15.6,
        prm_chest: 89.5,
        prm_waist: 69.2,
        prm_hip: 87.8,
        prm_thigh: 50.4,
        prm_calf: 35.2,
        dm_biacromial: null,
        dm_biiliocristal: null,
        dm_elbow: 6.6,
        dm_knee: 9.2,
        dm_wrist: 5.4,
        blood_pressure: '104/64',
        glucose: 81,
        hba1c: 4.9,
        hemoglobin: 16.5,
        cholesterol_total: 158,
        cholesterol_hdl: 67,
        cholesterol_ldl: 76,
        triglycerides: 74,
        creatinine: 0.91,
        uric_acid: 4.4,
        t3_t4: 'TSH 1.6 mUI/L',
        paraclinicals_notes: 'Respuesta eritropoyética adecuada a hipoxia moderada en Paipa.',
        created_at: '2026-02-18T09:15:00.000Z',
        updated_at: '2026-02-18T09:15:00.000Z',
      },
      // 6. Valentina Ríos (Triatlón) — Control #1 (ISAK Nivel 2 Kerr 5 Masas)
      {
        id: 6,
        user_id: 4,
        nutritionist_id: 1,
        referenced_somatotype_id: 4,
        control: 1,
        evaluation_date: '2026-03-10',
        isak_profile_level: 'level2',
        height: 168.0,
        height_sitting: 88.2,
        weight: 57.8,
        wingspan: 170.0,
        training_period: 'Bloque Específico Ironman 70.3',
        fitness_level: 4,
        notes: 'Excelente índice músculo-óseo (IMO) para media distancia; estrategia de periodización de carbohidratos 80 g/h.',
        target_fat_pct: 13.8,
        target_imc: 20.4,
        target_weight: 57.5,
        plg_triceps: 9.8,
        plg_subscapular: 8.4,
        plg_bicep: 4.8,
        plg_suprailiac: 9.6,
        plg_supraspinal: 7.2,
        plg_abdominal: 10.4,
        plg_thigh: 14.6,
        plg_calf: 8.4,
        plg_chest: 6.2,
        plg_armpit: 6.8,
        prm_head: 54.1,
        prm_arm: 26.9,
        prm_arm_contracted: 29.0,
        prm_forearm: 23.2,
        prm_wrist: 14.8,
        prm_chest: 87.6,
        prm_waist: 65.4,
        prm_hip: 91.8,
        prm_thigh: 52.8,
        prm_calf: 34.9,
        dm_biacromial: 36.9,
        dm_biiliocristal: 26.8,
        dm_elbow: 6.0,
        dm_knee: 8.7,
        dm_wrist: 5.0,
        blood_pressure: '106/64',
        glucose: 82,
        hba1c: 5.0,
        hemoglobin: 14.1,
        cholesterol_total: 166,
        cholesterol_hdl: 70,
        cholesterol_ldl: 81,
        triglycerides: 73,
        creatinine: 0.78,
        uric_acid: 3.7,
        t3_t4: 'TSH 1.75 mUI/L',
        paraclinicals_notes: 'Biomarcadores de estrés oxidativo y perfil férrico dentro de meta.',
        created_at: '2026-03-10T16:00:00.000Z',
        updated_at: '2026-03-10T16:00:00.000Z',
      },
    ],
  };
}

const getSessionStorage = () => {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return window.sessionStorage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.sessionStorage) {
    return globalThis.sessionStorage;
  }
  return null;
};

const readDemoDb = () => {
  const storage = getSessionStorage();
  if (storage) {
    try {
      const raw = storage.getItem(DEMO_DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.user)) {
          return parsed;
        }
      }
      const seeded = createInitialDemoSeed();
      storage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(seeded));
      return deepClone(seeded);
    } catch {
      // Fallback to in-memory store if sessionStorage throws
    }
  }

  if (!memoryFallbackDb) {
    memoryFallbackDb = createInitialDemoSeed();
  }
  return deepClone(memoryFallbackDb);
};

const writeDemoDb = (db) => {
  memoryFallbackDb = deepClone(db);
  const storage = getSessionStorage();
  if (storage) {
    try {
      storage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }
  return db;
};

export function ensureDemoDatabase() {
  return readDemoDb();
}

export function resetDemoDatabase() {
  const seeded = createInitialDemoSeed();
  return writeDemoDb(seeded);
}

export function getDemoNutritionistProfile(id = 1) {
  const db = readDemoDb();
  const record =
    (db.nutritionist || []).find((n) => String(n.id) === String(id)) || db.nutritionist?.[0];
  if (!record) return null;

  const assignedUsersCount = (db.user || []).filter(
    (u) => String(u.nutritionist_id) === String(record.id)
  ).length;

  return {
    ...deepClone(record),
    users_aggregate: {
      aggregate: {
        count: assignedUsersCount,
      },
    },
  };
}

export function updateDemoNutritionistProfile({ id = 1, ...changes }) {
  const db = readDemoDb();
  const list = db.nutritionist || [];
  const idx = list.findIndex((n) => String(n.id) === String(id));
  const targetIdx = idx >= 0 ? idx : 0;
  if (targetIdx < 0 || !list[targetIdx]) {
    throw new Error('profile.not_found');
  }

  const allowedKeys = [
    'firstname',
    'lastname',
    'phone',
    'address',
    'clinic_name',
    'professional_license',
    'isak_certification',
    'specialty_tagline',
  ];

  const updated = {
    ...list[targetIdx],
    updated_at: new Date().toISOString(),
  };

  for (const key of allowedKeys) {
    if (changes[key] !== undefined) {
      updated[key] = changes[key];
    }
  }

  list[targetIdx] = updated;
  db.nutritionist = list;
  writeDemoDb(db);
  return getDemoNutritionistProfile(updated.id);
}

const idsEqual = (a, b) => {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) return false;
  return String(a) === String(b);
};

const stripWildcards = (pattern) =>
  String(pattern ?? '')
    .trim()
    .replace(/^%+/, '')
    .replace(/%+$/, '');

const matchOperator = (recordVal, op, expected) => {
  if (expected === undefined) return true;

  switch (op) {
    case '_ilike': {
      const needle = stripWildcards(expected).toLowerCase();
      if (!needle) return true;
      return String(recordVal ?? '')
        .toLowerCase()
        .includes(needle);
    }
    case '_like': {
      const needle = stripWildcards(expected);
      if (!needle) return true;
      return String(recordVal ?? '').includes(needle);
    }
    case '_eq': {
      if (expected === '' || expected === null) {
        return recordVal === expected;
      }
      if (typeof recordVal === 'number' || typeof expected === 'number') {
        const numA = Number(recordVal);
        const numB = Number(expected);
        if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
          return numA === numB;
        }
      }
      return recordVal === expected || String(recordVal ?? '') === String(expected);
    }
    case '_neq':
      return !matchOperator(recordVal, '_eq', expected);
    case '_in':
      return Array.isArray(expected) && expected.some((item) => idsEqual(recordVal, item));
    case '_gt':
      return Number(recordVal) > Number(expected);
    case '_gte':
      return Number(recordVal) >= Number(expected);
    case '_lt':
      return Number(recordVal) < Number(expected);
    case '_lte':
      return Number(recordVal) <= Number(expected);
    default:
      return true;
  }
};

const matchesFilter = (record, filter = {}) => {
  if (!filter || typeof filter !== 'object') return true;

  for (const [rawKey, expected] of Object.entries(filter)) {
    if (expected === undefined || expected === '') continue;

    if (rawKey === 'q') {
      const needle = stripWildcards(expected).toLowerCase();
      if (!needle) continue;
      const anyMatch = Object.values(record).some(
        (v) =>
          (typeof v === 'string' || typeof v === 'number') &&
          String(v).toLowerCase().includes(needle)
      );
      if (!anyMatch) return false;
      continue;
    }

    if (rawKey.includes('@')) {
      const [field, op] = rawKey.split('@');
      if (!matchOperator(record[field], op, expected)) {
        return false;
      }
      continue;
    }

    if (
      expected &&
      typeof expected === 'object' &&
      !Array.isArray(expected) &&
      Object.keys(expected).some((k) => k.startsWith('_'))
    ) {
      for (const [op, opVal] of Object.entries(expected)) {
        if (!matchOperator(record[rawKey], op, opVal)) {
          return false;
        }
      }
      continue;
    }

    if (Array.isArray(expected)) {
      if (!matchOperator(record[rawKey], '_in', expected)) {
        return false;
      }
      continue;
    }

    if (!matchOperator(record[rawKey], '_eq', expected)) {
      return false;
    }
  }

  return true;
};

const compareValues = (a, b, order = 'ASC') => {
  const dir = String(order).toUpperCase() === 'DESC' ? -1 : 1;
  if (a === b) return 0;
  if (a === null || a === undefined) return 1 * dir;
  if (b === null || b === undefined) return -1 * dir;

  if (typeof a === 'number' && typeof b === 'number') {
    return (a - b) * dir;
  }

  const strA = String(a);
  const strB = String(b);
  return strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' }) * dir;
};

const getCollection = (db, resource) => {
  if (!Array.isArray(db[resource])) {
    db[resource] = [];
  }
  return db[resource];
};

export const demoDataProvider = {
  getList: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const filtered = list.filter((item) => matchesFilter(item, params.filter));

    const sortField = params.sort?.field || 'id';
    const sortOrder = params.sort?.order || 'ASC';
    const sorted = [...filtered].sort((r1, r2) =>
      compareValues(r1[sortField], r2[sortField], sortOrder)
    );

    const page = Math.max(1, Number(params.pagination?.page) || 1);
    const perPage = Math.max(1, Number(params.pagination?.perPage) || 25);
    const start = (page - 1) * perPage;
    const paged = sorted.slice(start, start + perPage);

    return {
      data: deepClone(paged),
      total: filtered.length,
    };
  },

  getOne: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const found = list.find((item) => idsEqual(item.id, params.id));
    if (!found) {
      const err = new Error(`${resource} #${params.id} not found in demo database`);
      err.status = 404;
      throw err;
    }
    return { data: deepClone(found) };
  },

  getMany: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const ids = params.ids || [];
    const found = list.filter((item) => ids.some((id) => idsEqual(item.id, id)));
    return { data: deepClone(found) };
  },

  getManyReference: async (resource, params = {}) => {
    const mergedFilter = {
      ...(params.filter || {}),
      [params.target]: params.id,
    };
    return demoDataProvider.getList(resource, {
      ...params,
      filter: mergedFilter,
    });
  },

  create: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const maxId = list.reduce((max, item) => {
      const num = Number(item.id);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);

    const nowIso = new Date().toISOString();
    const newRecord = {
      ...deepClone(params.data || {}),
      id: params.data?.id !== undefined && params.data?.id !== null ? params.data.id : maxId + 1,
      created_at: params.data?.created_at || nowIso,
      updated_at: nowIso,
    };

    list.push(newRecord);
    writeDemoDb(db);
    return { data: deepClone(newRecord) };
  },

  update: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const idx = list.findIndex((item) => idsEqual(item.id, params.id));
    if (idx < 0) {
      const err = new Error(`${resource} #${params.id} not found in demo database`);
      err.status = 404;
      throw err;
    }

    const updatedRecord = {
      ...list[idx],
      ...deepClone(params.data || {}),
      id: list[idx].id,
      updated_at: new Date().toISOString(),
    };
    list[idx] = updatedRecord;
    writeDemoDb(db);
    return { data: deepClone(updatedRecord) };
  },

  updateMany: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const ids = params.ids || [];
    const updatedIds = [];
    const nowIso = new Date().toISOString();

    for (let i = 0; i < list.length; i++) {
      if (ids.some((targetId) => idsEqual(list[i].id, targetId))) {
        list[i] = {
          ...list[i],
          ...deepClone(params.data || {}),
          id: list[i].id,
          updated_at: nowIso,
        };
        updatedIds.push(list[i].id);
      }
    }

    writeDemoDb(db);
    return { data: updatedIds };
  },

  delete: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const idx = list.findIndex((item) => idsEqual(item.id, params.id));
    if (idx < 0) {
      return { data: deepClone(params.previousData || { id: params.id }) };
    }

    const [removed] = list.splice(idx, 1);
    writeDemoDb(db);
    return { data: deepClone(removed) };
  },

  deleteMany: async (resource, params = {}) => {
    const db = readDemoDb();
    const list = getCollection(db, resource);
    const ids = params.ids || [];
    const deletedIds = [];

    db[resource] = list.filter((item) => {
      const shouldDelete = ids.some((targetId) => idsEqual(item.id, targetId));
      if (shouldDelete) {
        deletedIds.push(item.id);
      }
      return !shouldDelete;
    });

    writeDemoDb(db);
    return { data: deletedIds };
  },
};

export default demoDataProvider;
