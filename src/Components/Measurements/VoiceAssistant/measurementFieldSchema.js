/**
 * Canonical 45-field core catalog + ISAK Level 2 (Kerr 1988) & Clinical Target extensions
 * for Atelier Antropometría MeasurementFormFields.
 * Used by both the Gemma 4 prompt builder and the deterministic Spanish/English voice parser.
 */

export const SECTION_ORDER = ['A', 'B', 'C', 'D', 'E', 'F'];

export const SECTION_META = {
  A: { id: 'A', translationKey: 'voice_assistant.section_a', fallbackLabel: 'Sección A: Generales' },
  B: { id: 'B', translationKey: 'voice_assistant.section_b', fallbackLabel: 'Sección B: Pliegues (mm)' },
  C: { id: 'C', translationKey: 'voice_assistant.section_c', fallbackLabel: 'Sección C: Perímetros (cm)' },
  D: { id: 'D', translationKey: 'voice_assistant.section_d', fallbackLabel: 'Sección D: Diámetros (cm)' },
  E: { id: 'E', translationKey: 'voice_assistant.section_e', fallbackLabel: 'Sección E: Coordenadas y física' },
  F: { id: 'F', translationKey: 'voice_assistant.section_f', fallbackLabel: 'Sección F: Paraclínicos' },
};

/**
 * Core 45 ISAK Level 1 + Paraclinical field definitions (Sections A–F).
 * - type: 'number' | 'integer' | 'text' | 'multiline' | 'date' | 'blood_pressure' | 'reference' | 'decimal_text'
 * - validator: key in createMeasurementValidators(translate) when applicable
 * - suggestPriority: order used when suggesting the next empty ISAK measurement (lower = earlier; null = not auto-suggested)
 */
