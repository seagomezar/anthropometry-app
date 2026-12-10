import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AdminContext, RecordContextProvider } from "react-admin";
import { describe, it, expect, beforeEach } from "vitest";

import { Results } from "./Results";
import ResultsChart from "./ResultsChart";
import ResultsFieldChart from "./ResultsFieldChart";
import { setFeatureEnabled, resetFeatures } from "../../config/features";
import { i18nProvider } from "../../Providers/i18nProvider";

const mockMeasurement = {
  id: 10,
  user_id: 1,
  referenced_somatotype_id: 1,
  control: 2,
  height: 175,
  weight: 70,
  triceps: 10,
  subscapular: 12,
  supraspinale: 8,
  iliac_crest: 14,
  abdominal: 15,
  front_thigh: 16,
  medial_calf: 9,
  biceps: 5,
  humerus: 6.8,
  femur: 9.4,
  arm_flexed: 33,
  calf: 36,
};

const mockMaleUser = {
  id: 1,
  firstname: "Mateo",
  lastname: "Silva",
  gender: "Masculino",
};

const mockFemaleUser = {
  id: 2,
  firstname: "Valeria",
  lastname: "Rojas",
  gender: false,
};

const mockSomatotype = {
  id: 1,
  sport: "Fútbol",
  gender: true,
  x: -1.2,
  y: 4.1,
};

const createMockDataProvider = (overrides = {}) => ({
  getOne: (resource, params) => {
    if (overrides.getOne) return overrides.getOne(resource, params);
    if (resource === "measurement") {
      return Promise.resolve({ data: mockMeasurement });
    }
    if (resource === "user") {
      return Promise.resolve({
        data: Number(params.id) === 2 ? mockFemaleUser : mockMaleUser,
      });
    }
    if (resource === "referenced_somatotype") {
      return Promise.resolve({ data: mockSomatotype });
    }
    return Promise.resolve({ data: {} });
  },
  getManyReference: (resource, params) => {
    if (overrides.getManyReference) {
      return overrides.getManyReference(resource, params);
    }
    return Promise.resolve({ data: [mockMeasurement], total: 1 });
  },
});

const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

const renderResults = (dataProvider = createMockDataProvider()) => {
  return render(
    <MemoryRouter initialEntries={["/results/10"]} future={routerFuture}>
      <AdminContext dataProvider={dataProvider} i18nProvider={i18nProvider}>
        <ThemeProvider theme={createTheme()}>
          <Routes>
            <Route path="/results/:measurementId" element={<Results />} />
          </Routes>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );
};

