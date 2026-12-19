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
  evaluation_date: "2026-06-15",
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

const mockLevel2Measurement = {
  id: 20,
  user_id: 1,
  referenced_somatotype_id: 1,
  control: 5,
  evaluation_date: "2026-06-15",
  height: 178,
  weight: 75,
  target_fat_pct: 9.5,
  plg_triceps: 9,
  plg_subscapular: 11,
  plg_bicep: 4.5,
  plg_suprailiac: 12,
  plg_supraspinal: 8,
  plg_abdominal: 14,
  plg_thigh: 15,
  plg_calf: 7.5,
  plg_chest: 6.5,
  plg_armpit: 8,
  prm_arm: 32.5,
  prm_arm_contracted: 35.2,
  prm_chest: 98,
  prm_waist: 79,
  prm_thigh: 55.5,
  prm_calf: 37,
  dm_elbow: 7.0,
  dm_knee: 9.7,
  dm_wrist: 5.6,
  height_sitting: 92.5,
  prm_head: 56.8,
  prm_forearm: 27.6,
  dm_biacromial: 40.4,
  dm_biiliocristal: 28.4,
};

const mockMaleUser = {
  id: 1,
  firstname: "Mateo",
  lastname: "Silva",
  gender: "Masculino",
  birthday: "1996-06-15",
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
  endomorph: 2.2,
  mesomorph: 5.4,
  ectomorph: 2.8,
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

const renderResults = (
  dataProvider = createMockDataProvider(),
  initialPath = "/results/10"
) => {
  return render(
    <MemoryRouter initialEntries={[initialPath]} future={routerFuture}>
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

  it("renders ISAK v2 multi-model fat %, SDD/SAD, Lee/Rocha/IMO, custom targets, and Kerr 5-way fractionation chart", async () => {
    const dp = createMockDataProvider({
      getOne: (resource) => {
        if (resource === "measurement") {
          return Promise.resolve({ data: mockLevel2Measurement });
        }
        if (resource === "user") {
          return Promise.resolve({ data: mockMaleUser });
        }
        if (resource === "referenced_somatotype") {
          return Promise.resolve({ data: mockSomatotype });
        }
        return Promise.resolve({ data: {} });
      },
    });

    renderResults(dp, "/results/20");

    expect(
      await screen.findByText(/Paciente: Mateo Silva/i)
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/Edad Exacta: 30\.0 años/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Meta Personalizada: 9\.5%/i)
    ).toBeInTheDocument();

    // Verify new ISAK v2 metrics in Official Tabulated Ledger
    expect(screen.getByText("Suma de 8 Pliegues ISAK")).toBeInTheDocument();
    expect(screen.getByText("81.00")).toBeInTheDocument(); // sumOf8Plgs = 9+11+4.5+12+8+14+15+7.5
    expect(screen.getByText("% de Grasa Jackson & Pollock (3P)")).toBeInTheDocument();
    expect(screen.getByText("% de Grasa Jackson & Pollock (7P)")).toBeInTheDocument();
    expect(screen.getByText("% de Grasa Durnin & Womersley (4P)")).toBeInTheDocument();
    expect(screen.getByText("Distancia de Dispersión (SDD)")).toBeInTheDocument();
    expect(screen.getByText("Distancia Actitudinal (SAD)")).toBeInTheDocument();
    expect(screen.getByText("Masa Muscular Esquelética (Lee)")).toBeInTheDocument();
    expect(screen.getByText("Masa Ósea (Rocha)")).toBeInTheDocument();
    expect(screen.getAllByText("Índice Músculo-Óseo (IMO)").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Masa Muscular (Kerr)")).toBeInTheDocument();

    // Expand dedicated Kerr 5-Way Body Fractionation Accordion -> renders visual BarChart
    fireEvent.click(
      screen.getByRole("button", {
        name: /Fraccionamiento Corporal \(Kerr 5 Componentes/i,
      })
    );
    expect(
      await screen.findByRole("img", {
        name: /Fraccionamiento Corporal \(Kerr 5 Componentes/i,
      })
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

    // Expanding Body Type shows incomplete-somatotype notice instead of bogus zero charts (BUG-004 / RES-10)
    fireEvent.click(screen.getByRole("button", { name: "Tipo de Cuerpo" }));
    expect(
      await screen.findByText(/Somatotipo incompleto/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Tipo de Cuerpo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Comparación X / Y" })).not.toBeInTheDocument();
  });

  it("gates chart accordions behind results_analytics feature flag", async () => {
    setFeatureEnabled("results_analytics", false);
    renderResults();

    expect(
      await screen.findByText(/Paciente: Mateo Silva/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("Histórico de Resultados")).not.toBeInTheDocument();
  });

  it("sorts chronologically without mutating input array and exposes ISAK v2 metrics in ResultsChart", async () => {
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

    await waitFor(() => {
      expect(
        screen.getAllByRole("img", { name: /IMC - Line chart/i }).length
      ).toBe(2);
    });

    // Open ResultsChart selector and verify measured Peso (kg) & ISAK v2 options are present (BUG-014 / RES-07)
    const selects = screen.getAllByRole("combobox");
    fireEvent.mouseDown(selects[0]);
    expect(
      await screen.findByRole("option", { name: "Peso (kg)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Suma de 8 Pliegues ISAK" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Masa Muscular (Kerr)" })
    ).toBeInTheDocument();
    const option = await screen.findByRole("option", { name: "Peso Residual" });
    fireEvent.click(option);

    await waitFor(() => {
      expect(
        screen.getByRole("img", { name: /Peso Residual - Line chart/i })
      ).toBeInTheDocument();
    });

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

  it("renders a controlled not-found alert with safe return links for nonexistent measurement IDs (BUG-015 / RES-14)", async () => {
    const dp = createMockDataProvider({
      getOne: (resource, params) => {
        if (resource === "measurement") {
          const err = new Error(`measurement #${params.id} not found`);
          err.status = 404;
          return Promise.reject(err);
        }
        return Promise.resolve({ data: {} });
      },
    });

    renderResults(dp, "/results/999999");

    const alertBox = await screen.findByRole("alert");
    expect(alertBox).toHaveTextContent(/Informe Biométrico No Encontrado/i);
    expect(alertBox).toHaveTextContent(/#999999/);
    expect(
      screen.getByRole("link", { name: /Volver a Mediciones/i })
    ).toHaveAttribute("href", "/measurement");
  });

  it("maintains strict h1 -> h2 -> h3 heading hierarchy without skipping levels (BUG-025)", async () => {
    const { container } = renderResults();
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Informe Biométrico & Diagnóstico Morfológico/i,
      })
    ).toBeInTheDocument();

    const h2s = container.querySelectorAll("h2");
    const h3s = container.querySelectorAll("h3");
    const h6s = container.querySelectorAll("h6");
    expect(h2s.length).toBeGreaterThanOrEqual(5);
    expect(h3s.length).toBeGreaterThanOrEqual(3);
    expect(h6s.length).toBe(0);
  });

  it("renders 'Dimensionless' and English table subtitles when locale is EN (BUG-020)", async () => {
    const originalLocale = i18nProvider.getLocale();
    await i18nProvider.changeLocale("en");
    try {
      renderResults();
      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: /Biometric Report & Morphological Diagnosis/i,
        })
      ).toBeInTheDocument();
      expect(screen.getAllByText("Dimensionless").length).toBeGreaterThanOrEqual(4);
      expect(screen.queryByText("Adimensional")).not.toBeInTheDocument();
      expect(
        screen.getByText("ISAK PROTOCOLS • INTERNATIONAL STANDARDS")
      ).toBeInTheDocument();
      expect(
        screen.getByText("ENDOMORPHY • MESOMORPHY • ECTOMORPHY • SDD / SAD")
      ).toBeInTheDocument();
    } finally {
      await i18nProvider.changeLocale(originalLocale);
    }
  });
});