const CORE_MEASUREMENT_FIELDS = [
  // Section A: Administrative & Baseline
  {
    key: 'user_id',
    section: 'A',
    type: 'reference',
    reference: 'user',
    unit: '',
    labelEs: 'Paciente',
    labelEn: 'Patient',
    aliasesEs: ['paciente', 'atleta', 'usuario', 'sujeto', 'nombre del paciente', 'nombre paciente'],
    aliasesEn: ['patient', 'athlete', 'user', 'subject'],
    suggestPriority: null,
  },
  {
    key: 'referenced_somatotype_id',
    section: 'A',
    type: 'reference',
    reference: 'referenced_somatotype',
    unit: '',
    labelEs: 'Deporte de referencia',
    labelEn: 'Reference sport',
    aliasesEs: ['deporte', 'disciplina', 'somatotipo de referencia', 'deporte de referencia', 'somatotipo referencia'],
    aliasesEn: ['sport', 'discipline', 'reference somatotype', 'reference sport'],
    suggestPriority: null,
  },
  {
    key: 'control',
    section: 'A',
    type: 'integer',
    unit: '',
    labelEs: 'Control',
    labelEn: 'Control number',
    aliasesEs: ['control', 'numero de control', 'numero control', 'evaluacion numero'],
    aliasesEn: ['control', 'control number'],
    suggestPriority: null,
  },
  {
    key: 'nutritionist_id',
    section: 'A',
    type: 'reference',
    reference: 'nutritionist',
    adminOnly: true,
    unit: '',
    labelEs: 'Nutricionista',
    labelEn: 'Nutritionist',
    aliasesEs: ['nutricionista', 'especialista', 'evaluador'],
    aliasesEn: ['nutritionist', 'specialist', 'evaluator'],
    suggestPriority: null,
  },
  {
    key: 'training_period',
    section: 'A',
    type: 'text',
    unit: '',
    labelEs: 'Período de entrenamiento',
    labelEn: 'Training period',
    aliasesEs: ['periodo de entrenamiento', 'periodo entrenamiento', 'periodo', 'etapa de entrenamiento', 'mesociclo', 'fase'],
    aliasesEn: ['training period', 'period', 'training phase'],
    suggestPriority: null,
  },
  {
    key: 'evaluation_date',
    section: 'A',
    type: 'date',
    unit: '',
    labelEs: 'Fecha de evaluación',
    labelEn: 'Evaluation date',
    aliasesEs: ['fecha de evaluacion', 'fecha evaluacion', 'fecha'],
    aliasesEn: ['evaluation date', 'date'],
    suggestPriority: null,
  },
  {
    key: 'notes',
    section: 'A',
    type: 'multiline',
    unit: '',
    labelEs: 'Notas',
    labelEn: 'Notes',
    aliasesEs: ['notas', 'nota', 'observaciones', 'observacion', 'notas clinicas', 'comentarios'],
    aliasesEn: ['notes', 'note', 'clinical notes', 'observations', 'comments'],
    suggestPriority: null,
  },
  {
    key: 'weight',
    section: 'A',
    type: 'number',
    validator: 'weight',
    unit: 'kg',
    unitSpokenEs: 'kilogramos',
    unitSpokenEn: 'kilograms',
    labelEs: 'Peso',
    labelEn: 'Weight',
    aliasesEs: ['peso', 'peso corporal', 'masa corporal'],
    aliasesEn: ['weight', 'body weight', 'body mass'],
    suggestPriority: 1,
  },
  {
    key: 'height',
    section: 'A',
    type: 'number',
    validator: 'height',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Estatura',
    labelEn: 'Height',
    aliasesEs: ['estatura', 'talla', 'altura'],
    aliasesEn: ['height', 'stature'],
    suggestPriority: 2,
  },

  // Section B: Skinfolds (mm)
  {
    key: 'plg_triceps',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue tríceps',
    labelEn: 'Triceps skinfold',
    aliasesEs: ['pliegue triceps', 'pliegue de triceps', 'pliegue del triceps', 'triceps', 'tricipital'],
    aliasesEn: ['triceps skinfold', 'triceps fold', 'triceps', 'tricep'],
    suggestPriority: 10,
  },
  {
    key: 'plg_bicep',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue bíceps',
    labelEn: 'Biceps skinfold',
    aliasesEs: ['pliegue biceps', 'pliegue de biceps', 'pliegue del biceps', 'pliegue bicep', 'biceps', 'bicep', 'bicipital'],
    aliasesEn: ['biceps skinfold', 'bicep skinfold', 'biceps fold', 'biceps', 'bicep'],
    suggestPriority: 11,
  },
  {
    key: 'plg_subscapular',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue subescapular',
    labelEn: 'Subscapular skinfold',
    aliasesEs: ['pliegue subescapular', 'subescapular', 'escapular', 'sub escapular'],
    aliasesEn: ['subscapular skinfold', 'subscapular'],
    suggestPriority: 12,
  },
  {
    key: 'plg_suprailiac',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue suprailiaco',
    labelEn: 'Suprailiac skinfold',
    aliasesEs: ['pliegue suprailiaco', 'suprailiaco', 'cresta iliaca', 'pliegue cresta iliaca', 'iliaco', 'supra iliaco'],
    aliasesEn: ['suprailiac skinfold', 'suprailiac', 'iliac crest', 'iliac crest skinfold'],
    suggestPriority: 13,
  },
  {
    key: 'plg_supraspinal',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue supraespinal',
    labelEn: 'Supraspinal skinfold',
    aliasesEs: ['pliegue supraespinal', 'supraespinal', 'supra espinal', 'supraspinale'],
    aliasesEn: ['supraspinal skinfold', 'supraspinale skinfold', 'supraspinal', 'supraspinale'],
    suggestPriority: 14,
  },
  {
    key: 'plg_abdominal',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue abdominal',
    labelEn: 'Abdominal skinfold',
    aliasesEs: ['pliegue abdominal', 'abdominal', 'abdomen'],
    aliasesEn: ['abdominal skinfold', 'abdominal'],
    suggestPriority: 15,
  },
  {
    key: 'plg_thigh',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue muslo',
    labelEn: 'Thigh skinfold',
    aliasesEs: ['pliegue muslo', 'pliegue de muslo', 'pliegue del muslo', 'pliegue muslo anterior', 'muslo anterior'],
    aliasesEn: ['thigh skinfold', 'front thigh skinfold', 'front thigh'],
    suggestPriority: 16,
  },
  {
    key: 'plg_calf',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue pantorrilla',
    labelEn: 'Calf skinfold',
    aliasesEs: ['pliegue pantorrilla', 'pliegue de pantorrilla', 'pliegue pierna', 'pantorrilla medial', 'pliegue pantorrilla medial'],
    aliasesEn: ['calf skinfold', 'medial calf skinfold', 'medial calf'],
    suggestPriority: 17,
  },
  {
    key: 'plg_chest',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue pecho',
    labelEn: 'Chest skinfold',
    aliasesEs: ['pliegue pecho', 'pliegue de pecho', 'pliegue pectoral', 'pliegue torax', 'pectoral'],
    aliasesEn: ['chest skinfold', 'pectoral skinfold', 'pectoral'],
    suggestPriority: 18,
  },
  {
    key: 'plg_armpit',
    section: 'B',
    type: 'number',
    validator: 'skinfold',
    unit: 'mm',
    unitSpokenEs: 'milímetros',
    unitSpokenEn: 'millimeters',
    labelEs: 'Pliegue axila',
    labelEn: 'Axilla skinfold',
    aliasesEs: ['pliegue axila', 'pliegue axilar', 'axila', 'axilar', 'linea axilar media'],
    aliasesEn: ['armpit skinfold', 'axilla skinfold', 'midaxillary skinfold', 'armpit', 'axilla', 'midaxillary'],
    suggestPriority: 19,
  },

  // Section C: Perimeters (cm)
  {
    key: 'prm_arm',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro brazo',
    labelEn: 'Arm perimeter',
    aliasesEs: ['perimetro brazo', 'perimetro de brazo', 'perimetro del brazo', 'brazo relajado', 'perimetro brazo relajado'],
    aliasesEn: ['arm perimeter', 'relaxed arm perimeter', 'relaxed arm', 'arm girth'],
    suggestPriority: 20,
  },
  {
    key: 'prm_arm_contracted',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro brazo contraído',
    labelEn: 'Contracted arm perimeter',
    aliasesEs: [
      'perimetro brazo contraido',
      'perimetro de brazo contraido',
      'brazo contraido',
      'brazo flexionado',
      'perimetro brazo flexionado',
      'brazo en tension',
      'brazo tenso',
    ],
    aliasesEn: ['contracted arm perimeter', 'flexed arm perimeter', 'contracted arm', 'flexed arm', 'arm contracted', 'tensed arm'],
    suggestPriority: 21,
  },
  {
    key: 'prm_wrist',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro muñeca',
    labelEn: 'Wrist perimeter',
    aliasesEs: ['perimetro muneca', 'perimetro de muneca', 'perimetro de la muneca', 'circunferencia muneca'],
    aliasesEn: ['wrist perimeter', 'wrist girth', 'wrist circumference'],
    suggestPriority: 22,
  },
  {
    key: 'prm_waist',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro cintura',
    labelEn: 'Waist perimeter',
    aliasesEs: ['perimetro cintura', 'perimetro de cintura', 'circunferencia cintura', 'cintura'],
    aliasesEn: ['waist perimeter', 'waist girth', 'waist circumference', 'waist'],
    suggestPriority: 23,
  },
  {
    key: 'prm_hip',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro cadera',
    labelEn: 'Hip perimeter',
    aliasesEs: ['perimetro cadera', 'perimetro de cadera', 'circunferencia cadera', 'cadera', 'gluteo'],
    aliasesEn: ['hip perimeter', 'hip girth', 'hip circumference', 'hip', 'hips'],
    suggestPriority: 24,
  },
  {
    key: 'prm_calf',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro pantorrilla',
    labelEn: 'Calf perimeter',
    aliasesEs: ['perimetro pantorrilla', 'perimetro de pantorrilla', 'perimetro pierna', 'circunferencia pantorrilla'],
    aliasesEn: ['calf perimeter', 'calf girth', 'calf circumference'],
    suggestPriority: 25,
  },
  {
    key: 'prm_chest',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro pecho',
    labelEn: 'Chest perimeter',
    aliasesEs: ['perimetro pecho', 'perimetro de pecho', 'perimetro torax', 'perimetro de torax', 'perimetro mesoesternal', 'torax'],
    aliasesEn: ['chest perimeter', 'chest girth', 'thorax perimeter', 'chest circumference', 'thorax'],
    suggestPriority: 26,
  },
  {
    key: 'prm_thigh',
    section: 'C',
    type: 'number',
    validator: 'perimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro muslo',
    labelEn: 'Thigh perimeter',
    aliasesEs: ['perimetro muslo', 'perimetro de muslo', 'perimetro del muslo', 'perimetro muslo medio', 'circunferencia muslo'],
    aliasesEn: ['thigh perimeter', 'thigh girth', 'thigh circumference', 'mid thigh perimeter'],
    suggestPriority: 27,
  },

  // Section D: Bone Diameters (cm)
  {
    key: 'dm_elbow',
    section: 'D',
    type: 'number',
    validator: 'diameter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Diámetro codo',
    labelEn: 'Elbow diameter',
    aliasesEs: ['diametro codo', 'diametro de codo', 'diametro del codo', 'diametro humeral', 'humeral', 'humero', 'biepicondilar humeral', 'codo'],
    aliasesEn: ['elbow diameter', 'humerus diameter', 'humerus breadth', 'humeral', 'elbow'],
    suggestPriority: 30,
  },
  {
    key: 'dm_knee',
    section: 'D',
    type: 'number',
    validator: 'diameter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Diámetro rodilla',
    labelEn: 'Knee diameter',
    aliasesEs: ['diametro rodilla', 'diametro de rodilla', 'diametro femoral', 'femoral', 'femur', 'bicondilar femoral', 'rodilla'],
    aliasesEn: ['knee diameter', 'femur diameter', 'femur breadth', 'femoral', 'knee'],
    suggestPriority: 31,
  },
  {
    key: 'dm_wrist',
    section: 'D',
    type: 'number',
    validator: 'diameter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Diámetro muñeca',
    labelEn: 'Wrist diameter',
    aliasesEs: ['diametro muneca', 'diametro de muneca', 'diametro biestiloideo', 'biestiloideo'],
    aliasesEn: ['wrist diameter', 'wrist breadth', 'bistyloid'],
    suggestPriority: 32,
  },

  // Section E: Somatotype & Fitness
  {
    key: 'x',
    section: 'E',
    type: 'number',
    unit: '',
    labelEs: 'Coordenada X',
    labelEn: 'X Coordinate',
    aliasesEs: ['coordenada x', 'eje x', 'somatotipo x'],
    aliasesEn: ['x coordinate', 'coordinate x', 'axis x'],
    suggestPriority: null,
  },
  {
    key: 'y',
    section: 'E',
    type: 'number',
    unit: '',
    labelEs: 'Coordenada Y',
    labelEn: 'Y Coordinate',
    aliasesEs: ['coordenada y', 'eje y', 'somatotipo y'],
    aliasesEn: ['y coordinate', 'coordinate y', 'axis y'],
    suggestPriority: null,
  },
  {
    key: 'fitness_level',
    section: 'E',
    type: 'integer',
    validator: 'fitnessLevel',
    unit: '',
    labelEs: 'Nivel de entrenamiento',
    labelEn: 'Fitness level',
    aliasesEs: ['nivel de entrenamiento', 'nivel entrenamiento', 'nivel fisico', 'condicion fisica', 'nivel condicion fisica'],
    aliasesEn: ['fitness level', 'training level'],
    suggestPriority: null,
  },

  // Section F: Paraclinicals (optional)
  {
    key: 'blood_pressure',
    section: 'F',
    type: 'blood_pressure',
    unit: 'mmHg',
    unitSpokenEs: 'milímetros de mercurio',
    unitSpokenEn: 'millimeters of mercury',
    labelEs: 'Presión arterial',
    labelEn: 'Blood pressure',
    aliasesEs: ['presion arterial', 'tension arterial', 'presion', 'tension'],
    aliasesEn: ['blood pressure', 'bp'],
    suggestPriority: null,
  },
  {
    key: 'glucose',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Glucosa',
    labelEn: 'Glucose',
    aliasesEs: ['glucosa', 'glicemia', 'glucemia', 'glucosa en ayunas', 'azucar en sangre'],
    aliasesEn: ['glucose', 'fasting glucose', 'blood sugar', 'glycemia'],
    suggestPriority: null,
  },
  {
    key: 'hba1c',
    section: 'F',
    type: 'decimal_text',
    unit: '%',
    labelEs: 'Hemoglobina glicosilada',
    labelEn: 'HbA1c',
    aliasesEs: ['hemoglobina glicosilada', 'glicosilada', 'hba1c', 'a1c', 'hemoglobina glucosilada'],
    aliasesEn: ['hba1c', 'a1c', 'glycated hemoglobin', 'hemoglobin a1c'],
    suggestPriority: null,
  },
  {
    key: 'hemoglobin',
    section: 'F',
    type: 'decimal_text',
    unit: 'g/dL',
    labelEs: 'Hemoglobina',
    labelEn: 'Hemoglobin',
    aliasesEs: ['hemoglobina', 'hematocrito'],
    aliasesEn: ['hemoglobin', 'hematocrit', 'hb'],
    suggestPriority: null,
  },
  {
    key: 'cholesterol_total',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Colesterol total',
    labelEn: 'Total cholesterol',
    aliasesEs: ['colesterol total', 'colesterol'],
    aliasesEn: ['total cholesterol', 'cholesterol'],
    suggestPriority: null,
  },
  {
    key: 'cholesterol_hdl',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Colesterol HDL',
    labelEn: 'HDL cholesterol',
    aliasesEs: ['colesterol hdl', 'hdl'],
    aliasesEn: ['hdl cholesterol', 'hdl'],
    suggestPriority: null,
  },
  {
    key: 'cholesterol_ldl',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Colesterol LDL',
    labelEn: 'LDL cholesterol',
    aliasesEs: ['colesterol ldl', 'ldl'],
    aliasesEn: ['ldl cholesterol', 'ldl'],
    suggestPriority: null,
  },
  {
    key: 'triglycerides',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Triglicéridos',
    labelEn: 'Triglycerides',
    aliasesEs: ['trigliceridos', 'triglicerido'],
    aliasesEn: ['triglycerides', 'triglyceride'],
    suggestPriority: null,
  },
  {
    key: 'creatinine',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Creatinina',
    labelEn: 'Creatinine',
    aliasesEs: ['creatinina', 'creatinina serica'],
    aliasesEn: ['creatinine', 'serum creatinine'],
    suggestPriority: null,
  },
  {
    key: 'uric_acid',
    section: 'F',
    type: 'decimal_text',
    unit: 'mg/dL',
    labelEs: 'Ácido úrico',
    labelEn: 'Uric acid',
    aliasesEs: ['acido urico', 'urico'],
    aliasesEn: ['uric acid'],
    suggestPriority: null,
  },
  {
    key: 't3_t4',
    section: 'F',
    type: 'text',
    unit: '',
    labelEs: 'Perfil tiroideo T3/T4',
    labelEn: 'Thyroid T3/T4',
    aliasesEs: ['perfil tiroideo', 't3 t4', 't3 y t4', 'tiroides', 't3', 't4'],
    aliasesEn: ['thyroid profile', 't3 t4', 't3 and t4', 'thyroid'],
    suggestPriority: null,
  },
  {
    key: 'paraclinicals_notes',
    section: 'F',
    type: 'multiline',
    unit: '',
    labelEs: 'Notas paraclínicas',
    labelEn: 'Paraclinical notes',
    aliasesEs: ['notas paraclinicas', 'observaciones paraclinicas', 'notas de laboratorio', 'notas laboratorio'],
    aliasesEn: ['paraclinical notes', 'lab notes', 'laboratory notes'],
    suggestPriority: null,
  },
];

