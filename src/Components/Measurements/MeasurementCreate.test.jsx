import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AdminContext, RecordContextProvider, ResourceContextProvider } from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { vintageTheme } from '../../theme/vintageTheme';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MeasurementCreate } from './MeasurementCreate';
import { MeasurementEdit } from './MeasurementEdit';
import {
  createMeasurementValidators,
  filterToQuery,
  userToQuery,
} from './MeasurementFormFields';
import { i18nProvider } from '../../Providers/i18nProvider';

const mockMeasurement = {
  id: 1,
  user_id: 1,
  referenced_somatotype_id: 1,
  nutritionist_id: 1,
  control: 101,
  height: 182,
  weight: 78,
  training_period: 'Precompetencia',
  evaluation_date: '2023-05-12',
  notes: 'Evaluación periódica de control',
  plg_triceps: 8,
  plg_bicep: 4,
  prm_arm: 32,
  dm_elbow: 6.8,
  x: 1.2,
  y: 3.4,
};

const renderWithContext = (ui) => {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AdminContext
        dataProvider={{
          getOne: () => Promise.resolve({ data: mockMeasurement }),
          getList: () => Promise.resolve({ data: [], total: 0 }),
          getMany: () => Promise.resolve({ data: [], total: 0 }),
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="measurement">
            <RecordContextProvider value={mockMeasurement}>
              {ui}
            </RecordContextProvider>
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );
};

describe('MeasurementCreate, MeasurementEdit, and Physiological Validators', () => {
  it('renders MeasurementCreate with archival header and categorized sections', async () => {
    const { container } = renderWithContext(<MeasurementCreate />);

    expect(
      await screen.findByText('Nuevo Protocolo de Evaluación ISAK')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección A: Datos Administrativos & Generales')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección B: Pliegues Cutáneos Caliper (mm)')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección C: Perímetros Corporales (cm)')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección D: Diámetros Óseos (cm)')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección E: Marcadores Bioquímicos & Coordenadas')
    ).toBeInTheDocument();

    expect(container.querySelector('input[name="control"]')).toHaveAttribute(
      'inputmode',
      'numeric'
    );
    expect(
      container.querySelector('input[name="fitness_level"]')
    ).toHaveAttribute('inputmode', 'numeric');
    for (const decimalName of [
      'weight',
      'height',
      'plg_triceps',
      'prm_arm',
      'dm_elbow',
      'x',
      'y',
      'glucose',
      'creatinine',
      'triglycerides',
    ]) {
      expect(
        container.querySelector(`input[name="${decimalName}"]`)
      ).toHaveAttribute('inputmode', 'decimal');
    }
  });

  it('renders MeasurementEdit with edit header and form fields', async () => {
    renderWithContext(<MeasurementEdit id={1} />);

    expect(
      await screen.findByText('Edición de Evaluación Antropométrica')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección A: Datos Administrativos & Generales')
    ).toBeInTheDocument();
  });

  it('enforces physiological bounds and catches meter-scale height inputs like 1.75', () => {
    const validators = createMeasurementValidators((key, opts) =>
      i18nProvider.translate(key, opts)
    );

    // Blank optional values pass cleanly
    expect(validators.weight(null)).toBeUndefined();
    expect(validators.height('')).toBeUndefined();
    expect(validators.skinfold(undefined)).toBeUndefined();

    // Weight: 10–350 kg
    expect(validators.weight(9.9)).toMatch(/10 y 350 kg/i);
    expect(validators.weight(351)).toMatch(/10 y 350 kg/i);
    expect(validators.weight(75)).toBeUndefined();

    // Height: 50–260 cm with explicit meter warning for e.g. 1.75
    expect(validators.height(1.75)).toMatch(/centímetros.*metros/i);
    expect(validators.height(45)).toMatch(/50 y 260 cm/i);
    expect(validators.height(265)).toMatch(/50 y 260 cm/i);
    expect(validators.height(175)).toBeUndefined();

    // Skinfolds: 0–100 mm
    expect(validators.skinfold(-1)).toMatch(/0 y 100 mm/i);
    expect(validators.skinfold(105)).toMatch(/0 y 100 mm/i);
    expect(validators.skinfold(12.5)).toBeUndefined();

    // Perimeters: 5–250 cm
    expect(validators.perimeter(4)).toMatch(/5 y 250 cm/i);
    expect(validators.perimeter(260)).toMatch(/5 y 250 cm/i);
    expect(validators.perimeter(80)).toBeUndefined();

    // Diameters: 1–60 cm
    expect(validators.diameter(0.5)).toMatch(/1 y 60 cm/i);
    expect(validators.diameter(65)).toMatch(/1 y 60 cm/i);
    expect(validators.diameter(7.2)).toBeUndefined();

    // Fitness level: >= 0
    expect(validators.fitnessLevel(-1)).toMatch(/mayor o igual a 0/i);
    expect(validators.fitnessLevel(0)).toBeUndefined();
    expect(validators.fitnessLevel(3)).toBeUndefined();

    // AutocompleteInput case-insensitive _ilike filter helpers
    expect(filterToQuery('Natación')).toEqual({ 'sport@_ilike': 'Natación' });
    expect(filterToQuery('')).toEqual({});
    expect(userToQuery('Mateo')).toEqual({ 'firstname@_ilike': 'Mateo' });
    expect(userToQuery('')).toEqual({});
  });
});
