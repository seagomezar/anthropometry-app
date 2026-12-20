import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { ThemeProvider } from "@mui/material/styles";
import { vintageTheme } from "../../theme/vintageTheme";
import { MeasurementList } from "./MeasurementList";
import { AdminContext, ResourceContextProvider } from "react-admin";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { setFeatureEnabled, resetFeatures } from "../../config/features";
import { i18nProvider } from "../../Providers/i18nProvider";

const mockMeasurements = [
  {
    id: 1,
    user_id: 1,
    nutritionist_id: 1,
    referenced_somatotype_id: 1,
    control: 1,
    height: 180,
    weight: 75,
    evaluation_date: "2023-01-01",
    notes: "Baseline test",
    training_period: "Preseason",
    created_at: "2023-01-01",
    updated_at: "2023-01-01",
  },
];

const renderComponent = (getListSpy) => {
  return render(
    <AdminContext
      dataProvider={{
        getList:
          getListSpy ||
          (() => Promise.resolve({ data: mockMeasurements, total: 1 })),
        getMany: () =>
          Promise.resolve({
            data: [{ id: 1, firstname: "Athlete", lastname: "One" }],
            total: 1,
          }),
      }}
      i18nProvider={i18nProvider}
    >
      <ThemeProvider theme={vintageTheme}>
        <ResourceContextProvider value="measurement">
          <MeasurementList />
        </ResourceContextProvider>
      </ThemeProvider>
    </AdminContext>
  );
};

describe("MeasurementList component", () => {
  beforeEach(() => {
    resetFeatures();
  });

  it("renders the measurement list table with localized search and notes@_ilike filter", async () => {
    const getListSpy = vi.fn(() =>
      Promise.resolve({ data: mockMeasurements, total: 1 })
    );
    renderComponent(getListSpy);

    expect(await screen.findByText("Baseline test")).toBeInTheDocument();
    expect(await screen.findByText("Preseason")).toBeInTheDocument();

    // Localized Spanish search input instead of hardcoded English "Search"
    const searchInput = screen.getByLabelText("Buscar");
    expect(searchInput).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "control" } });
    await waitFor(() => {
      const hasIlikeCall = getListSpy.mock.calls.some(
        ([, params]) => params?.filter?.["notes@_ilike"] === "control"
      );
      expect(hasIlikeCall).toBe(true);
    });
  });

  it("gates the /results/:id button behind results_analytics feature flag", async () => {
    setFeatureEnabled("results_analytics", false);
    const { unmount } = renderComponent();
    expect(await screen.findByText("Baseline test")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Ver Resultados/i })
    ).not.toBeInTheDocument();

    unmount();
    setFeatureEnabled("results_analytics", true);
    renderComponent();
    expect(await screen.findByText("Baseline test")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ver Resultados/i })
    ).toBeInTheDocument();
  });

  it("renders accessible mobile cards with Results/Edit actions and hides filter/FAB in embedded mode", async () => {
    const prevMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes("max-width"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const { unmount } = renderComponent();
      expect(await screen.findByTestId("measurement-mobile-list")).toBeInTheDocument();
      expect(screen.getByText("Baseline test")).toBeInTheDocument();
      expect(screen.getByText("Preseason")).toBeInTheDocument();
      const resultsLink = screen.getByRole("link", { name: /Ver Resultados/i });
      const editLink = screen.getByRole("link", { name: /Editar/i });
      expect(resultsLink).toBeInTheDocument();
      expect(editLink).toBeInTheDocument();
      expect(resultsLink.closest("button")).toBeNull();
      expect(editLink.closest("button")).toBeNull();
      unmount();

      // Embedded mode (used inside UserShow) hides search toolbar and create CTA
      render(
        <AdminContext
          dataProvider={{
            getList: () => Promise.resolve({ data: mockMeasurements, total: 1 }),
            getMany: () =>
              Promise.resolve({
                data: [{ id: 1, firstname: "Athlete", lastname: "One" }],
                total: 1,
              }),
          }}
          i18nProvider={i18nProvider}
        >
          <ThemeProvider theme={vintageTheme}>
            <ResourceContextProvider value="measurement">
              <MeasurementList embedded />
            </ResourceContextProvider>
          </ThemeProvider>
        </AdminContext>
      );

      expect(await screen.findByTestId("measurement-mobile-list")).toBeInTheDocument();
      expect(screen.queryByLabelText("Buscar")).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /^Crear$/i })).not.toBeInTheDocument();
    } finally {
      window.matchMedia = prevMatchMedia;
    }
  });

  it("requires explicit confirmation before deleting a measurement from the list (BUG-028 / MED-02)", async () => {
    const deleteSpy = vi.fn(() => Promise.resolve({ data: mockMeasurements[0] }));
    const { container } = render(
      <AdminContext
        dataProvider={{
          getList: () => Promise.resolve({ data: mockMeasurements, total: 1 }),
          getMany: () =>
            Promise.resolve({
              data: [{ id: 1, firstname: "Athlete", lastname: "One" }],
              total: 1,
            }),
          delete: deleteSpy,
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="measurement">
            <MeasurementList />
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    expect(await screen.findByText("Baseline test")).toBeInTheDocument();
    const deleteBtn = container.querySelector("tbody .ra-delete-button");
    expect(deleteBtn).toBeTruthy();
    fireEvent.click(deleteBtn);

    // Confirmation dialog appears and cancel prevents deletion
    const confirmDialog = await screen.findByRole("dialog");
    expect(confirmDialog).toBeInTheDocument();
    expect(deleteSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Cancelar/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(deleteSpy).not.toHaveBeenCalled();

    // Confirming executes the pessimistic delete
    fireEvent.click(deleteBtn);
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: /Confirmar/i }));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledTimes(1);
    });
  });
});