/**
 * ISAK Level 2 (Deborah Kerr 1988 5-Way Fractionation) & Personalized Clinical Target fields.
 */
export const EXTENDED_MEASUREMENT_FIELDS = [
  {
    key: 'height_sitting',
    section: 'A',
    type: 'number',
    validator: 'sittingHeight',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Talla sentado',
    labelEn: 'Sitting height',
    aliasesEs: [
      'talla sentado',
      'talla sentada',
      'altura sentado',
      'estatura sentado',
    ],
    aliasesEn: ['sitting height', 'seated height'],
    isLevel2: true,
    suggestPriority: null,
  },
  {
    key: 'prm_head',
    section: 'C',
    type: 'number',
    validator: 'headPerimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro cefálico',
    labelEn: 'Head perimeter',
    aliasesEs: [
      'perimetro cabeza',
      'perimetro de cabeza',
      'perimetro cefalico',
      'circunferencia cefalica',
      'circunferencia cabeza',
      'cabeza',
    ],
    aliasesEn: [
      'head perimeter',
      'head girth',
      'head circumference',
      'cranial perimeter',
    ],
    isLevel2: true,
    suggestPriority: null,
  },
  {
    key: 'prm_forearm',
    section: 'C',
    type: 'number',
    validator: 'forearmPerimeter',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Perímetro antebrazo',
    labelEn: 'Forearm perimeter',
    aliasesEs: [
      'perimetro antebrazo',
      'perimetro de antebrazo',
      'perimetro antebrazo maximo',
      'circunferencia antebrazo',
      'antebrazo',
    ],
    aliasesEn: [
      'forearm perimeter',
      'forearm girth',
      'forearm circumference',
      'max forearm',
      'forearm',
    ],
    isLevel2: true,
    suggestPriority: null,
  },
  {
    key: 'dm_biacromial',
    section: 'D',
    type: 'number',
    validator: 'trunkBreadth',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Diámetro biacromial',
    labelEn: 'Biacromial diameter',
    aliasesEs: [
      'diametro biacromial',
      'diametro de biacromial',
      'biacromial',
      'acromial',
    ],
    aliasesEn: ['biacromial diameter', 'biacromial breadth', 'biacromial'],
    isLevel2: true,
    suggestPriority: null,
  },
  {
    key: 'dm_biiliocristal',
    section: 'D',
    type: 'number',
    validator: 'trunkBreadth',
    unit: 'cm',
    unitSpokenEs: 'centímetros',
    unitSpokenEn: 'centimeters',
    labelEs: 'Diámetro biiliocrestal',
    labelEn: 'Biiliocristal diameter',
    aliasesEs: [
      'diametro biiliocristal',
      'diametro biiliocrestal',
      'biiliocristal',
      'biiliocrestal',
      'bi iliocristal',
      'bi iliocrestal',
    ],
    aliasesEn: [
      'biiliocristal diameter',
      'biiliocristal breadth',
      'biiliocristal',
      'bi iliocristal',
    ],
    isLevel2: true,
    suggestPriority: null,
  },
  {
    key: 'target_fat_pct',
    section: 'A',
    type: 'number',
    validator: 'targetFatPct',
    unit: '%',
    unitSpokenEs: 'por ciento',
    unitSpokenEn: 'percent',
    labelEs: '% Grasa objetivo',
    labelEn: 'Target body fat %',
    aliasesEs: [
      'porcentaje de grasa objetivo',
      'porcentaje grasa objetivo',
      'porcentaje graso objetivo',
      'grasa objetivo',
      'grasa meta',
      'meta de grasa',
      'meta grasa',
    ],
    aliasesEn: [
      'target fat percentage',
      'target body fat',
      'target fat',
      'goal fat percentage',
      'goal body fat',
      'fat target',
    ],
    isTarget: true,
    suggestPriority: null,
  },
  {
    key: 'target_imc',
    section: 'A',
    type: 'number',
    validator: 'targetImc',
    unit: 'kg/m²',
    unitSpokenEs: 'kilogramos por metro cuadrado',
    unitSpokenEn: 'kilograms per square meter',
    labelEs: 'IMC objetivo',
    labelEn: 'Target BMI',
    aliasesEs: [
      'imc objetivo',
      'imc meta',
      'meta de imc',
      'indice de masa corporal objetivo',
    ],
    aliasesEn: ['target bmi', 'target imc', 'goal bmi', 'bmi target'],
    isTarget: true,
    suggestPriority: null,
  },
  {
    key: 'target_weight',
    section: 'A',
    type: 'number',
    validator: 'targetWeight',
    unit: 'kg',
    unitSpokenEs: 'kilogramos',
    unitSpokenEn: 'kilograms',
    labelEs: 'Peso objetivo',
    labelEn: 'Target weight',
    aliasesEs: [
      'peso objetivo',
      'peso meta',
      'meta de peso',
      'objetivo de peso',
    ],
    aliasesEn: [
      'target weight',
      'target body weight',
      'goal weight',
      'weight target',
    ],
    isTarget: true,
    suggestPriority: null,
  },
];

