import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { AdminContext, RecordContextProvider, ResourceContextProvider } from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { computeHeathCarterCoordinates } from './ReferencedSomatotypeForm';
import { ReferencedSomatotypeEdit } from './ReferencedSomatotypeEdit';
import { ReferencedSomatotypeCreate } from './ReferencedSomatotypeCreate';
import { i18nProvider } from '../../Providers/i18nProvider';
import { vintageTheme } from '../../theme/vintageTheme';

const mockRecord = {
  id: 17,
  sport: 'Atletismo Fondo',
  gender: true,
  endomorph: 1.9,
  mesomorph: 3.8,
  ectomorph: 3.6,
  x: 1.7,
  y: 2.1,
};

const renderWithContext = (ui, record = mockRecord) => {
  return render(
    <AdminContext
      dataProvider={{
        getOne: () => Promise.resolve({ data: record }),
        update: (_, params) => Promise.resolve({ data: params.data }),
        create: (_, params) => Promise.resolve({ data: { id: 99, ...params.data } }),
      }}
      i18nProvider={i18nProvider}
    >
      <ThemeProvider theme={vintageTheme}>
        <ResourceContextProvider value="referenced_somatotype">
          <RecordContextProvider value={record}>{ui}</RecordContextProvider>
        </ResourceContextProvider>
      </ThemeProvider>
    </AdminContext>
  );
};

describe('ReferencedSomatotypeForm & Edit/Create', () => {
  test('renders form fields, ELIMINAR REFERENCIA button, and live preview without overlapping fixed Fab', async () => {
    const { container } = renderWithContext(<ReferencedSomatotypeEdit id={17} />);

    expect(await screen.findByText(/Registro de Datos/i)).toBeInTheDocument();
    expect(await screen.findByText(/COMPONENTES DEL SOMATOTIPO/i)).toBeInTheDocument();
    expect(await screen.findByText(/COORDENADAS CARTESIANAS/i)).toBeInTheDocument();
    expect(await screen.findByText(/Previsualización del Gráfico Somatotipo/i)).toBeInTheDocument();
    expect(await screen.findByText(/Análisis de Perfil/i)).toBeInTheDocument();
    expect(await screen.findByText(/ELIMINAR REFERENCIA/i)).toBeInTheDocument();
    expect(screen.queryByText(/ELIMINAR MEDICIÓN/i)).not.toBeInTheDocument();

    // Redundant fixed mobile Fab removed; readout card stays in static flow below SVG
    expect(container.querySelector('.MuiFab-root')).not.toBeInTheDocument();
    const readoutCard = screen.getByTestId('somatocarta-readout-card');
    expect(window.getComputedStyle(readoutCard).position).toBe('static');

    // Every label={false} control is programmatically associated via useId()
    expect(screen.getByLabelText(/Deporte/i)).toHaveAttribute('name', 'sport');
    expect(screen.getByRole('combobox', { name: /Género/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Endomorfo/i)).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByLabelText(/Mesomorfo/i)).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByLabelText(/Ectomorfo/i)).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByLabelText(/Eje X/i)).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByLabelText(/Eje Y/i)).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getAllByRole('progressbar')).toHaveLength(2);
  });

  test('auto-computes Heath-Carter X and Y coordinates dynamically when components change', async () => {
    expect(computeHeathCarterCoordinates(2, 5, 2)).toEqual({ x: 0, y: 6 });
    expect(computeHeathCarterCoordinates(0, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(computeHeathCarterCoordinates(4.33, 5.08, 2.15)).toEqual({
      x: -2.18,
      y: 3.68,
    });

    const { container } = renderWithContext(<ReferencedSomatotypeCreate />, undefined);
    await screen.findByText(/Datos Fisiológicos/i);

    const endoInput = container.querySelector('input[name="endomorph"]');
    const mesoInput = container.querySelector('input[name="mesomorph"]');
    const ectoInput = container.querySelector('input[name="ectomorph"]');
    const xInput = container.querySelector('input[name="x"]');
    const yInput = container.querySelector('input[name="y"]');

    fireEvent.change(endoInput, { target: { value: '2.5' } });
    fireEvent.change(mesoInput, { target: { value: '5.0' } });
    fireEvent.change(ectoInput, { target: { value: '2.5' } });

    await waitFor(() => {
      expect(Number(xInput.value)).toBe(0);
      expect(Number(yInput.value)).toBe(5);
    });

    expect(await screen.findByText(/X: 0\.00 \| Y: \+5\.00/i)).toBeInTheDocument();
  });

  test('rejects negative endomorphy (-2) and prevents saving invalid Heath-Carter components (BUG-012 / SOM-07)', async () => {
    const createSpy = vi.fn((_, params) => Promise.resolve({ data: { id: 99, ...params.data } }));
    const { container } = render(
      <AdminContext
        dataProvider={{
          getOne: () => Promise.resolve({ data: {} }),
          create: createSpy,
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="referenced_somatotype">
            <ReferencedSomatotypeCreate />
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    await screen.findByText(/Datos Fisiológicos/i);

    fireEvent.change(container.querySelector('input[name="sport"]'), {
      target: { value: 'Límite QA' },
    });
    const endoInput = container.querySelector('input[name="endomorph"]');
    fireEvent.change(endoInput, { target: { value: '-2' } });
    fireEvent.blur(endoInput);
    fireEvent.change(container.querySelector('input[name="mesomorph"]'), {
      target: { value: '5' },
    });
    fireEvent.change(container.querySelector('input[name="ectomorph"]'), {
      target: { value: '3.5' },
    });

    fireEvent.submit(container.querySelector('form'));

    expect(
      await screen.findByText(/mayor o igual a 0\.1/i)
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });
});
