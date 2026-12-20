/// <reference types="cypress" />

import { buildSchema, graphqlSync } from 'graphql';
import { signSession } from '../../src/Providers/authProvider';

const HASURA_SDL = `
  scalar timestamptz
  scalar date
  scalar numeric

  input String_comparison_exp { _eq: String _ilike: String _like: String }
  input Int_comparison_exp { _eq: Int _in: [Int!] }
  type AggregateFields { count: Int! }

  input nutritionist_bool_exp {
    _and: [nutritionist_bool_exp!]
    _or: [nutritionist_bool_exp!]
    id: Int_comparison_exp
    firstname: String_comparison_exp
    lastname: String_comparison_exp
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
  input nutritionist_order_by { id: String firstname: String created_at: String }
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

  type Query {
    nutritionist(where: nutritionist_bool_exp, limit: Int, offset: Int, order_by: [nutritionist_order_by!]): [nutritionist!]!
    nutritionist_aggregate(where: nutritionist_bool_exp): nutritionist_aggregate!
  }

  type Mutation {
    insert_nutritionist(objects: [nutritionist_insert_input!]!): nutritionist_mutation_response
    update_nutritionist_by_pk(pk_columns: nutritionist_pk_columns_input!, _set: nutritionist_set_input): nutritionist
    delete_nutritionist(where: nutritionist_bool_exp!): nutritionist_mutation_response
  }
`;

const HASURA_SCHEMA = buildSchema(HASURA_SDL);

const extractSearchNeedle = (where) => {
  if (!where) return '';
  const serialized = JSON.stringify(where);
  const match = serialized.match(/"_(?:i?like)"\s*:\s*"%?([^"%]+)%?"/i);
  return match ? match[1].toLowerCase() : '';
};

const seedAdminSession = (win) => {
  const signed = signSession({
    id: 'super-admin',
    fullName: 'Super Administrador',
    email: 'admin@anthropometry.com',
    role: 'admin',
  });
  const secret = window.sessionStorage.getItem('anthropometry_session_secret');
  if (secret) {
    win.sessionStorage.setItem('anthropometry_session_secret', secret);
  }
  win.localStorage.setItem('anthropometry_session', JSON.stringify(signed));
  win.localStorage.setItem('atelier_tour_completed', 'true');
  win.localStorage.removeItem('atelier_feature_preferences');
};

describe('Nutritionist E2E (Atelier Antropometría)', () => {
  let nutritionists;

  beforeEach(() => {

    nutritionists = [
      {
        id: 1,
        firstname: 'Carolina',
        lastname: 'Gomez',
        email: 'carolina.gomez@atelier.com',
        phone: '3105551234',
        address: 'Carrera 15 #88-20',
        password: null,
        created_at: '2025-01-19T00:00:00Z',
        updated_at: '2025-01-19T00:00:00Z',
        __typename: 'nutritionist',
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

      if (op === 'nutritionist') {
        if (query.includes('returning:')) {
          req.reply({ data: { returning: nutritionists.slice(0, 1) } });
          return;
        }
        const needle = extractSearchNeedle(req.body?.variables?.where);
        const filtered = needle
          ? nutritionists.filter((n) =>
              `${n.firstname} ${n.lastname} ${n.email}`.toLowerCase().includes(needle)
            )
          : nutritionists;
        req.reply({
          data: {
            items: filtered,
            total: {
              aggregate: { count: filtered.length, __typename: 'nutritionist_aggregate_fields' },
              __typename: 'nutritionist_aggregate',
            },
          },
        });
        return;
      }

      if (op === 'insert_nutritionist') {
        const input = req.body?.variables?.objects?.[0] || {};
        const created = {
          id: 1000,
          firstname: input.firstname || 'Andres',
          lastname: input.lastname || 'Perez',
          email: input.email || 'andres.perez@atelier.com',
          phone: input.phone || '3122332344',
          address: input.address || 'Calle 26 #14-20',
          password: input.password || null,
          created_at: '2025-04-19T00:00:00Z',
          updated_at: '2025-04-19T00:00:00Z',
          __typename: 'nutritionist',
        };
        nutritionists = [...nutritionists, created];
        req.reply({
          data: {
            data: {
              returning: [created],
              __typename: 'nutritionist_mutation_response',
            },
          },
        });
        return;
      }

      if (op === 'delete_nutritionist') {
        const targetId = Number(req.body?.variables?.where?.id?._eq);
        const deleted = nutritionists.filter((n) => !targetId || n.id === targetId);
        nutritionists = targetId ? nutritionists.filter((n) => n.id !== targetId) : [];
        req.reply({
          data: {
            data: {
              returning: deleted,
              __typename: 'nutritionist_mutation_response',
            },
          },
        });
      }
    }).as('graphql');
  });

  it('creates, searches, and deletes a nutritionist specialist on desktop', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/nutritionist', {
      onBeforeLoad(win) {
        seedAdminSession(win);
      },
    });

    cy.contains('tbody tr', 'Carolina').should('be.visible');
    cy.get('a[href="#/nutritionist/create"]').first().click();

    cy.get('input[name="firstname"]').type('Andres');
    cy.get('input[name="lastname"]').type('Perez');
    cy.get('input[name="email"]').type('andres.perez@atelier.com');
    cy.get('input[name="phone"]').type('3122332344');
    cy.get('textarea[name="address"], input[name="address"]').first().type('Calle 26 #14-20');
    cy.get('input[name="password"]').type('AtelierSpec2026!');

    cy.get('form button[type="submit"]:visible').first().click();

    cy.hash().should('not.include', '/create');
    cy.get('a[href="#/nutritionist"]').first().click();
    cy.get('input[name="firstname@_ilike"], input[name="firstname@_like"]')
      .first()
      .clear()
      .type('Andres');

    cy.contains('tbody tr', 'Andres').should('be.visible');
    cy.contains('tbody tr', 'Andres')
      .find('.ra-delete-button')
      .first()
      .click();
    cy.get('.ra-confirm').click();

    cy.contains('tbody tr', 'Andres').should('not.exist');
  });
});