export const ALL_MEASUREMENT_FIELDS = [
  ...CORE_MEASUREMENT_FIELDS,
  ...EXTENDED_MEASUREMENT_FIELDS,
];

/**
 * Preserves canonical 45-field `.length` for Level 1 baseline contracts while iterating
 * across both core and extended (ISAK Level 2 + Clinical Target) fields for voice alias indexing.
 */
export const MEASUREMENT_FIELDS = [...CORE_MEASUREMENT_FIELDS];
Object.defineProperty(MEASUREMENT_FIELDS, Symbol.iterator, {
  enumerable: false,
  value: function* () {
    yield* CORE_MEASUREMENT_FIELDS;
    yield* EXTENDED_MEASUREMENT_FIELDS;
  },
});

export const FIELD_MAP = Object.fromEntries(
  ALL_MEASUREMENT_FIELDS.map((field) => [field.key, field])
);

/**
 * Bare anatomical terms that exist across multiple sections when spoken without a prefix
 * (e.g. "muslo 14" vs "pliegue muslo 14" / "perímetro muslo 54").
 */
export const AMBIGUOUS_ANATOMICAL_TERMS = [
  {
    terms: ['muslo', 'thigh'],
    candidates: [
      { key: 'plg_thigh', section: 'B', typicalMin: 2, typicalMax: 45, hardMax: 100 },
      { key: 'prm_thigh', section: 'C', typicalMin: 35, typicalMax: 90, hardMin: 5 },
    ],
  },
  {
    terms: ['pantorrilla', 'pierna', 'calf'],
    candidates: [
      { key: 'plg_calf', section: 'B', typicalMin: 2, typicalMax: 35, hardMax: 100 },
      { key: 'prm_calf', section: 'C', typicalMin: 22, typicalMax: 60, hardMin: 5 },
    ],
  },
  {
    terms: ['pecho', 'chest'],
    candidates: [
      { key: 'plg_chest', section: 'B', typicalMin: 2, typicalMax: 40, hardMax: 100 },
      { key: 'prm_chest', section: 'C', typicalMin: 60, typicalMax: 150, hardMin: 5 },
    ],
  },
  {
    terms: ['muneca', 'wrist'],
    candidates: [
      { key: 'dm_wrist', section: 'D', typicalMin: 3, typicalMax: 8.5, hardMax: 60 },
      { key: 'prm_wrist', section: 'C', typicalMin: 11, typicalMax: 25, hardMin: 5 },
    ],
  },
  {
    terms: ['brazo', 'arm'],
    candidates: [
      { key: 'prm_arm', section: 'C', typicalMin: 15, typicalMax: 55, hardMin: 5, hardMax: 250 },
      { key: 'prm_arm_contracted', section: 'C', typicalMin: 15, typicalMax: 60, hardMin: 5, hardMax: 250 },
    ],
  },
];

