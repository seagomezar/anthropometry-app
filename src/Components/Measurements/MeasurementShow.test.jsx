import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { AdminContext, ShowContextProvider } from "react-admin";
import { describe, it, expect, beforeEach, vi } from "vitest";

let lastCapturedPdfElement = null;

vi.mock("@react-pdf/renderer", () => ({
  pdf: (doc) => {
    lastCapturedPdfElement = doc || null;
    return {
      toBlob: () => Promise.resolve(new Blob(["pdf"], { type: "application/pdf" })),
    };
  },
  PDFDownloadLink: ({ children, document }) => {
    lastCapturedPdfElement = document || null;
    return typeof children === "function"
      ? children({ loading: false, blob: null, url: null, error: null })
      : children;
  },
  Document: ({ children }) => <div data-testid="pdf-document">{children}</div>,
  Page: ({ children }) => <div data-testid="pdf-page">{children}</div>,
  Text: ({ children, x, y }) =>
    x !== undefined || y !== undefined ? (
      <text x={x} y={y}>
        {children}
      </text>
    ) : (
      <span>{children}</span>
    ),
  View: ({ children }) => <div>{children}</div>,
  Image: ({ src }) => <img alt="pdf-logo" src={src || ""} />,
  Svg: ({ children, viewBox }) => (
    <svg data-testid="pdf-svg" viewBox={viewBox}>
      {children}
    </svg>
  ),
  G: ({ children }) => <g>{children}</g>,
  Path: ({ d, fill, stroke }) => <path d={d} fill={fill} stroke={stroke} />,
  Line: ({ x1, y1, x2, y2, stroke, strokeDasharray }) => (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={stroke}
      strokeDasharray={strokeDasharray}
    />
  ),
  Circle: ({ cx, cy, r, fill, stroke }) => (
    <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} />
  ),
  Polygon: ({ points, fill, stroke }) => (
    <polygon points={points} fill={fill} stroke={stroke} />
  ),
  StyleSheet: { create: (s) => s },
  Font: { register: () => {} },
}));

import {
  MeasurementShowLayout,
  findPreviousMeasurement,
} from "./MeasurementShow";
import { ExportablePDF, calculateAge } from "./ExportablePDF";
import {
  PdfSomatocartaSvg,
  projectSomatochartPoint,
  hasValidCoord,
} from "./PdfSomatocartaSvg";
import { v1PdfTranslations } from "../../Providers/translations/v1PdfTranslations";
import { generateResults } from "../../Providers/retultsProvider";
import { setFeatureEnabled, resetFeatures } from "../../config/features";
import { i18nProvider } from "../../Providers/i18nProvider";

const mockMeasurement = {
  id: 101,
  user_id: 1,
  nutritionist_id: 1,
  referenced_somatotype_id: 1,
  control: 3,
  evaluation_date: "2026-05-10",
  height: 182,
  weight: 78,
  wingspan: 185,
  training_period: "Fase Competitiva",
  notes: "Estado óptimo",
  triceps: 8.5,
  subscapular: 9.0,
  biceps: 4.2,
  iliac_crest: 12.0,
  supraspinale: 7.5,
  abdominal: 14.0,
  front_thigh: 11.5,
  medial_calf: 6.8,
  arm_relaxed: 32.5,
  arm_flexed: 35.0,
  waist: 79.0,
  hip: 96.0,
  prm_thigh: 55.4,
  calf: 37.5,
  plg_armpit: 7.2,
  humerus: 7.1,
  femur: 9.8,
  x: 99.9,
  y: 88.8,
  created_at: "2026-05-10",
};

const mockPrevMeasurement = {
  ...mockMeasurement,
  id: 99,
  control: 2,
  evaluation_date: "2026-04-01",
  height: 182,
  weight: 80.5,
  triceps: 10.0,
  subscapular: 10.5,
  supraspinale: 8.5,
  abdominal: 16.0,
  front_thigh: 12.5,
  medial_calf: 7.5,
  created_at: "2026-04-01",
};

