/// <reference types="cypress" />

import { buildSchema, graphqlSync } from 'graphql';
import { signSession } from '../../src/Providers/authProvider';

const HASURA_SDL = `
  scalar timestamptz
  scalar date
  scalar numeric

  input String_comparison_exp { _eq: String _ilike: String _like: String }
  input Int_comparison_exp { _eq: Int _in: [Int!] }
  input Boolean_comparison_exp { _eq: Boolean }
  type AggregateFields { count: Int! }

  input user_bool_exp {
    _and: [user_bool_exp!]
    id: Int_comparison_exp
    firstname: String_comparison_exp
    nutritionist_id: Int_comparison_exp
  }
  input user_order_by { id: String firstname: String }
  type user {
    id: Int!
    firstname: String
    lastname: String
    email: String
    gender: Boolean
    nutritionist_id: Int
    birthday: date
    sport_discipline: String
    default_target_fat_pct: numeric
    default_target_imc: numeric
    default_target_weight: numeric
    created_at: timestamptz
    updated_at: timestamptz
  }
  type user_aggregate { aggregate: AggregateFields }

  input nutritionist_bool_exp {
    _and: [nutritionist_bool_exp!]
    id: Int_comparison_exp
    email: String_comparison_exp
  }
  input nutritionist_order_by { id: String }
  type nutritionist {
    id: Int!
    firstname: String
    lastname: String
    email: String
    phone: String
    address: String
    clinic_name: String
    professional_license: String
    isak_certification: String
    specialty_tagline: String
    password: String
    created_at: timestamptz
    updated_at: timestamptz
  }
  type nutritionist_aggregate { aggregate: AggregateFields }

  input referenced_somatotype_bool_exp {
    _and: [referenced_somatotype_bool_exp!]
    id: Int_comparison_exp
    sport: String_comparison_exp
  }
  input referenced_somatotype_order_by { id: String sport: String }
  type referenced_somatotype {
    id: Int!
    sport: String
    gender: Boolean
    endomorph: numeric
    mesomorph: numeric
    ectomorph: numeric
    x: numeric
    y: numeric
    created_at: timestamptz
    updated_at: timestamptz
  }
  type referenced_somatotype_aggregate { aggregate: AggregateFields }

  input measurement_bool_exp {
    _and: [measurement_bool_exp!]
    _or: [measurement_bool_exp!]
    id: Int_comparison_exp
    user_id: Int_comparison_exp
    nutritionist_id: Int_comparison_exp
    notes: String_comparison_exp
  }
  input measurement_insert_input {
    user_id: Int
    nutritionist_id: Int
    referenced_somatotype_id: Int
    control: numeric
    isak_profile_level: String
    training_period: String
    evaluation_date: date
    notes: String
    weight: numeric
    height: numeric
    wingspan: numeric
    height_sitting: numeric
    target_fat_pct: numeric
    target_imc: numeric
    target_weight: numeric
    plg_triceps: numeric
    plg_bicep: numeric
    plg_subscapular: numeric
    plg_suprailiac: numeric
    plg_supraspinal: numeric
    plg_abdominal: numeric
    plg_thigh: numeric
    plg_calf: numeric
    plg_chest: numeric
    plg_armpit: numeric
    prm_head: numeric
    prm_arm: numeric
    prm_arm_contracted: numeric
    prm_forearm: numeric
    prm_wrist: numeric
    prm_waist: numeric
    prm_hip: numeric
    prm_calf: numeric
    prm_chest: numeric
    prm_thigh: numeric
    dm_biacromial: numeric
    dm_biiliocristal: numeric
    dm_elbow: numeric
    dm_knee: numeric
    dm_wrist: numeric
    x: numeric
    y: numeric
    fitness_level: numeric
    blood_pressure: String
    glucose: String
    hba1c: String
    hemoglobin: String
    cholesterol_total: String
    cholesterol_hdl: String
    cholesterol_ldl: String
    triglycerides: String
    creatinine: String
    uric_acid: String
    t3_t4: String
    paraclinicals_notes: String
  }
  input measurement_set_input {
    isak_profile_level: String
    notes: String
    weight: numeric
    height: numeric
    height_sitting: numeric
    prm_head: numeric
    prm_forearm: numeric
    dm_biacromial: numeric
    dm_biiliocristal: numeric
    target_fat_pct: numeric
    target_imc: numeric
    target_weight: numeric
  }
  input measurement_pk_columns_input { id: Int! }
  input measurement_order_by { id: String evaluation_date: String created_at: String }
  type measurement {
    id: Int!
    user_id: Int
    nutritionist_id: Int
    referenced_somatotype_id: Int
    control: numeric
    isak_profile_level: String
    training_period: String
    evaluation_date: date
    notes: String
    weight: numeric
    height: numeric
    wingspan: numeric
    height_sitting: numeric
    target_fat_pct: numeric
    target_imc: numeric
    target_weight: numeric
    plg_triceps: numeric
    plg_bicep: numeric
    plg_subscapular: numeric
    plg_suprailiac: numeric
    plg_supraspinal: numeric
    plg_abdominal: numeric
    plg_thigh: numeric
    plg_calf: numeric
    plg_chest: numeric
    plg_armpit: numeric
    prm_head: numeric
    prm_arm: numeric
    prm_arm_contracted: numeric
    prm_forearm: numeric
    prm_wrist: numeric
    prm_waist: numeric
    prm_hip: numeric
    prm_calf: numeric
    prm_chest: numeric
    prm_thigh: numeric
    dm_biacromial: numeric
    dm_biiliocristal: numeric
    dm_elbow: numeric
    dm_knee: numeric
    dm_wrist: numeric
    x: numeric
    y: numeric
    fitness_level: numeric
    blood_pressure: String
    glucose: String
    hba1c: String
    hemoglobin: String
    cholesterol_total: String
    cholesterol_hdl: String
    cholesterol_ldl: String
    creatinine: String
    uric_acid: String
    triglycerides: String
    t3_t4: String
    paraclinicals_notes: String
    created_at: timestamptz
    updated_at: timestamptz
  }
  type measurement_aggregate { aggregate: AggregateFields }
  type measurement_mutation_response { returning: [measurement!]! }

  type Query {
    user(where: user_bool_exp, limit: Int, offset: Int, order_by: [user_order_by!]): [user!]!
    user_aggregate(where: user_bool_exp): user_aggregate!
    nutritionist(where: nutritionist_bool_exp, limit: Int, offset: Int, order_by: [nutritionist_order_by!]): [nutritionist!]!
    nutritionist_aggregate(where: nutritionist_bool_exp): nutritionist_aggregate!
    referenced_somatotype(where: referenced_somatotype_bool_exp, limit: Int, offset: Int, order_by: [referenced_somatotype_order_by!]): [referenced_somatotype!]!
    referenced_somatotype_aggregate(where: referenced_somatotype_bool_exp): referenced_somatotype_aggregate!
    measurement(where: measurement_bool_exp, limit: Int, offset: Int, order_by: [measurement_order_by!]): [measurement!]!
    measurement_aggregate(where: measurement_bool_exp): measurement_aggregate!
  }

  type Mutation {
    insert_measurement(objects: [measurement_insert_input!]!): measurement_mutation_response
    update_measurement_by_pk(pk_columns: measurement_pk_columns_input!, _set: measurement_set_input): measurement
    delete_measurement(where: measurement_bool_exp!): measurement_mutation_response
  }
`;

