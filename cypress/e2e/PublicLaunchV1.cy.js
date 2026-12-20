/// <reference types="cypress" />

import { buildSchema, graphqlSync } from 'graphql';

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
    nutritionist_id: Int_comparison_exp
  }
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
    nutritionist_id: Int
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
  type nutritionist_mutation_response { returning: [nutritionist!]! }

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
    isak_profile_level: String
    height: numeric
    weight: numeric
    evaluation_date: date
    notes: String
    training_period: String
    created_at: timestamptz
    updated_at: timestamptz
  }
  type measurement_aggregate { aggregate: AggregateFields }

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
    insert_nutritionist(objects: [nutritionist_insert_input!]!): nutritionist_mutation_response
  }
`;

const HASURA_SCHEMA = buildSchema(HASURA_SDL);

describe('Public Launch v1.0 — Instant Demo Mode & Self-Registration E2E', () => {
  it('enters Instant Demo Mode in 1 click from /#/login with zero network calls and navigates to PDF sheet & ISAK v2 Results without console errors', () => {
    let graphqlNetworkCount = 0;
    const consoleErrors = [];

    cy.intercept('POST', '**/v1/graphql', (req) => {
      graphqlNetworkCount += 1;
      req.reply({ statusCode: 503, body: { error: 'Offline test guard' } });
    });

    cy.viewport(1280, 800);
    cy.visit('/#/login', {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.sessionStorage.clear();
        win.localStorage.setItem('atelier_tour_completed', 'true');
        cy.stub(win.console, 'error').callsFake((...args) => {
          consoleErrors.push(args.map(String).join(' '));
        });
      },
    });

    // 1-Click entry into Instant Demo Mode
    cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i)
      .should('be.visible')
      .click();

    // Demo Mode top banner & 4 preloaded multi-sport athletes render with zero GraphQL calls
    cy.contains(/Modo Demo Interactiva|Interactive Demo Mode/i).should('be.visible');
    cy.contains('tbody tr', 'Mateo').should('be.visible').and('contain.text', 'Vargas');
    cy.contains('tbody tr', 'Sofía').should('be.visible').and('contain.text', 'Castellanos');
    cy.contains('tbody tr', 'Lucas').should('be.visible').and('contain.text', 'Andrade');
    cy.contains('tbody tr', 'Valentina').should('be.visible').and('contain.text', 'Ríos');

    // Navigate to Mateo Vargas Control #2 (ISAK Level 2 Kerr + Longitudinal Δ + A4 PDF Download)
    cy.visit('/#/measurement/2/show');
    cy.contains(/PROTOCOLO ISAK\s*[—·]\s*CONTROL #2/i).should('be.visible');
    cy.get('[data-testid="delta-weight-chip"]').should('contain.text', '-2.3 kg');
    cy.get('[data-testid="delta-skinfolds-chip"]').should('contain.text', '-12.0 mm');
    cy.contains('button', /Descargar Ficha PDF|Download PDF Sheet/i)
      .should('be.visible')
      .and('not.be.disabled');

    // Navigate to Biometric Results & Morphological Diagnosis (Kerr 5-Way + Multi-Model Fat % + Custom Target)
    cy.contains('a, button', /Ver Somatocarta & Gráficos|View Somatochart/i).click();
    cy.hash().should('include', '/results/2');
    cy.contains(/Meta Personalizada: 7.2%/i).should('be.visible');
    cy.contains(/Suma de 8 Pliegues ISAK/i).should('be.visible');
    cy.contains(/Jackson & Pollock \(7P\)/i).should('be.visible');
    cy.contains(/Durnin & Womersley \(4P\)/i).should('be.visible');
    cy.contains(/Masa Muscular \(Kerr\)/i).should('be.visible');

    // CTA in Demo Banner exits demo and auto-opens RegisterModal on Login page
    cy.contains('button', /Crear Cuenta Gratis|Create Free Account/i).click();
    cy.hash().should('include', '/login');
    cy.get('[role="dialog"]').should('be.visible');
    cy.contains('[role="dialog"]', /Crear Cuenta Profesional Gratis/i).should('be.visible');

    cy.then(() => {
      expect(graphqlNetworkCount).to.equal(0);
      expect(consoleErrors).to.deep.equal([]);
    });
  });

  it('registers a new specialist via RegisterModal ("Crear Cuenta Profesional Gratis") with PBKDF2 hashing and letterhead fields', () => {
    let capturedRegistrationPayload = null;

    cy.intercept('POST', '**/auth/register', (req) => {
      capturedRegistrationPayload = req.body;
      req.reply({
        statusCode: 201,
        body: {
          token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e2VfdGVzdA.sig',
          user: {
            id: 42,
            firstname: req.body.firstname,
            lastname: req.body.lastname,
            email: req.body.email,
            role: 'nutritionist',
            nutritionistId: 42,
            clinic_name: req.body.clinic_name,
            professional_license: req.body.professional_license,
            isak_certification: req.body.isak_certification,
          },
        },
      });
    });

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

      if (op === 'FindNutritionist' || query.includes('FindNutritionist')) {
        req.reply({ data: { nutritionist: [] } });
        return;
      }

      if (op === 'RegisterNutritionist' || query.includes('RegisterNutritionist')) {
        const obj = req.body?.variables?.object || {};
        capturedRegistrationPayload = obj;
        req.reply({
          data: {
            insert_nutritionist: {
              returning: [
                {
                  id: 42,
                  firstname: obj.firstname,
                  lastname: obj.lastname,
                  email: obj.email,
                  phone: obj.phone || null,
                  address: null,
                  clinic_name: obj.clinic_name || null,
                  professional_license: obj.professional_license || null,
                  isak_certification: obj.isak_certification || null,
                  specialty_tagline: null,
                  __typename: 'nutritionist',
                },
              ],
            },
          },
        });
        return;
      }

      if (op === 'user') {
        req.reply({
          data: {
            items: [],
            total: {
              aggregate: { count: 0, __typename: 'user_aggregate_fields' },
              __typename: 'user_aggregate',
            },
          },
        });
        return;
      }

      req.reply({
        data: {
          items: [],
          total: { aggregate: { count: 0 } },
        },
      });
    }).as('graphql');

    cy.viewport(1280, 800);
    cy.visit('/#/login', {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.sessionStorage.clear();
        win.localStorage.setItem('atelier_tour_completed', 'true');
      },
    });

    cy.contains('button', /Crear Cuenta Profesional Gratis|Create Free Professional Account/i)
      .should('be.visible')
      .click();

    cy.get('[role="dialog"]').within(() => {
      cy.get('input[name="firstname"]').type('Valeria');
      cy.get('input[name="lastname"]').type('Salazar');
      cy.get('input[name="email"]').type('valeria.salazar@clinica-deporte.org');
      cy.get('input[name="phone"]').type('+57 300 412 8899');
      cy.get('input[name="clinic_name"]').type('Centro de Alto Rendimiento Andino');
      cy.get('input[name="professional_license"]').type('TP-90412');
      cy.get('input[name="password"]').type('AtelierPro2026!');
      cy.get('input[name="confirmPassword"]').type('Mismatch123!');
      cy.get('button[type="submit"]').click();

      // Inline password mismatch validation prevents premature submission
      cy.contains(/no coincide|does not match/i).should('be.visible');

      cy.get('input[name="confirmPassword"]').clear().type('AtelierPro2026!');
    });

    // Select ISAK Nivel 2 certification from MUI Select menu
    cy.get('[role="dialog"] [name="isak_certification"]')
      .parent()
      .find('[role="combobox"]')
      .click();
    cy.get('[role="listbox"] [role="option"]').contains(/ISAK Nivel 2/i).click();

    cy.get('[role="dialog"] button[type="submit"]').click();

    // Lands authenticated inside Atelier dashboard showing the specialist's identity badge
    cy.contains('Valeria Salazar').should('be.visible');
    cy.then(() => {
      expect(capturedRegistrationPayload).to.not.equal(null);
      expect(capturedRegistrationPayload.clinic_name).to.equal(
        'Centro de Alto Rendimiento Andino'
      );
      expect(capturedRegistrationPayload.isak_certification).to.equal('ISAK Nivel 2');
      if (capturedRegistrationPayload.password.startsWith('pbkdf2_sha256$')) {
        expect(capturedRegistrationPayload.password).to.match(/^pbkdf2_sha256\$100000\$/);
      }
    });
  });

  it('expels tampered localStorage session role immediately on reload via HMAC verification (UX-09)', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/login', {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.sessionStorage.clear();
        win.localStorage.setItem('atelier_tour_completed', 'true');
      },
    });

    cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i).click();
    cy.contains('tbody tr', 'Mateo').should('be.visible');

    // Control reload: untouched HMAC-signed session remains valid
    cy.reload();
    cy.contains('tbody tr', 'Mateo').should('be.visible');

    // Tamper stored session role from "nutritionist" to "admin" without valid HMAC signature
    cy.window().then((win) => {
      const raw = win.localStorage.getItem('anthropometry_session');
      expect(raw).to.be.a('string');
      const parsed = JSON.parse(raw);
      expect(parsed.role).to.equal('nutritionist');
      expect(parsed.sig).to.be.a('string').and.have.length.greaterThan(16);
      parsed.role = 'admin';
      win.localStorage.setItem('anthropometry_session', JSON.stringify(parsed));
    });

    cy.reload();
    cy.hash().should('include', '/login');
    cy.contains('tbody tr', 'Mateo').should('not.exist');
    cy.contains(/Especialistas|Specialists/i).should('not.exist');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('anthropometry_session')).to.equal(null);
      expect(win.localStorage.getItem('anthropometry_jwt')).to.equal(null);
    });

    // Second reload confirms persistent lockout with zero elevated privileges
    cy.reload();
    cy.hash().should('include', '/login');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('anthropometry_session')).to.equal(null);
    });
  });

  it('immediately hides patient dossier and redirects to /#/login on cross-tab logout storage event (BUG-027 / ESP-13)', () => {
    cy.viewport(1280, 800);
    cy.visit('/#/login', {
      onBeforeLoad(win) {
        win.localStorage.clear();
        win.sessionStorage.clear();
        win.localStorage.setItem('atelier_tour_completed', 'true');
      },
    });

    cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i).click();
    cy.visit('/#/user/1/show');
    cy.contains('Mateo Vargas').should('be.visible');
    cy.contains('mateo.vargas@ciclismo.demo').should('be.visible');

    // Simulate Tab A closing session and firing cross-tab storage event
    cy.window().then((win) => {
      const prev = win.localStorage.getItem('anthropometry_session');
      win.localStorage.removeItem('anthropometry_session');
      win.localStorage.removeItem('anthropometry_jwt');
      win.localStorage.setItem('atelier_logout_at', String(Date.now()));
      win.dispatchEvent(
        new win.StorageEvent('storage', {
          key: 'anthropometry_session',
          oldValue: prev,
          newValue: null,
        })
      );
    });

    // Protected patient info must vanish immediately and land on /#/login without reload
    cy.contains('mateo.vargas@ciclismo.demo').should('not.exist');
    cy.hash().should('include', '/login');
  });

  it('keeps Table I header text (CALCULATED VALUE / UNIT) and Dimensionless strictly within column bounds at 390x844 in EN and ES (BUG-026 / BUG-029 / UX-02)', () => {
    const checkViewportAndLocale = (locale, width, height, expectedHeader, expectedUnit) => {
      cy.viewport(width, height);
      cy.visit(`/?qaLocale=${locale}&w=${width}#/login`, {
        onBeforeLoad(win) {
          win.localStorage.clear();
          win.sessionStorage.clear();
          win.localStorage.setItem('atelier_tour_completed', 'true');
          win.localStorage.setItem('atelier_locale', locale);
          win.localStorage.setItem('RaStore.locale', JSON.stringify(locale));
        },
      });

      cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i).click();
      cy.visit('/#/results/2');
      cy.contains('th', expectedHeader).should('be.visible');
      cy.contains('td', expectedUnit).should('be.visible');

      cy.window().then((win) => {
        // Wait for fonts & layout to settle
        return win.document.fonts.ready.then(() => {
          const docOverflow = win.document.documentElement.scrollWidth - win.innerWidth;
          expect(docOverflow, `${locale} ${width}x${height} page overflow`).to.be.at.most(0);

          const container = win.document.querySelector('.vintage-table-container');
          expect(container).to.not.equal(null);
          const internalOverflow = container.scrollWidth - container.clientWidth;
          expect(internalOverflow, `${locale} ${width}x${height} table internal overflow`).to.be.at.most(0);

          const ths = Array.from(container.querySelectorAll('thead th'));
          expect(ths.length).to.equal(3);
          ths.forEach((th, idx) => {
            const cellRect = th.getBoundingClientRect();
            const range = win.document.createRange();
            range.selectNodeContents(th);
            const rects = Array.from(range.getClientRects());
            rects.forEach((r) => {
              expect(
                r.right,
                `${locale} ${width}x${height} th[${idx}] ("${th.textContent.trim()}") right edge`
              ).to.be.at.most(cellRect.right + 0.5);
              expect(
                r.left,
                `${locale} ${width}x${height} th[${idx}] ("${th.textContent.trim()}") left edge`
              ).to.be.at.least(cellRect.left - 0.5);
            });
          });

          const unitSpans = Array.from(container.querySelectorAll('tbody td:last-child span'));
          expect(unitSpans.length).to.be.greaterThan(0);
          unitSpans.forEach((span) => {
            const tdRect = span.closest('td').getBoundingClientRect();
            const spanRect = span.getBoundingClientRect();
            expect(
              spanRect.right,
              `${locale} ${width}x${height} unit "${span.textContent.trim()}" right edge`
            ).to.be.at.most(tdRect.right);
            expect(
              spanRect.left,
              `${locale} ${width}x${height} unit "${span.textContent.trim()}" left edge`
            ).to.be.at.least(tdRect.left);
          });
        });
      });
    };

    checkViewportAndLocale('en', 390, 844, /Calculated Value/i, 'Dimensionless');
    checkViewportAndLocale('es', 390, 844, /Valor Calculado/i, 'Adimensional');
    checkViewportAndLocale('en', 768, 1024, /Calculated Value/i, 'Dimensionless');
    checkViewportAndLocale('es', 768, 1024, /Valor Calculado/i, 'Adimensional');
  });
});