const createMockDataProvider = (
  userGender = "Masculino",
  measurementHistory = [mockMeasurement]
) => ({
  getOne: (resource) => {
    if (resource === "user") {
      return Promise.resolve({
        data: {
          id: 1,
          firstname: "Lucas",
          lastname: "Mora",
          gender: userGender,
          birthday: "1996-05-10",
        },
      });
    }
    if (resource === "nutritionist") {
      return Promise.resolve({
        data: {
          id: 1,
          firstname: "Dr. Roberto",
          lastname: "Vega",
          clinic_name: "Centro Alto Rendimiento Vega",
          professional_license: "TP-88412",
          isak_certification: "ISAK Nivel 3",
          phone: "+57 300 111 2233",
          email: "r.vega@atelier.com",
        },
      });
    }
    if (resource === "referenced_somatotype") {
      return Promise.resolve({
        data: { id: 1, sport: "Natación", x: -2.1, y: 3.8 },
      });
    }
    if (resource === "measurement") {
      return Promise.resolve({ data: mockMeasurement });
    }
    return Promise.resolve({ data: {} });
  },
  getList: (resource) => {
    if (resource === "measurement") {
      return Promise.resolve({
        data: measurementHistory,
        total: measurementHistory.length,
      });
    }
    return Promise.resolve({ data: [], total: 0 });
  },
});

const renderShow = (
  userGender = "Masculino",
  measurementHistory = [mockMeasurement],
  activeRecord = mockMeasurement
) => {
  return render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AdminContext
        dataProvider={createMockDataProvider(userGender, measurementHistory)}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={createTheme()}>
          <ShowContextProvider
            value={{
              record: activeRecord,
              isLoading: false,
              isFetching: false,
              resource: "measurement",
            }}
          >
            <MeasurementShowLayout />
          </ShowContextProvider>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );
};