describe("Results, ResultsChart, and ResultsFieldChart Components", () => {
  beforeEach(() => {
    resetFeatures();
  });

  it("handles loading state gracefully without runtime TypeErrors", () => {
    renderResults();
    expect(
      screen.getByText("Cargando informe biométrico y morfológico...")
    ).toBeInTheDocument();
  });

  it("renders diagnosis title, corrected units (cm/kg¹ᐟ³ & kg), PolarChart data, and patient metrics", async () => {
    renderResults();

    expect(
      await screen.findByText("Informe Biométrico & Diagnóstico Morfológico")
    ).toBeInTheDocument();
    expect(await screen.findByText(/CONTROL #2/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Paciente: Mateo Silva/i)
    ).toBeInTheDocument();

    // Corrected physical unit for Ponderal Index
    expect(screen.getByText("cm/kg¹ᐟ³")).toBeInTheDocument();
    expect(screen.queryByText("kg/m³")).not.toBeInTheDocument();

    // Accessible data tables expose caption, column/row header scopes, and keyboard-scrollable regions
    const table1Region = screen.getByRole("region", { name: /Tabla I:/i });
    expect(table1Region).toHaveAttribute("tabIndex", "0");
    expect(screen.getByRole("table", { name: /Tabla I:/i })).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").some((th) => th.getAttribute("scope") === "col")).toBe(
      true
    );
    expect(screen.getAllByRole("rowheader").some((th) => th.getAttribute("scope") === "row")).toBe(
      true
    );

    // PolarChart receives data={{ labels, values }} and renders its accessible container once expanded
    fireEvent.click(screen.getByRole("button", { name: "Tipo de Cuerpo" }));
    expect(
      await screen.findByRole("img", { name: "Tipo de Cuerpo" })
    ).toBeInTheDocument();
  });

  it("applies female equations when user.gender is boolean false and shows '—' for missing skinfolds", async () => {
    const noSkinfoldFemaleMeasurement = {
      id: 10,
      user_id: 2,
      referenced_somatotype_id: null,
      control: 4,
      height: 165,
      weight: 60,
    };

    const dp = createMockDataProvider({
      getOne: (resource) => {
        if (resource === "measurement") {
          return Promise.resolve({ data: noSkinfoldFemaleMeasurement });
        }
        if (resource === "user") {
          return Promise.resolve({ data: mockFemaleUser });
        }
        return Promise.resolve({ data: {} });
      },
    });

    renderResults(dp);

    expect(
      await screen.findByText(/Paciente: Valeria Rojas/i)
    ).toBeInTheDocument();

    // Female desiredIMC = 20.00, female Würch residualWeight = 60 * 0.209 = 12.54
    expect(await screen.findByText("20.00")).toBeInTheDocument();
    expect(screen.getByText("12.54")).toBeInTheDocument();

    // Missing skinfolds display '—' rather than 1% fat / non-zero intercepts
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(6);
  });

  it("gates chart accordions behind results_analytics feature flag", async () => {
    setFeatureEnabled("results_analytics", false);
    renderResults();

    expect(
      await screen.findByText(/Paciente: Mateo Silva/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("Histórico de Resultados")).not.toBeInTheDocument();
  });

  it("sorts chronologically without mutating input array and preserves selectedOption in ResultsChart & ResultsFieldChart", async () => {
    const unsortedHistory = Object.freeze([
      {
        id: 2,
        user_id: 2,
        control: 2,
        evaluation_date: "2026-05-10",
        height: 165,
        weight: 58,
      },
      {
        id: 1,
        user_id: 2,
        control: 1,
        evaluation_date: "2026-01-15",
        height: 165,
        weight: 62,
      },
    ]);

    const dp = createMockDataProvider({
      getManyReference: () =>
        Promise.resolve({ data: unsortedHistory, total: 2 }),
    });

    const { rerender } = render(
      <MemoryRouter future={routerFuture}>
        <AdminContext dataProvider={dp} i18nProvider={i18nProvider}>
          <ThemeProvider theme={createTheme()}>
            <RecordContextProvider value={mockFemaleUser}>
              <ResultsChart user={mockFemaleUser} />
              <ResultsFieldChart />
            </RecordContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    // Wait for data load; frozen array would throw TypeError if .sort() mutated in place!
    await waitFor(() => {
      expect(
        screen.getAllByRole("img", { name: /IMC - Line chart/i }).length
      ).toBe(2);
    });

    // Change metric selection on first Select to residualWeight ('Peso Residual')
    const selects = screen.getAllByRole("combobox");
    fireEvent.mouseDown(selects[0]);
    const option = await screen.findByRole("option", { name: "Peso Residual" });
    fireEvent.click(option);

    await waitFor(() => {
      expect(
        screen.getByRole("img", { name: /Peso Residual - Line chart/i })
      ).toBeInTheDocument();
    });

    // Re-render with updated user reference and verify selectedOption is preserved (not reset to 'imc')
    rerender(
      <MemoryRouter future={routerFuture}>
        <AdminContext dataProvider={dp} i18nProvider={i18nProvider}>
          <ThemeProvider theme={createTheme()}>
            <RecordContextProvider value={{ ...mockFemaleUser }}>
              <ResultsChart user={{ ...mockFemaleUser }} />
              <ResultsFieldChart />
            </RecordContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("img", { name: /Peso Residual - Line chart/i })
    ).toBeInTheDocument();
  });
});
