/// <reference types="cypress" />

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];

const DEMO_VIEWS = [
  {
    id: '03-users-list',
    title: 'Directorio de Pacientes (Instant Demo)',
    route: '/#/user',
    readyText: /Mateo|Sofía|Lucas/i,
  },
  {
    id: '04-measurements-list',
    title: 'Índice de Evaluaciones ISAK',
    route: '/#/measurement',
    readyText: /Control|Mediciones|Evaluaciones|ISAK/i,
  },
  {
    id: '05-measurement-show',
    title: 'Ficha Antropométrica & PDF (Control #2)',
    route: '/#/measurement/2/show',
    readyText: /PROTOCOLO ISAK|CONTROL #2/i,
  },
  {
    id: '06-results-somatocarta',
    title: 'Resultados Biométricos & Somatocarta SVG',
    route: '/#/results/2',
    readyText: /Suma de 8 Pliegues|Somatocarta|Kerr/i,
  },
  {
    id: '07-referenced-somatotype',
    title: 'Catálogo de Somatotipos de Referencia',
    route: '/#/referenced_somatotype',
    readyText: /Ciclismo de Ruta|Natación Velocidad|Fútbol Profesional/i,
  },
];

function collectDomAudit(win, viewportName) {
  const doc = win.document;
  const docEl = doc.documentElement;
  const horizontalOverflowPx = Math.max(0, Math.round(docEl.scrollWidth - win.innerWidth));

  // Detect nested vertical/horizontal scroll traps inside Datagrid containers on desktop
  const nestedDatagridScrolls = [];
  if (viewportName === 'desktop') {
    const grids = Array.from(doc.querySelectorAll('.RaDatagrid-root, .MuiTableContainer-root'));
    for (const el of grids) {
      const style = win.getComputedStyle(el);
      const overflowsY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight + 4;
      if (overflowsY) {
        nestedDatagridScrolls.push({
          className: String(el.className || '').slice(0, 80),
          clientHeight: el.clientHeight,
          scrollHeight: el.scrollHeight,
        });
      }
    }
  }

  // Audit mobile interactive control touch targets (flag clearly undersized buttons/inputs)
  const smallMobileTouchTargets = [];
  if (viewportName === 'mobile') {
    const interactive = Array.from(
      doc.querySelectorAll('button, a[href], [role="button"], input[type="submit"]')
    );
    for (const el of interactive) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.bottom < 0 || rect.top > win.innerHeight) continue;
      const style = win.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') {
        continue;
      }
      if (rect.height < 36 || rect.width < 36) {
        const label = (
          el.getAttribute('aria-label') ||
          el.textContent ||
          el.getAttribute('title') ||
          el.tagName
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 48);
        smallMobileTouchTargets.push({
          tag: el.tagName.toLowerCase(),
          label,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
      if (smallMobileTouchTargets.length >= 12) break;
    }
  }

  // Detect visible SVG graphics that collapsed to zero area (skipping SVGs inside hidden ancestors)
  const isAncestorHidden = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const st = win.getComputedStyle(cur);
      if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };

  const brokenSvgs = [];
  const svgs = Array.from(doc.querySelectorAll('#root svg'));
  for (const svg of svgs) {
    if (isAncestorHidden(svg)) continue;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      brokenSvgs.push({
        ariaLabel: svg.getAttribute('aria-label') || svg.getAttribute('data-testid') || 'svg',
        width: rect.width,
        height: rect.height,
      });
    }
  }

  return {
    horizontalOverflowPx,
    nestedDatagridScrolls,
    smallMobileTouchTargets,
    brokenSvgs,
    viewportWidth: win.innerWidth,
    viewportHeight: win.innerHeight,
    documentScrollWidth: docEl.scrollWidth,
    documentScrollHeight: docEl.scrollHeight,
  };
}

describe('Atelier Antropometría — Multi-Viewport Visual QA Suite', () => {
  const auditResults = [];

  after(() => {
    cy.task('writeVisualAudit', {
      generatedAt: new Date().toISOString(),
      viewports: VIEWPORTS,
      results: auditResults,
    });
  });

  VIEWPORTS.forEach((vp) => {
    it(`audits all 7 clinical & onboarding views on ${vp.name} (${vp.width}x${vp.height})`, () => {
      const consoleErrorsByView = {};
      let activeViewId = '01-login';

      const captureAndAudit = (viewId, title) => {
        activeViewId = viewId;
        cy.window().then(async (win) => {
          if (win.document?.fonts?.ready) {
            await win.document.fonts.ready;
          }
        });
        cy.wait(450);

        cy.window().then((win) => {
          const metrics = collectDomAudit(win, vp.name);
          const errors = consoleErrorsByView[viewId] || [];
          auditResults.push({
            viewport: vp.name,
            width: vp.width,
            height: vp.height,
            viewId,
            title,
            screenshotRelPath: `screenshots/VisualQA.cy.js/${vp.name}/${viewId}.png`,
            consoleErrors: errors,
            ...metrics,
          });
        });

        cy.screenshot(`${vp.name}/${viewId}`, { capture: 'viewport', overwrite: true });
      };

      // Guard against accidental live GraphQL network calls during offline Instant Demo QA
      cy.intercept('POST', '**/v1/graphql', {
        statusCode: 503,
        body: { error: 'Offline Visual QA Guard' },
      });

      cy.viewport(vp.width, vp.height);
      cy.visit('/#/login', {
        onBeforeLoad(win) {
          win.localStorage.clear();
          win.sessionStorage.clear();
          win.localStorage.setItem('atelier_tour_completed', 'true');
          cy.stub(win.console, 'error').callsFake((...args) => {
            if (!consoleErrorsByView[activeViewId]) consoleErrorsByView[activeViewId] = [];
            consoleErrorsByView[activeViewId].push(args.map(String).join(' '));
          });
        },
      });

      // 01: Login Page
      cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i).should('be.visible');
      captureAndAudit('01-login', 'Pantalla de Acceso & Demo Instantánea');

      // 02: Register Modal
      activeViewId = '02-register-modal';
      cy.contains('button', /Crear Cuenta Profesional Gratis|Create Free/i)
        .scrollIntoView()
        .click();
      cy.get('[role="dialog"]').should('be.visible');
      captureAndAudit('02-register-modal', 'Modal de Auto-Registro Profesional');
      cy.get('body').type('{esc}');
      cy.get('[role="dialog"]').should('not.exist');

      // Enter 1-Click Instant Demo Mode
      activeViewId = '03-users-list';
      cy.contains('button', /Probar Demo Instantánea|Try Instant Demo/i)
        .scrollIntoView()
        .click();
      cy.contains(/Modo Demo Interactiva|Interactive Demo Mode/i).should('be.visible');

      // 03..07: Demo Clinical Views
      DEMO_VIEWS.forEach((view) => {
        cy.then(() => {
          activeViewId = view.id;
        });
        cy.visit(view.route);
        cy.contains(view.readyText, { timeout: 12000 }).should('be.visible');
        captureAndAudit(view.id, view.title);
      });
    });
  });
});