describe("MeasurementShowLayout, ExportablePDF v2 & PdfSomatocartaSvg", () => {
  beforeEach(() => {
    resetFeatures();
    lastCapturedPdfElement = null;
  });

  it("renders header banner and categorized ISAK ledger sections", async () => {
    renderShow();

    expect(
      await screen.findByText(/Atleta: Lucas Mora/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ficha de Evaluación Antropométrica")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sección A: Datos Básicos & Evaluación")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sección B: Pliegues Cutáneos (mm)")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sección C: Perímetros Corporales (cm)")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sección D: Diámetros Óseos & Somatotipo (cm)")
    ).toBeInTheDocument();

    expect(screen.getByText("Fase Competitiva")).toBeInTheDocument();
    expect(screen.getByText("Estado óptimo")).toBeInTheDocument();
    expect(screen.queryByTestId("delta-weight-chip")).not.toBeInTheDocument();
  });

  it("automatically identifies previous control, displays Δ Weight & Δ Skinfolds chips, and passes previousRecord/previousResults to ExportablePDF", async () => {
    const olderControl1 = {
      ...mockPrevMeasurement,
      id: 50,
      control: 1,
      evaluation_date: "2026-02-01",
      weight: 83.0,
    };
    const futureControl4 = {
      ...mockMeasurement,
      id: 150,
      control: 4,
      evaluation_date: "2026-07-01",
      weight: 76.5,
    };

    const picked = findPreviousMeasurement(mockMeasurement, [
      olderControl1,
      futureControl4,
      mockMeasurement,
      mockPrevMeasurement,
    ]);
    expect(picked?.id).toBe(99);
    expect(
      findPreviousMeasurement(olderControl1, [
        olderControl1,
        mockPrevMeasurement,
        mockMeasurement,
      ])
    ).toBeNull();

    renderShow("Masculino", [
      olderControl1,
      mockPrevMeasurement,
      mockMeasurement,
      futureControl4,
    ]);

    expect(
      await screen.findByText(/Atleta: Lucas Mora/i)
    ).toBeInTheDocument();

    // Weight dropped from 80.5 kg (Control #2) to 78.0 kg (Control #3) => -2.5 kg
    const weightChip = await screen.findByTestId("delta-weight-chip");
    expect(weightChip).toHaveTextContent("Δ Peso: -2.5 kg");

    // 6-skinfold sum dropped from 65.0 mm to 57.3 mm => -7.7 mm
    const skinfoldsChip = screen.getByTestId("delta-skinfolds-chip");
    expect(skinfoldsChip).toHaveTextContent(/Δ Pliegues: -\d+\.\d mm/);

    // Verify PDF button is a clean button (never nested inside <a>) and generates ExportablePDF on demand
    const pdfButton = screen.getByRole("button", { name: /Descargar Ficha PDF/i });
    expect(pdfButton.closest("a")).toBeNull();
    expect(lastCapturedPdfElement).toBeNull();

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const prevCreateObjectURL = window.URL.createObjectURL;
    const prevRevokeObjectURL = window.URL.revokeObjectURL;
    window.URL.createObjectURL = vi.fn(() => "blob:mock-pdf-url");
    window.URL.revokeObjectURL = vi.fn();

    try {
      fireEvent.click(pdfButton);

      await waitFor(() => {
        expect(lastCapturedPdfElement).not.toBeNull();
      });
      expect(lastCapturedPdfElement.props.previousRecord?.id).toBe(99);
      expect(lastCapturedPdfElement.props.previousResults).toBeTruthy();
      expect(clickSpy).toHaveBeenCalledTimes(1);
    } finally {
      clickSpy.mockRestore();
      window.URL.createObjectURL = prevCreateObjectURL;
      window.URL.revokeObjectURL = prevRevokeObjectURL;
    }
  });

  it("uses female physiological equations in MeasurementShowLayout when user.gender is false", async () => {
    renderShow(false);

    expect(
      await screen.findByText(/Atleta: Lucas Mora/i)
    ).toBeInTheDocument();

    const expectedFemale = generateResults(mockMeasurement, 182, 78, false);
    expect(
      screen.getByText(`${expectedFemale.yhaszFatPercentage.toFixed(1)} %`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${expectedFemale.faulknerFatPercentage.toFixed(1)} %`)
    ).toBeInTheDocument();
  });

  it("respects results_analytics feature preference", async () => {
    setFeatureEnabled("results_analytics", false);
    const { unmount } = renderShow();
    await screen.findByText(/Atleta: Lucas Mora/i);

    expect(
      screen.queryByText("Ver Somatocarta & Gráficos")
    ).not.toBeInTheDocument();

    unmount();
    setFeatureEnabled("results_analytics", true);
    renderShow();
    await screen.findByText(/Atleta: Lucas Mora/i);
    expect(screen.getByText("Ver Somatocarta & Gráficos")).toBeInTheDocument();
  });

  it("PdfSomatocartaSvg projects Heath-Carter coordinates accurately onto 320x240 SVG with trajectory and legend", () => {
    expect(hasValidCoord(0)).toBe(true);
    expect(hasValidCoord(-3.5)).toBe(true);
    expect(hasValidCoord(null)).toBe(false);
    expect(hasValidCoord(undefined)).toBe(false);
    expect(hasValidCoord("")).toBe(false);

    // Origin (0, 0) maps cleanly to (160, 136); domain bounds map to plot edges
    expect(projectSomatochartPoint(0, 0)).toMatchObject({
      svgX: 160,
      svgY: 136,
    });
    expect(projectSomatochartPoint(-9, 14)).toMatchObject({
      svgX: 34,
      svgY: 24,
    });
    expect(projectSomatochartPoint(9, -10)).toMatchObject({
      svgX: 286,
      svgY: 216,
    });
    // Extreme coordinates clamp inside plot bounds without NaN
    expect(projectSomatochartPoint(-25, 30)).toMatchObject({
      svgX: 34,
      svgY: 24,
    });

    const { container } = render(
      <PdfSomatocartaSvg
        currentX={-1.45}
        currentY={4.2}
        refX={-2.1}
        refY={3.8}
        prevX={-2.3}
        prevY={2.9}
      />
    );

    const svgEl = container.querySelector('svg[viewBox="0 0 320 240"]');
    expect(svgEl).toBeInTheDocument();
    expect(container.textContent).toContain("MESOMORFO");
    expect(container.textContent).toContain("ENDOMORFO");
    expect(container.textContent).toContain("ECTOMORFO");
    expect(container.textContent).toContain("Actual:");
    expect(container.textContent).toContain("(-1.45, +4.20)");
    expect(container.textContent).toContain("Referencia:");
    expect(container.textContent).toContain("(-2.10, +3.80)");
    expect(container.textContent).toContain("Control Previo:");
    expect(container.textContent).toContain("(-2.30, +2.90)");

    // Forest green current marker, golden reference marker, and grey previous marker
    expect(
      container.querySelector('circle[fill="#1b3b2b"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('circle[fill="#c29b38"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('circle[fill="#7a7f7a"]')
    ).toBeInTheDocument();
    expect(container.querySelector('line[stroke="#7a7f7a"]')).toBeInTheDocument();
  });

  it("ExportablePDF resolves male/female sex, guards missing nutritionist & birthday, prints training_period, prm_thigh, accurate Somatotype X/Y, and Yuhasz/Faulkner labels", () => {
    expect(calculateAge(null)).toBe("—");
    expect(calculateAge("")).toBe("—");
    expect(calculateAge("invalid-date")).toBe("—");
    expect(calculateAge("2023-02-29")).toBe("—");
    expect(typeof calculateAge("1995-05-10")).toBe("number");

    // Calendar-safe birthday boundary & leap-year accuracy (immune to UTC-west midnight shift)
    expect(calculateAge("1990-01-01", "2026-01-01")).toBe(36);
    expect(calculateAge("1990-01-01", "2025-12-31")).toBe(35);
    expect(calculateAge("2000-02-29", "2025-02-28")).toBe(24);
    expect(calculateAge("2000-02-29", "2025-03-01")).toBe(25);
    expect(calculateAge("2035-06-01", "2026-06-01")).toBe(0);

    // Native Temporal.PlainDate + .since({ largestUnit: 'year' }) path when globalThis.Temporal is present
    const prevTemporal = globalThis.Temporal;
    try {
      globalThis.Temporal = {
        PlainDate: {
          from: ({ year, month, day }) => ({
            year,
            month,
            day,
            since(other) {
              const hadBday =
                month > other.month ||
                (month === other.month && day >= other.day);
              const years = year - other.year - (hadBday ? 0 : 1);
              return { sign: years < 0 ? -1 : years === 0 ? 0 : 1, years };
            },
          }),
        },
        Now: {
          plainDateISO: () => ({
            year: 2026,
            month: 5,
            day: 10,
            since(other) {
              const hadBday =
                5 > other.month || (5 === other.month && 10 >= other.day);
              const years = 2026 - other.year - (hadBday ? 0 : 1);
              return { sign: years < 0 ? -1 : 1, years };
            },
          }),
        },
      };
      expect(calculateAge("1995-05-10")).toBe(31);
      expect(calculateAge("1995-05-11", "2026-05-10")).toBe(30);
    } finally {
      globalThis.Temporal = prevTemporal;
    }

    const translate = (key, opts) => i18nProvider.translate(key, opts);
    const maleResults = generateResults(mockMeasurement, 182, 78, true);

    const { container } = render(
      <ExportablePDF
        record={mockMeasurement}
        results={maleResults}
        translate={translate}
        user={{
          firstname: "Lucas",
          lastname: "Mora",
          gender: true,
          birthday: null,
        }}
        nutritionist={{}}
        referencedSomatotype={{
          sport: "Natación",
          gender: true,
          x: -2.1,
          y: 3.8,
        }}
      />
    );
    const pdfTree = container.textContent;

    // Single A4 page when paraclinicals are absent
    expect(screen.getAllByTestId("pdf-page")).toHaveLength(1);

    // (1) Male patient prints Masculino
    expect(pdfTree).toContain("Masculino");
    expect(pdfTree).not.toContain("Femenino");

    // (2) Unassigned nutritionist never prints 'undefined undefined'
    expect(pdfTree).not.toContain("undefined");
    expect(pdfTree).toContain("Nutricionista: —");

    // (3) Missing birthday never prints NaN
    expect(pdfTree).not.toContain("NaN");

    // (4) Snake-case training_period prints
    expect(pdfTree).toContain("Fase Competitiva");

    // (5) Thigh perimeter prints and plg_armpit is not duplicated in perimeters
    expect(pdfTree).toContain("Perímetro Muslo (cm)");
    expect(pdfTree).toContain("55.4");
    expect(pdfTree.match(/Pliegue Axila/g)?.length).toBe(1);

    // (6) Actual resultX/resultY and Reference x/y print accurately (not manual 99.9/88.8)
    expect(pdfTree).toContain(maleResults.resultX.toFixed(2));
    expect(pdfTree).toContain(maleResults.resultY.toFixed(2));
    expect(pdfTree).toContain("-2.10");
    expect(pdfTree).toContain("3.80");
    expect(pdfTree).not.toContain("99.9");

    // (7) Both Yuhasz and Faulkner fat % print accurately
    expect(pdfTree).toContain("% de Grasa Faulkner");
    expect(pdfTree).toContain(maleResults.yhaszFatPercentage.toFixed(2));
    expect(pdfTree).toContain(maleResults.faulknerFatPercentage.toFixed(2));
  });

  it("ExportablePDF v2 renders specialist letterhead, longitudinal signed deltas, multi-model ISAK v2 & Kerr 5-way masses, and conditional Page 2 with signature stamp", () => {
    const translate = (key, opts) => i18nProvider.translate(key, opts);
    const baseCurr = generateResults(mockMeasurement, 182, 78, true);
    const basePrev = generateResults(mockPrevMeasurement, 182, 80.5, true);

    const enrichedResults = {
      ...baseCurr,
      sumOf8Plgs: 73.5,
      jacksonPollock3FatPct: 9.42,
      jacksonPollock7FatPct: 9.85,
      durninWomersleyFatPct: 11.2,
      sdd: 1.48,
      sad: 0.92,
      leeMuscleMassKg: 35.6,
      leeMuscleMassPct: 45.6,
      rochaBoneMassKg: 11.4,
      rochaBoneMassPct: 14.6,
      imo: 3.12,
      targetFatPercentage: 8.5,
      isCustomTarget: true,
      kerr5Way: {
        skinKg: 4.2,
        skinPct: 5.4,
        adiposeKg: 11.1,
        adiposePct: 14.2,
        muscleKg: 36.4,
        musclePct: 46.7,
        boneKg: 10.2,
        bonePct: 13.1,
        residualKg: 16.1,
        residualPct: 20.6,
        imo: 3.57,
      },
    };

    const enrichedPrevResults = {
      ...basePrev,
      sumOf8Plgs: 81.2,
      kerr5Way: {
        skinKg: 4.2,
        skinPct: 5.2,
        adiposeKg: 13.8,
        adiposePct: 17.1,
        muscleKg: 35.1,
        musclePct: 43.6,
        boneKg: 10.2,
        bonePct: 12.7,
        residualKg: 17.2,
        residualPct: 21.4,
        imo: 3.44,
      },
    };

    const recordWithParaclinicals = {
      ...mockMeasurement,
      height_sitting: 94.5,
      prm_head: 56.2,
      prm_forearm: 28.4,
      dm_biacromial: 41.2,
      dm_biiliocristal: 28.8,
      blood_pressure: "116/74",
      glucose: 88,
      hba1c: 5.1,
      paraclinicals_notes: "Perfil lipídico y glucémico óptimo.",
    };

    const { container } = render(
      <ExportablePDF
        record={recordWithParaclinicals}
        results={enrichedResults}
        previousRecord={mockPrevMeasurement}
        previousResults={enrichedPrevResults}
        translate={translate}
        user={{
          firstname: "Lucas",
          lastname: "Mora",
          gender: "Masculino",
          birthday: "1996-05-10",
        }}
        nutritionist={{
          firstname: "Dra. Valeria",
          lastname: "Salazar",
          clinic_name: "Laboratorio Biométrico Élite",
          professional_license: "RM-44920",
          isak_certification: "ISAK Nivel 3 Instructor",
          phone: "+57 310 555 8899",
          email: "valeria@elite.co",
        }}
        referencedSomatotype={{
          sport: "Natación 200m",
          gender: true,
          x: -2.1,
          y: 3.8,
        }}
      />
    );

    // Conditional Page 2 activates when paraclinicals exist
    expect(screen.getAllByTestId("pdf-page")).toHaveLength(2);

    const text = container.textContent;
    // Custom Specialist Letterhead & exact age at evaluation date (1996-05-10 -> 2026-05-10 = 30 años)
    expect(text).toContain("Laboratorio Biométrico Élite");
    expect(text).toContain("Nutricionista: Dra. Valeria Salazar");
    expect(text).toContain("RM-44920");
    expect(text).toContain("ISAK Nivel 3 Instructor");
    expect(text).toContain("+57 310 555 8899");
    expect(text).toContain("30 años");

    // Longitudinal signed deltas vs previous control (#2)
    expect(text).toContain("EVOLUCIÓN LONGITUDINAL VS. CONTROL PREVIO");
    expect(text).toContain("-2.50 kg"); // 78.0 - 80.5
    expect(text).toContain("0.0 cm"); // 182 - 182
    expect(text).toContain("-7.7 mm"); // 73.5 - 81.2
    expect(text).toContain("+1.30 kg"); // Kerr muscle 36.4 - 35.1

    // Multi-model fat, SDD, Lee/Rocha/IMO, Kerr 5-way & Custom Target
    expect(text).toContain("9.42");
    expect(text).toContain("9.85");
    expect(text).toContain("11.20");
    expect(text).toContain("1.48");
    expect(text).toContain("35.60 kg");
    expect(text).toContain("11.40 kg");
    expect(text).toContain("3.12");
    expect(text).toContain("36.40 kg");
    expect(text).toContain("Meta Personalizada");
    expect(text).toContain("8.5 %");

    // Page 2 Paraclinicals & Official Signature Stamp
    expect(text).toContain("116/74");
    expect(text).toContain("Perfil lipídico y glucémico óptimo.");
    expect(text).toContain("Sello y Firma del Especialista");
  });

  it("ExportablePDF omits current somatochart point, trajectory line, and somatotype deltas when skinfolds/breadths are missing (BUG-004 / RES-10)", () => {
    const translate = (key, opts) => i18nProvider.translate(key, opts);
    const minimalRecord = {
      id: 202,
      user_id: 1,
      control: 4,
      evaluation_date: "2026-06-01",
      height: 175,
      weight: 70,
    };
    const minimalRes = generateResults(minimalRecord, 175, 70, true);
    const prevRes = generateResults(mockPrevMeasurement, 182, 80.5, true);

    const { container } = render(
      <ExportablePDF
        record={minimalRecord}
        results={minimalRes}
        previousRecord={mockPrevMeasurement}
        previousResults={prevRes}
        translate={translate}
        user={{ firstname: "Mateo", lastname: "Vargas", gender: true }}
        nutritionist={{ firstname: "Dra. Elena", lastname: "Montoya" }}
        referencedSomatotype={{ sport: "Ciclismo", gender: true, x: 0.6, y: 5.8 }}
      />
    );

    // No green current marker (#1b3b2b) and no trajectory line (#7a7f7a)
    expect(container.querySelector('circle[fill="#1b3b2b"]')).not.toBeInTheDocument();
    expect(container.querySelector('line[stroke="#7a7f7a"]')).not.toBeInTheDocument();
    // Current legend coordinates display (—, —)
    expect(container.textContent).toContain("(—, —)");
    // Valid IMC (22.86) and Ectomorphy (2.50) are printed
    expect(container.textContent).toContain("22.86");
    expect(container.textContent).toContain("2.50");
  });

  it("v1PdfTranslations maintains 100% key parity between Spanish (es) and English (en)", () => {
    const collectKeys = (obj, prefix = "") =>
      Object.keys(obj).reduce((acc, key) => {
        const val = obj[key];
        if (val && typeof val === "object" && !Array.isArray(val)) {
          return [...acc, ...collectKeys(val, `${prefix}${key}.`)];
        }
        return [...acc, `${prefix}${key}`];
      }, []);

    const esKeys = collectKeys(v1PdfTranslations.es).sort();
    const enKeys = collectKeys(v1PdfTranslations.en).sort();
    expect(esKeys.length).toBeGreaterThan(20);
    expect(esKeys).toEqual(enKeys);
  });
});
