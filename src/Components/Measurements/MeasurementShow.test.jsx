import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { AdminContext, ShowContextProvider } from "react-admin";
import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("@react-pdf/renderer", () => ({
  PDFDownloadLink: ({ children }) =>
    typeof children === "function"
      ? children({ loading: false, blob: null, url: null, error: null })
      : children,
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  Text: ({ children }) => <span>{children}</span>,
  View: ({ children }) => <div>{children}</div>,
  Image: () => null,
  StyleSheet: { create: (s) => s },
  Font: { register: () => {} },
}));

import { MeasurementShowLayout } from "./MeasurementShow";
import { ExportablePDF, calculateAge } from "./ExportablePDF";
import { generateResults } from "../../Providers/retultsProvider";
import { setFeatureEnabled, resetFeatures } from "../../config/features";
import { i18nProvider } from "../../Providers/i18nProvider";

const mockMeasurement = {
  id: 101,
  user_id: 1,
  nutritionist_id: 1,
  referenced_somatotype_id: 1,
  control: 3,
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
  plg_armpit: 7.2,
  humerus: 7.1,
  femur: 9.8,
  x: 99.9,
  y: 88.8,
  created_at: "2023-05-10",
};

const createMockDataProvider = (userGender = "Masculino") => ({
  getOne: (resource) => {
    if (resource === "user") {
      return Promise.resolve({
        data: { id: 1, firstname: "Lucas", lastname: "Mora", gender: userGender },
      });
    }
    if (resource === "nutritionist") {
      return Promise.resolve({
        data: { id: 1, firstname: "Dr. Roberto", lastname: "Vega" },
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
});

const renderShow = (userGender = "Masculino") => {
  return render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AdminContext
        dataProvider={createMockDataProvider(userGender)}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={createTheme()}>
          <ShowContextProvider
            value={{
              record: mockMeasurement,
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

describe("MeasurementShowLayout & ExportablePDF Components", () => {
  beforeEach(() => {
    resetFeatures();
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
                month > other.month || (month === other.month && day >= other.day);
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
              const hadBday = 5 > other.month || (5 === other.month && 10 >= other.day);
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
        user={{ firstname: "Lucas", lastname: "Mora", gender: true, birthday: null }}
        nutritionist={{}}
        referencedSomatotype={{ sport: "Natación", gender: true, x: -2.1, y: 3.8 }}
      />
    );
    const pdfTree = container.textContent;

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
});
