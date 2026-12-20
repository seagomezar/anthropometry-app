/// <reference types="cypress" />

import { buildSchema, graphqlSync } from 'graphql';
import { signSession } from '../../src/Providers/authProvider';

const HASURA_SDL = `
  scalar timestamptz
  scalar numeric

  input String_comparison_exp { _eq: String _ilike: String _like: String }
  input Int_comparison_exp { _eq: Int _in: [Int!] }
  input Boolean_comparison_exp { _eq: Boolean }
  type AggregateFields { count: Int! }

  input referenced_somatotype_bool_exp {
    _and: [referenced_somatotype_bool_exp!]
    _or: [referenced_somatotype_bool_exp!]
    id: Int_comparison_exp
    sport: String_comparison_exp
    gender: Boolean_comparison_exp
  }
  input referenced_somatotype_insert_input {
    sport: String
    gender: Boolean
    endomorph: numeric
    mesomorph: numeric
    ectomorph: numeric
    x: numeric
    y: numeric
  }
  input referenced_somatotype_set_input {
    sport: String
    gender: Boolean
    endomorph: numeric
    mesomorph: numeric
    ectomorph: numeric
    x: numeric
    y: numeric
  }
  input referenced_somatotype_pk_columns_input { id: Int! }
  input referenced_somatotype_order_by { id: String sport: String created_at: String }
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
  type referenced_somatotype_mutation_response { returning: [referenced_somatotype!]! }

  type Query {
    referenced_somatotype(where: referenced_somatotype_bool_exp, limit: Int, offset: Int, order_by: [referenced_somatotype_order_by!]): [referenced_somatotype!]!
    referenced_somatotype_aggregate(where: referenced_somatotype_bool_exp): referenced_somatotype_aggregate!
  }

  type Mutation {
    insert_referenced_somatotype(objects: [referenced_somatotype_insert_input!]!): referenced_somatotype_mutation_response
    update_referenced_somatotype_by_pk(pk_columns: referenced_somatotype_pk_columns_input!, _set: referenced_somatotype_set_input): referenced_somatotype
    delete_referenced_somatotype(where: referenced_somatotype_bool_exp!): referenced_somatotype_mutation_response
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

describe('ReferencedSomatotype E2E (Atelier Antropometría)', () => {
  let references;

  beforeEach(() => {

    references = [
      {
        id: 1,
        sport: 'Baloncesto',
        gender: false,
        endomorph: 2.6,
        mesomorph: 4.3,
        ectomorph: 3.1,
        x: 0.5,
        y: 2.9,
        created_at: '2025-01-19T00:00:00Z',
        updated_at: '2025-01-19T00:00:00Z',
        __typename: 'referenced_somatotype',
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

      if (op === 'referenced_somatotype') {
        if (query.includes('returning:')) {
          req.reply({ data: { returning: references.slice(0, 1) } });
          return;
        }
        const needle = extractSearchNeedle(req.body?.variables?.where);
        const filtered = needle
          ? references.filter((r) => (r.sport || '').toLowerCase().includes(needle))
          : references;
        req.reply({
          data: {
            items: filtered,
            total: {
              aggregate: {
                count: filtered.length,
                __typename: 'referenced_somatotype_aggregate_fields',
              },
              __typename: 'referenced_somatotype_aggregate',
            },
          },
        });
        return;
      }

      if (op === 'insert_referenced_somatotype') {
        const input = req.body?.variables?.objects?.[0] || {};
        const endomorph = Number(input.endomorph ?? 1.8);
        const mesomorph = Number(input.mesomorph ?? 4.6);
        const ectomorph = Number(input.ectomorph ?? 3.4);
        const created = {
          id: 2,
          sport: input.sport || 'Ciclismo de Ruta',
          gender: typeof input.gender === 'boolean' ? input.gender : true,
          endomorph,
          mesomorph,
          ectomorph,
          x: input.x ?? Number((ectomorph - endomorph).toFixed(2)),
          y: input.y ?? Number((2 * mesomorph - (endomorph + ectomorph)).toFixed(2)),
          created_at: '2025-04-19T00:00:00Z',
          updated_at: '2025-04-19T00:00:00Z',
          __typename: 'referenced_somatotype',
        };
        references = [...references, created];
        req.reply({
          data: {
            data: {
              returning: [created],
              __typename: 'referenced_somatotype_mutation_response',
            },
          },
        });
        return;
      }

      if (op === 'delete_referenced_somatotype') {
        const targetId = Number(req.body?.variables?.where?.id?._eq);
        const deleted = references.filter((r) => !targetId || r.id === targetId);
        references = targetId ? references.filter((r) => r.id !== targetId) : [];
        req.reply({
          data: {
            data: {
              returning: deleted,
              __typename: 'referenced_somatotype_mutation_response',
            },
          },
        });
      }
    }).as('graphql');
  });

  it('creates, searches, and deletes a reference somatotype on desktop', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/referenced_somatotype', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'Wilson Rave',
          email: 'wilson.rave@atelier.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });

    cy.contains('tbody tr', 'Baloncesto').should('be.visible');
    cy.get('a[href="#/referenced_somatotype/create"]').first().click();

    cy.get('input[name="sport"]').type('Ciclismo de Ruta');
    cy.get('.ra-input-gender [role="combobox"]').click();
    cy.get('[role="listbox"] [role="option"]').first().click();

    cy.get('input[name="endomorph"]').clear().type('1.8');
    cy.get('input[name="mesomorph"]').clear().type('4.6');
    cy.get('input[name="ectomorph"]').clear().type('3.4');

    cy.get('form button[type="submit"]:visible').first().click();

    cy.hash().should('not.include', '/create');
    cy.get('a[href="#/referenced_somatotype"]').first().click();
    cy.get('input[name="sport@_ilike"], input[name="sport@_like"]')
      .first()
      .clear()
      .type('Ciclismo');

    cy.contains('tbody tr', 'Ciclismo de Ruta').should('be.visible');
    cy.contains('tbody tr', 'Ciclismo de Ruta')
      .find('.ra-delete-button')
      .first()
      .click();
    cy.get('.ra-confirm').click();

    cy.contains('tbody tr', 'Ciclismo de Ruta').should('not.exist');
  });

  it('renders SomatocartaSVG readout below triangle without overlap across viewports', () => {
    cy.viewport(768, 1024);
    cy.visit('/#/referenced_somatotype/1/show', {
      onBeforeLoad(win) {
        seedVerifiedSession(win, {
          id: 1,
          fullName: 'Wilson Rave',
          email: 'wilson.rave@atelier.com',
          role: 'nutritionist',
          nutritionistId: 1,
        });
      },
    });

    cy.contains('Baloncesto').should('be.visible');
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.at.most(win.innerWidth);
      const svgRect = win.document
        .querySelector('[data-testid="somatocarta-plot-point"]')
        .closest('svg')
        .getBoundingClientRect();
      const cardRect = win.document
        .querySelector('[data-testid="somatocarta-readout-card"]')
        .getBoundingClientRect();
      expect(cardRect.top).to.be.at.least(svgRect.bottom);
    });
  });
});
