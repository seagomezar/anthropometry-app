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
    _or: [user_bool_exp!]
    id: Int_comparison_exp
    firstname: String_comparison_exp
    lastname: String_comparison_exp
    email: String_comparison_exp
    nutritionist_id: Int_comparison_exp
  }
  input user_insert_input {
    firstname: String
    lastname: String
    email: String
    phone: String
    address: String
    birthday: date
    gender: Boolean
    nutritionist_id: Int
    sport_discipline: String
    default_target_fat_pct: numeric
    default_target_imc: numeric
    default_target_weight: numeric
    password: String
    image: String
  }
  input user_set_input {
    firstname: String
    lastname: String
    email: String
    phone: String
    address: String
    birthday: date
    gender: Boolean
    nutritionist_id: Int
    sport_discipline: String
    default_target_fat_pct: numeric
    default_target_imc: numeric
    default_target_weight: numeric
    password: String
  }
  input user_pk_columns_input { id: Int! }
  input user_order_by { id: String firstname: String created_at: String }
  type user {
    id: Int!
    firstname: String
    lastname: String
    email: String
    phone: String
    address: String
    birthday: date
    gender: Boolean
    image: String
    nutritionist_id: Int
    sport_discipline: String
    default_target_fat_pct: numeric
    default_target_imc: numeric
    default_target_weight: numeric
    password: String
    created_at: timestamptz
    updated_at: timestamptz
  }
  type user_aggregate { aggregate: AggregateFields }
  type user_mutation_response { returning: [user!]! }

  input nutritionist_bool_exp {
    _and: [nutritionist_bool_exp!]
    _or: [nutritionist_bool_exp!]
    id: Int_comparison_exp
    firstname: String_comparison_exp
    email: String_comparison_exp
  }
  input nutritionist_insert_input {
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
  }
  input nutritionist_set_input {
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
  }
  input nutritionist_pk_columns_input { id: Int! }
  input nutritionist_order_by { id: String firstname: String }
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
  type nutritionist_mutation_response { returning: [nutritionist!]! }

  input measurement_bool_exp {
    _and: [measurement_bool_exp!]
    id: Int_comparison_exp
    user_id: Int_comparison_exp
    nutritionist_id: Int_comparison_exp
    notes: String_comparison_exp
  }
  input measurement_order_by { id: String evaluation_date: String created_at: String }
  type measurement {
    id: Int!
    user_id: Int
    nutritionist_id: Int
    referenced_somatotype_id: Int
    control: numeric
    height: numeric
    weight: numeric
    evaluation_date: date
    notes: String
    training_period: String
    created_at: timestamptz
    updated_at: timestamptz
  }
  type measurement_aggregate { aggregate: AggregateFields }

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

  type Query {
    user(where: user_bool_exp, limit: Int, offset: Int, order_by: [user_order_by!]): [user!]!
    user_aggregate(where: user_bool_exp): user_aggregate!
    nutritionist(where: nutritionist_bool_exp, limit: Int, offset: Int, order_by: [nutritionist_order_by!]): [nutritionist!]!
    nutritionist_aggregate(where: nutritionist_bool_exp): nutritionist_aggregate!
    measurement(where: measurement_bool_exp, limit: Int, offset: Int, order_by: [measurement_order_by!]): [measurement!]!
    measurement_aggregate(where: measurement_bool_exp): measurement_aggregate!
    referenced_somatotype(where: referenced_somatotype_bool_exp, limit: Int, offset: Int, order_by: [referenced_somatotype_order_by!]): [referenced_somatotype!]!
    referenced_somatotype_aggregate(where: referenced_somatotype_bool_exp): referenced_somatotype_aggregate!
  }

  type Mutation {
    insert_user(objects: [user_insert_input!]!): user_mutation_response
    update_user_by_pk(pk_columns: user_pk_columns_input!, _set: user_set_input): user
    delete_user(where: user_bool_exp!): user_mutation_response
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

describe('User E2E (Atelier Antropometría)', () => {
  let users;

  const nutritionists = [
    {
      id: 1,
      firstname: 'John',
      lastname: 'Doe',
      email: 'nutritionist@example.com',
      phone: '311232234',
      address: 'Calle 28C #38-23',
      password: 'hashed_password',
      created_at: '2025-01-15T00:00:00Z',
      updated_at: '2025-01-15T00:00:00Z',
      __typename: 'nutritionist',
    },
  ];

  beforeEach(() => {

    users = [
      {
        id: 1,
        firstname: 'Cypress',
        lastname: 'User',
        email: 'ejemplo@ejemplo.com',
        phone: '311232234',
        address: 'Calle 28C #38-23',
        birthday: '2002-03-02',
        gender: false,
        image: null,
        nutritionist_id: 1,
        password: 'hashed_password',
        created_at: '2025-01-19T00:00:00Z',
        updated_at: '2025-01-19T00:00:00Z',
        __typename: 'user',
      },
    ];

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
        if (query.includes('returning:')) {
          const targetId = Number(req.body?.variables?.where?.id?._eq ?? 1);
          const found = users.filter((u) => u.id === targetId);
          req.reply({ data: { returning: found.length ? found : users.slice(0, 1) } });
          return;
        }
        const needle = extractSearchNeedle(req.body?.variables?.where);
        const filtered = needle
          ? users.filter((u) =>
              `${u.firstname} ${u.lastname} ${u.email}`.toLowerCase().includes(needle)
            )
          : users;
        req.reply({
          data: {
            items: filtered,
            total: {
              aggregate: { count: filtered.length, __typename: 'user_aggregate_fields' },
              __typename: 'user_aggregate',
            },
          },
        });
        return;
      }

      if (op === 'insert_user') {
        const input = req.body?.variables?.objects?.[0] || {};
        const created = {
          id: 1000,
          firstname: input.firstname || 'Camila',
          lastname: input.lastname || 'Restrepo',
          email: input.email || 'camila.restrepo@ejemplo.com',
          phone: input.phone || '3112322340',
          address: input.address || 'Calle 10 #20-30',
          birthday: input.birthday || '1998-05-14',
          gender: typeof input.gender === 'boolean' ? input.gender : false,
          image: null,
          nutritionist_id: input.nutritionist_id || 1,
          password: null,
          created_at: '2025-04-19T00:00:00Z',
          updated_at: '2025-04-19T00:00:00Z',
          __typename: 'user',
        };
        users = [...users, created];
        req.reply({
          data: {
            data: {
              returning: [created],
              __typename: 'user_mutation_response',
            },
          },
        });
        return;
      }

      if (op === 'delete_user') {
        const targetId = Number(req.body?.variables?.where?.id?._eq);
        const deleted = users.filter((u) => !targetId || u.id === targetId);
        users = targetId ? users.filter((u) => u.id !== targetId) : [];
        req.reply({
          data: {
            data: {
              returning: deleted,
              __typename: 'user_mutation_response',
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

      if (op === 'measurement') {
        req.reply({
          data: {
            items: [],
            total: {
              aggregate: { count: 0, __typename: 'measurement_aggregate_fields' },
              __typename: 'measurement_aggregate',
            },
          },
        });
      }
    }).as('graphql');
  });

  const visitUsers = () => {
    cy.visit('/#/user', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'John Doe',
          email: 'nutritionist@example.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });
  };

  it('creates, searches, and deletes a patient on desktop', () => {
    cy.viewport(1280, 800);
    visitUsers();

    cy.contains('tbody tr', 'Cypress').should('be.visible');
    cy.get('a[href="#/user/create"]').first().click();

    cy.get('input[name="firstname"]').type('Camila');
    cy.get('input[name="lastname"]').type('Restrepo');
    cy.get('.ra-input-gender [role="combobox"]').click();
    cy.get('[role="listbox"] [role="option"]').eq(1).click();

    cy.get('input[name="email"]').type('camila.restrepo@ejemplo.com');
    cy.get('input[name="birthday"]').type('1998-05-14');
    cy.get('textarea[name="address"], input[name="address"]').first().type('Calle 10 #20-30');
    cy.get('input[name="phone"]').type('3112322340');

    cy.get('form button[type="submit"]:visible').first().click();

    cy.hash().should('not.include', '/create');
    cy.get('a[href="#/user"]').first().click();
    cy.get('input[name="firstname@_ilike"], input[name="firstname@_like"]')
      .first()
      .clear()
      .type('Camila');

    cy.contains('tbody tr', 'Camila').should('be.visible');
    cy.contains('tbody tr', 'Camila')
      .find('.ra-delete-button')
      .first()
      .click();
    cy.get('.ra-confirm').click();

    cy.contains('tbody tr', 'Camila').should('not.exist');
  });

  it('views and deletes a patient on mobile viewport without horizontal overflow', () => {
    cy.viewport(320, 568);
    visitUsers();

    cy.get('input[name="firstname@_ilike"], input[name="firstname@_like"]')
      .first()
      .should('be.visible');

    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
      const logoutRect = win.document
        .querySelector('button[aria-label="Cerrar Sesión"], button[aria-label="Log out"]')
        .getBoundingClientRect();
      expect(logoutRect.right).to.be.at.most(win.innerWidth);
      expect(logoutRect.width).to.be.at.least(36);
      expect(logoutRect.height).to.be.at.least(36);
    });

    cy.viewport(375, 667);
    cy.get('input[name="firstname@_ilike"], input[name="firstname@_like"]')
      .first()
      .clear()
      .type('Cypress');

    cy.contains('Cypress User').should('be.visible').click();
    cy.hash().should('include', '/user/1/show');

    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
    });

    cy.get('a[href="#/user/1"]').first().click();
    cy.get('.ra-delete-button').first().click();
    cy.get('.ra-confirm').click();

    cy.contains('Cypress User').should('not.exist');
  });
});
