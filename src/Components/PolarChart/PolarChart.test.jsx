import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AdminContext, RecordContextProvider } from 'react-admin';
import PolarChart from './PolarChart';
import BarChart, { wrapChartLabel } from '../BarChart/BarChart';
import ScatterChart, {
  computeSomatochartBounds,
  formatAxisTitleForViewport,
} from '../ScatterChart/ScatterChart';
import LineChartField from '../LineChartField/LineChartField';
import { i18nProvider } from '../../Providers/i18nProvider';

describe('Charts Suite (PolarChart, ScatterChart, LineChartField)', () => {
  it('PolarChart supports both data={{ labels, values }} and legacy { x, y } props', () => {
    const { rerender } = render(
      <PolarChart
        x={['Ectomorfo', 'Endomorfo', 'Mesomorfo']}
        y={[2.1, 3.4, 5.2]}
        title="Tipo de Cuerpo"
      />
    );

    expect(screen.getByRole('img', { name: 'Tipo de Cuerpo' })).toBeInTheDocument();
    expect(screen.getByText('Ectomorfo: 2.1')).toBeInTheDocument();

    rerender(
      <PolarChart
        data={{ labels: ['A', 'B'], values: [10, 20] }}
        title="Análisis"
      />
    );
    const polarImg = screen.getByRole('img', { name: 'Análisis' });
    expect(polarImg).toBeInTheDocument();
    expect(polarImg).toHaveAttribute('aria-describedby');
    expect(document.getElementById(polarImg.getAttribute('aria-describedby'))).toHaveTextContent(
      'A: 10'
    );
    expect(window.getComputedStyle(polarImg).position).toBe('relative');
  });

  it('ScatterChart computes default [-8..8] / [-10..16] bounds and auto-expands for extreme points', () => {
    expect(computeSomatochartBounds([{ x: -1.2, y: 4.5 }])).toEqual({
      xMin: -8,
      xMax: 8,
      yMin: -10,
      yMax: 16,
    });

    expect(computeSomatochartBounds([{ x: 9.3, y: 18.2 }, { x: -2, y: -12.4 }])).toEqual({
      xMin: -11,
      xMax: 11,
      yMin: -14,
      yMax: 20,
    });

    render(
      <ScatterChart
        labels={['Actual', 'Referencia']}
        points={[{ x: 0, y: 0 }, { x: 1.5, y: 3.2 }]}
        title="Comparación X / Y"
      />
    );
    expect(screen.getByRole('img', { name: 'Comparación X / Y' })).toBeInTheDocument();
  });

  it('LineChartField clones data without mutating cache order and preserves selectedOption across data refetches', async () => {
    const cachedMeasurements = [
      { id: 2, control: '2', evaluation_date: '2025-02-01', weight: 74, height: 178 },
      { id: 1, control: '1', evaluation_date: '2025-01-01', weight: 76, height: 178 },
    ];

    const dataProvider = {
      getManyReference: () =>
        Promise.resolve({ data: cachedMeasurements, total: cachedMeasurements.length }),
    };

    const { rerender } = render(
      <AdminContext dataProvider={dataProvider} i18nProvider={i18nProvider}>
        <RecordContextProvider value={{ id: 10 }}>
          <LineChartField source="id" />
        </RecordContextProvider>
      </AdminContext>
    );

    const selectInput = await screen.findByDisplayValue('weight');
    fireEvent.change(selectInput, { target: { value: 'height' } });
    expect(screen.getByDisplayValue('height')).toBeInTheDocument();

    // Verify original array order was never mutated in place
    expect(cachedMeasurements[0].control).toBe('2');
    expect(cachedMeasurements[1].control).toBe('1');

    // Simulate record/context re-render and ensure selectedOption stays 'height'
    rerender(
      <AdminContext dataProvider={dataProvider} i18nProvider={i18nProvider}>
        <RecordContextProvider value={{ id: 10, updated_at: '2025-03-01' }}>
          <LineChartField source="id" />
        </RecordContextProvider>
      </AdminContext>
    );

    expect(screen.getByDisplayValue('height')).toBeInTheDocument();
  });

  it('wraps long BarChart and ScatterChart labels cleanly and honors hideHeading', () => {
    expect(wrapChartLabel('% de Grasa Jackson & Pollock (3P)', 20)).toEqual([
      '% de Grasa Jackson &',
      'Pollock (3P)',
    ]);
    expect(
      formatAxisTitleForViewport('Eje Y (2 × Mesomorfia − [Endomorfia + Ectomorfia])', 24)
    ).toEqual(['Eje Y (2 × Mesomorfia −', '[Endomorfia +', 'Ectomorfia])']);

    render(
      <BarChart
        hideHeading
        x={['IMC Deseado', 'IMC']}
        y={[22, 24]}
        title="Análisis de IMC"
      />
    );
    expect(screen.queryByRole('heading', { name: 'Análisis de IMC' })).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Análisis de IMC' })).toBeInTheDocument();
  });
});