const HASURA_SCHEMA = buildSchema(HASURA_SDL);

const extractSearchNeedle = (where) => {
  if (!where) return '';
  const serialized = JSON.stringify(where);
  const match = serialized.match(/"_(?:i?like)"\s*:\s*"%?([^"%]+)%?"/i);
  return match ? match[1].toLowerCase() : '';
};

const seedVerifiedSession = (win, payload) => {
  const signed = signSession(payload);
  const secret = window.sessionStorage.getItem('anthropometry_session_secret');
  if (secret) {
    win.sessionStorage.setItem('anthropometry_session_secret', secret);
  }
  win.localStorage.setItem('anthropometry_session', JSON.stringify(signed));
  win.localStorage.setItem('atelier_tour_completed', 'true');
  win.localStorage.removeItem('atelier_feature_preferences');
};

describe('Measurement E2E (Atelier Antropometría)', () => {
  let measurements;

  const users = [
    {
      id: 1,
      firstname: 'Cypress',
      lastname: 'User',
      email: 'ejemplo@ejemplo.com',
      gender: false,
      birthday: '2002-03-02',
      nutritionist_id: 1,
      created_at: '2025-01-19T00:00:00Z',
      updated_at: '2025-01-19T00:00:00Z',
      __typename: 'user',
    },
  ];

  const nutritionists = [
    {
      id: 1,
      firstname: 'Andres',
      lastname: 'Perez',
      email: 'andres.perez@atelier.com',
      password: null,
      created_at: '2025-01-19T00:00:00Z',
      updated_at: '2025-01-19T00:00:00Z',
      __typename: 'nutritionist',
    },
  ];

  const referencedSomatotypes = [
    {
      id: 1,
      sport: 'Baloncesto',
      gender: false,
      endomorph: 2.5,
      mesomorph: 4.2,
      ectomorph: 3.1,
      x: 0.6,
      y: 2.8,
      created_at: '2025-01-19T00:00:00Z',
      updated_at: '2025-01-19T00:00:00Z',
      __typename: 'referenced_somatotype',
    },
  ];

  const baseMeasurement = {
    id: 224,
    user_id: 1,
    nutritionist_id: 1,
    referenced_somatotype_id: 1,
    control: 1,
    training_period: 'GENERAL',
    evaluation_date: '2025-03-19',
    notes: 'Control Inicial',
    weight: 64.5,
    height: 168.0,
    plg_triceps: 11.2,
    plg_bicep: 5.4,
    plg_subscapular: 10.5,
    plg_suprailiac: 12.4,
    plg_supraspinal: 8.8,
    plg_abdominal: 14.0,
    plg_thigh: 16.2,
    plg_calf: 9.5,
    plg_chest: 6.5,
    plg_armpit: 6.0,
    prm_arm: 28.5,
    prm_arm_contracted: 30.2,
    prm_wrist: 15.4,
    prm_waist: 70.0,
    prm_hip: 95.0,
    prm_calf: 35.5,
    prm_chest: 88.0,
    prm_thigh: 55.0,
    dm_elbow: 6.2,
    dm_knee: 8.9,
    dm_wrist: 5.1,
    x: 0.4,
    y: 2.6,
    fitness_level: 7,
    creatinine: '0.9',
    uric_acid: '4.5',
    triglycerides: '95',
    t3_t4: '2.1',
    created_at: '2025-03-19T00:00:00Z',
    updated_at: '2025-03-19T00:00:00Z',
    __typename: 'measurement',
  };

  beforeEach(() => {
    measurements = [{ ...baseMeasurement }];

    cy.intercept('POST', '**/v1/graphql', (req) => {
      const op = req.body?.operationName;
      const query = req.body?.query || '';

      if (op === 'IntrospectionQuery' || query.includes('__schema')) {
        req.reply(
          graphqlSync({
            schema: HASURA_SCHEMA,
            source: query,
            variableValues: req.body?.variables,
          })
        );
        return;
      }

      if (op === 'FindNutritionist') {
        req.reply({ data: { nutritionist: nutritionists } });
        return;
      }

      if (op === 'user') {
        req.reply({
          data: query.includes('returning:')
            ? { returning: users }
            : {
                items: users,
                total: {
                  aggregate: { count: users.length, __typename: 'user_aggregate_fields' },
                  __typename: 'user_aggregate',
                },
              },
        });
        return;
      }

      if (op === 'nutritionist') {
        req.reply({
          data: query.includes('returning:')
            ? { returning: nutritionists }
            : {
                items: nutritionists,
                total: {
                  aggregate: { count: nutritionists.length, __typename: 'nutritionist_aggregate_fields' },
                  __typename: 'nutritionist_aggregate',
                },
              },
        });
        return;
      }

      if (op === 'referenced_somatotype') {
        req.reply({
          data: query.includes('returning:')
            ? { returning: referencedSomatotypes }
            : {
                items: referencedSomatotypes,
                total: {
                  aggregate: {
                    count: referencedSomatotypes.length,
                    __typename: 'referenced_somatotype_aggregate_fields',
                  },
                  __typename: 'referenced_somatotype_aggregate',
                },
              },
        });
        return;
      }

      if (op === 'measurement') {
        const targetId = Number(req.body?.variables?.where?.id?._eq);
        if (query.includes('returning:')) {
          const found = targetId ? measurements.filter((m) => m.id === targetId) : [];
          req.reply({ data: { returning: found.length ? found : measurements.slice(0, 1) } });
          return;
        }
        const needle = extractSearchNeedle(req.body?.variables?.where);
        const filtered = targetId
          ? measurements.filter((m) => m.id === targetId)
          : needle
            ? measurements.filter((m) => (m.notes || '').toLowerCase().includes(needle))
            : measurements;
        req.reply({
          data: {
            items: filtered,
            total: {
              aggregate: { count: filtered.length, __typename: 'measurement_aggregate_fields' },
              __typename: 'measurement_aggregate',
            },
          },
        });
        return;
      }

      if (op === 'insert_measurement') {
        const rawObjects = req.body?.variables?.objects;
        const input = (Array.isArray(rawObjects) ? rawObjects[0] : rawObjects) || {};
        const created = {
          ...baseMeasurement,
          ...input,
          id: 225,
          notes: input.notes || 'Control ISAK Abril',
          __typename: 'measurement',
        };
        measurements = [...measurements, created];
        req.reply({
          data: {
            data: {
              returning: [created],
              __typename: 'measurement_mutation_response',
            },
          },
        });
        return;
      }

      if (op === 'delete_measurement') {
        const targetId = Number(req.body?.variables?.where?.id?._eq);
        const deleted = measurements.filter((m) => !targetId || m.id === targetId);
        measurements = targetId ? measurements.filter((m) => m.id !== targetId) : [];
        req.reply({
          data: {
            data: {
              returning: deleted,
              __typename: 'measurement_mutation_response',
            },
          },
        });
      }
    }).as('graphql');
  });

  it('creates, filters, and deletes an anthropometric measurement on desktop', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/measurement', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'Andres Perez',
          email: 'andres.perez@atelier.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });

    cy.contains('tbody tr', 'Control Inicial').should('be.visible');
    cy.get('a[href="#/measurement/create"]').first().click();

    cy.get('.ra-input-user_id input[role="combobox"]').click();
    cy.get('[role="listbox"] [role="option"]').first().click();

    cy.get('.ra-input-referenced_somatotype_id input[role="combobox"]').click();
    cy.get('[role="listbox"] [role="option"]').first().click();

    cy.get('input[name="control"]').type('2');
    cy.get('input[name="training_period"]').type('COMPETITIVO');
    cy.get('input[name="evaluation_date"]').type('2025-04-10');
    cy.get('textarea[name="notes"], input[name="notes"]').first().type('Control ISAK Abril');
    cy.get('input[name="weight"]').type('74.5');
    cy.get('input[name="height"]').type('176.5');

    cy.get('input[name="plg_triceps"]').type('8.2');
    cy.get('input[name="plg_bicep"]').type('4.5');
    cy.get('input[name="plg_subscapular"]').type('10.2');
    cy.get('input[name="plg_suprailiac"]').type('12.0');
    cy.get('input[name="plg_supraspinal"]').type('7.6');
    cy.get('input[name="plg_abdominal"]').type('13.5');
    cy.get('input[name="plg_thigh"]').type('9.4');
    cy.get('input[name="plg_calf"]').type('6.8');
    cy.get('input[name="plg_chest"]').type('6.0');
    cy.get('input[name="plg_armpit"]').type('5.8');

    cy.get('input[name="prm_arm"]').type('34.5');
    cy.get('input[name="prm_arm_contracted"]').type('37.0');
    cy.get('input[name="prm_wrist"]').type('16.8');
    cy.get('input[name="prm_waist"]').type('78.0');
    cy.get('input[name="prm_hip"]').type('96.0');
    cy.get('input[name="prm_calf"]').type('37.5');
    cy.get('input[name="prm_chest"]').type('98.0');
    cy.get('input[name="prm_thigh"]').type('57.5');

    cy.get('input[name="dm_elbow"]').type('7.0');
    cy.get('input[name="dm_knee"]').type('9.6');
    cy.get('input[name="dm_wrist"]').type('5.5');

    cy.get('input[name="x"]').type('-0.4');
    cy.get('input[name="y"]').type('5.2');
    cy.get('input[name="fitness_level"]').type('8');

    cy.get('input[name="creatinine"]').type('1.0');
    cy.get('input[name="uric_acid"]').type('5.1');
    cy.get('input[name="triglycerides"]').type('105');
    cy.get('input[name="t3_t4"]').type('2.2');

    cy.get('form button[type="submit"]:visible').first().click();

    cy.hash().should('include', '/measurement/225');
    cy.get('a[href="#/measurement"]').first().click();
    cy.get('input[name="notes@_ilike"], input[name="notes@_like"]')
      .first()
      .clear()
      .type('Control ISAK Abril');

    cy.contains('tbody tr', 'Control ISAK Abril').should('be.visible');
    cy.contains('tbody tr', 'Control ISAK Abril')
      .find('.ra-delete-button')
      .first()
      .click();
    cy.get('.ra-confirm').click();

    cy.contains('tbody tr', 'Control ISAK Abril').should('not.exist');
  });

  it('renders MeasurementShow and Results without horizontal overflow at 320x568', () => {
    cy.viewport(320, 568);
    cy.visit('/#/results/224', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'Andres Perez',
          email: 'andres.perez@atelier.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });

    cy.contains(/CONTROL #1/i).should('be.visible');
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });
  });

  it('toggles ISAK Level 1 / Level 2 Kerr fields and applies Custom Clinical Targets presets in MeasurementCreate', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/measurement/create', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'Andres Perez',
          email: 'andres.perez@atelier.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });

    // Level 1 is active by default; Kerr Level 2 fields are hidden
    cy.get('[data-testid="isak-level1-btn"]').should('have.attr', 'aria-pressed', 'true');
    cy.get('[data-testid="isak-level2-btn"]').should('have.attr', 'aria-pressed', 'false');
    cy.get('input[name="height_sitting"]').should('not.exist');

    // Toggle to Level 2 (Full Kerr 5-Way Profile)
    cy.get('[data-testid="isak-level2-btn"]').click();
    cy.get('[data-testid="isak-level2-btn"]').should('have.attr', 'aria-pressed', 'true');
    cy.get('input[name="height_sitting"]').should('be.visible').type('90.4');
    cy.get('input[name="prm_head"]').should('be.visible').type('55.2');
    cy.get('input[name="prm_forearm"]').should('be.visible').type('25.1');
    cy.get('input[name="dm_biacromial"]').should('be.visible').type('38.6');
    cy.get('input[name="dm_biiliocristal"]').should('be.visible').type('27.4');

    // Toggle back to Level 1 and back to Level 2
    cy.get('[data-testid="isak-level1-btn"]').click();
    cy.get('input[name="height_sitting"]').should('not.exist');
    cy.get('[data-testid="isak-level2-btn"]').click();
    cy.get('input[name="height_sitting"]').should('be.visible');

    // Apply Custom Clinical Target Preset (High Performance) and custom target weight
    cy.get('[data-testid="target-preset-high_performance"]').click();
    cy.get('[data-testid="target-preset-high_performance"]').should(
      'have.attr',
      'aria-pressed',
      'true'
    );
    cy.get('input[name="target_fat_pct"]').should('have.value', '9');
    cy.get('input[name="target_imc"]').should('have.value', '22.5');
    cy.get('input[name="target_weight"]').type('63.0');

    // Fill baseline required measurements and submit
    cy.get('.ra-input-user_id input[role="combobox"]').click();
    cy.get('[role="listbox"] [role="option"]').first().click();
    cy.get('input[name="control"]').type('2');
    cy.get('input[name="evaluation_date"]').type('2025-05-01');
    cy.get('input[name="weight"]').type('64.0');
    cy.get('input[name="height"]').type('168.0');

    cy.get('form button[type="submit"]:visible').first().click();

    cy.hash().should('include', '/measurement/225');
    // Navigate to MeasurementShow to verify longitudinal delta chip against previous control #1 (id 224)
    cy.visit('/#/measurement/225/show');
    cy.get('[data-testid="delta-weight-chip"]').should('contain.text', '-0.5 kg');
  });
});