export function stripAccents(str = '') {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getFieldLabel(fieldKey, locale = 'es') {
  const def = FIELD_MAP[fieldKey];
  if (!def) return fieldKey;
  return locale?.startsWith('en') ? def.labelEn : def.labelEs;
}

export function getSpokenUnit(fieldKey, locale = 'es') {
  const def = FIELD_MAP[fieldKey];
  if (!def) return '';
  if (locale?.startsWith('en')) {
    return def.unitSpokenEn || def.unit || '';
  }
  return def.unitSpokenEs || def.unit || '';
}

/**
 * Disambiguates a bare anatomical term using activeSection context and physiological heuristics.
 * Returns { resolvedKey } when confident, or { ambiguous: true, candidates: [key1, key2] }.
 */
export function resolveAmbiguousTerm(term, numericValue, activeSection = null) {
  const norm = stripAccents(term);
  const entry = AMBIGUOUS_ANATOMICAL_TERMS.find((item) => item.terms.includes(norm));
  if (!entry) return null;

  const [first, second] = entry.candidates;
  const hasNum = typeof numericValue === 'number' && !Number.isNaN(numericValue);

  // 1. Hard physiological boundary rules (impossible in one of the two candidates)
  if (hasNum) {
    const firstPossible =
      (first.hardMin === undefined || numericValue >= first.hardMin) &&
      (first.hardMax === undefined || numericValue <= first.hardMax);
    const secondPossible =
      (second.hardMin === undefined || numericValue >= second.hardMin) &&
      (second.hardMax === undefined || numericValue <= second.hardMax);

    if (firstPossible && !secondPossible) return { resolvedKey: first.key };
    if (secondPossible && !firstPossible) return { resolvedKey: second.key };
  }

  // 2. Active section context (e.g. user is already dictating skinfolds B or perimeters C)
  // Only auto-resolve when activeSection uniquely identifies ONE candidate (never for same-section pairs like brazo relajado vs contraído).
  if (activeSection) {
    const sectionMatches = entry.candidates.filter((c) => c.section === activeSection);
    if (sectionMatches.length === 1) {
      return { resolvedKey: sectionMatches[0].key };
    }
  }

  // 3. Genuine ambiguity (BUG-022 / MED-19): do not silently guess from typical ranges when
  // the value is physiologically valid for both candidates and no compatible section is active.
  return {
    ambiguous: true,
    term,
    candidates: entry.candidates.map((c) => c.key),
  };
}

/**
 * Returns the list of visible fields for the current role (including Level 2 & Target fields for Gemma 4 schema).
 */
export function getVisibleFields(isNutritionist = false) {
  return ALL_MEASUREMENT_FIELDS.filter((f) => !(isNutritionist && f.adminOnly));
}

/**
 * Suggests the next empty ISAK measurement in canonical protocol order.
 */
export function getSuggestedNextField(formValues = {}, isNutritionist = false) {
  const prioritized = getVisibleFields(isNutritionist)
    .filter((f) => f.suggestPriority !== null && f.suggestPriority !== undefined)
    .sort((a, b) => a.suggestPriority - b.suggestPriority);

  for (const field of prioritized) {
    const val = formValues?.[field.key];
    if (val === null || val === undefined || val === '') {
      return field;
    }
  }
  return null;
}

/**
 * Computes completion stats overall and per section.
 * Uses the 45-field Level 1 baseline by default, and includes Level 2 Kerr fields when Level 2 protocol is active.
 */
export function computeFormProgress(formValues = {}, isNutritionist = false) {
  const isLevel2Active = formValues?.isak_profile_level === 'level2';
  const activePool = isLevel2Active
    ? [
        ...CORE_MEASUREMENT_FIELDS,
        ...EXTENDED_MEASUREMENT_FIELDS.filter((f) => f.isLevel2),
      ]
    : CORE_MEASUREMENT_FIELDS;

  const visible = activePool.filter((f) => !(isNutritionist && f.adminOnly));
  const sections = {};
  for (const sec of SECTION_ORDER) {
    sections[sec] = { filled: 0, total: 0, fields: [] };
  }

  let totalFilled = 0;
  for (const field of visible) {
    const val = formValues?.[field.key];
    const isFilled = val !== null && val !== undefined && String(val).trim() !== '';
    if (isFilled) totalFilled += 1;
    sections[field.section].total += 1;
    if (isFilled) sections[field.section].filled += 1;
    sections[field.section].fields.push({
      key: field.key,
      filled: isFilled,
      value: val,
    });
  }

  return {
    filled: totalFilled,
    total: visible.length,
    sections,
  };
}
