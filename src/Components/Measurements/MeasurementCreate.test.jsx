import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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
import { parseDeterministicTranscript } from './VoiceAssistant/deterministicVoiceParser';
import { buildGemmaAudioPrompt } from './VoiceAssistant/gemmaPromptBuilder';
import { UserCreate } from '../Users/UserCreate';
import { UserEdit } from '../Users/UserEdit';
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

const renderWithContext = (ui, resource = 'measurement', record = mockMeasurement) => {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AdminContext
        dataProvider={{
          getOne: () => Promise.resolve({ data: record }),
          getList: () => Promise.resolve({ data: [], total: 0 }),
          getMany: () => Promise.resolve({ data: [], total: 0 }),
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value={resource}>
            <RecordContextProvider value={record}>
              {ui}
            </RecordContextProvider>
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );
};

describe('MeasurementCreate, MeasurementEdit, ISAK Level 2, Clinical Targets & Voice Schema', () => {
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
      'target_fat_pct',
      'target_imc',
      'target_weight',
    ]) {
      expect(
        container.querySelector(`input[name="${decimalName}"]`)
      ).toHaveAttribute('inputmode', 'decimal');
    }
  });

  it('toggles ISAK Level 1 vs Level 2 Kerr fields and applies Personalized Clinical Target presets', async () => {
    const { container } = renderWithContext(<MeasurementCreate />);

    await screen.findByText('Protocolo Cineantropométrico ISAK');

    // Level 1 is active by default, hiding the 5 Kerr Level 2 inputs
    expect(container.querySelector('input[name="height_sitting"]')).toBeNull();
    expect(container.querySelector('input[name="prm_head"]')).toBeNull();

    // Activate ISAK Level 2 -> reveals all 5 Deborah Kerr (1988) inputs
    fireEvent.click(screen.getByTestId('isak-level2-btn'));
    await waitFor(() => {
      expect(container.querySelector('input[name="height_sitting"]')).not.toBeNull();
    });
    expect(container.querySelector('input[name="prm_head"]')).not.toBeNull();
    expect(container.querySelector('input[name="prm_forearm"]')).not.toBeNull();
    expect(container.querySelector('input[name="dm_biacromial"]')).not.toBeNull();
    expect(container.querySelector('input[name="dm_biiliocristal"]')).not.toBeNull();

    // Apply "Alto Rendimiento / Definición" preset -> populates target_fat_pct (9) and target_imc (22.5)
    fireEvent.click(screen.getByTestId('target-preset-high_performance'));
    await waitFor(() => {
      expect(container.querySelector('input[name="target_fat_pct"]')).toHaveValue(9);
      expect(container.querySelector('input[name="target_imc"]')).toHaveValue(22.5);
    });

    // Apply "Salud Clínica" preset -> updates target_fat_pct (18) and target_imc (21.5)
    fireEvent.click(screen.getByTestId('target-preset-clinical_health'));
    await waitFor(() => {
      expect(container.querySelector('input[name="target_fat_pct"]')).toHaveValue(18);
      expect(container.querySelector('input[name="target_imc"]')).toHaveValue(21.5);
    });
  });

  it('renders MeasurementEdit with edit header and form fields', async () => {
    renderWithContext(<MeasurementEdit id={1} />);

    expect(
      await screen.findByText('Edición de Evaluación Antropométrica')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Sección A: Datos Administrativos & Generales')
    ).toBeInTheDocument();
    // Localized thyroid label instead of raw "T3_T4"
    expect(screen.getByLabelText(/T3 \/ T4 Tiroides/i)).toBeInTheDocument();
  });

  it('renders sport_discipline and default target fields in UserCreate and UserEdit', async () => {
    const { container: createContainer, unmount } = renderWithContext(
      <UserCreate />,
      'user',
      {}
    );
    expect(
      await screen.findByText(
        'Perfil Deportivo & Metas Antropométricas por Defecto (Opcional)'
      )
    ).toBeInTheDocument();
    expect(createContainer.querySelector('input[name="sport_discipline"]')).not.toBeNull();
    expect(createContainer.querySelector('input[name="default_target_fat_pct"]')).not.toBeNull();
    expect(createContainer.querySelector('input[name="default_target_imc"]')).not.toBeNull();
    expect(createContainer.querySelector('input[name="default_target_weight"]')).not.toBeNull();
    unmount();

    const mockUserRecord = {
      id: 5,
      firstname: 'Sofía',
      lastname: 'Castellanos',
      email: 'sofia@atelier.com',
      gender: false,
      sport_discipline: 'Natación 100m',
      default_target_fat_pct: 14.5,
    };
    const { container: editContainer } = renderWithContext(
      <UserEdit id={5} />,
      'user',
      mockUserRecord
    );
    await waitFor(() => {
      expect(editContainer.querySelector('input[name="sport_discipline"]')).toHaveValue(
        'Natación 100m'
      );
    });
  });

  it('enforces physiological bounds for Level 1, Level 2 Kerr, and personalized target fields', () => {
    const validators = createMeasurementValidators((key, opts) =>
      i18nProvider.translate(key, opts)
    );

    expect(validators.weight(null)).toBeUndefined();
    expect(validators.height('')).toBeUndefined();
    expect(validators.skinfold(undefined)).toBeUndefined();

    expect(validators.weight(9.9)).toMatch(/10 y 350 kg/i);
    expect(validators.weight(351)).toMatch(/10 y 350 kg/i);
    expect(validators.weight(75)).toBeUndefined();

    expect(validators.height(1.75)).toMatch(/centímetros.*metros/i);
    expect(validators.height(45)).toMatch(/50 y 260 cm/i);
    expect(validators.height(265)).toMatch(/50 y 260 cm/i);
    expect(validators.height(175)).toBeUndefined();

    expect(validators.skinfold(-1)).toMatch(/0 y 100 mm/i);
    expect(validators.skinfold(105)).toMatch(/0 y 100 mm/i);
    expect(validators.skinfold(12.5)).toBeUndefined();

    expect(validators.perimeter(4)).toMatch(/5 y 250 cm/i);
    expect(validators.perimeter(260)).toMatch(/5 y 250 cm/i);
    expect(validators.perimeter(80)).toBeUndefined();

    expect(validators.diameter(0.5)).toMatch(/1 y 60 cm/i);
    expect(validators.diameter(65)).toMatch(/1 y 60 cm/i);
    expect(validators.diameter(7.2)).toBeUndefined();

    expect(validators.fitnessLevel(-1)).toMatch(/mayor o igual a 0/i);
    expect(validators.fitnessLevel(0)).toBeUndefined();
    expect(validators.fitnessLevel(3)).toBeUndefined();

    // Level 2 Kerr & Clinical Target physiological validators
    expect(validators.sittingHeight(35)).toMatch(/40 y 160 cm/i);
    expect(validators.sittingHeight(92.4)).toBeUndefined();
    expect(validators.headPerimeter(25)).toMatch(/30 y 75 cm/i);
    expect(validators.headPerimeter(56.5)).toBeUndefined();
    expect(validators.forearmPerimeter(8)).toMatch(/10 y 60 cm/i);
    expect(validators.forearmPerimeter(27.5)).toBeUndefined();
    expect(validators.trunkBreadth(10)).toMatch(/15 y 65 cm/i);
    expect(validators.trunkBreadth(40.2)).toBeUndefined();
    expect(validators.targetFatPct(2)).toMatch(/3 y 45/i);
    expect(validators.targetFatPct(10.5)).toBeUndefined();
    expect(validators.targetImc(12)).toMatch(/15 y 40/i);
    expect(validators.targetImc(22.0)).toBeUndefined();
    expect(validators.targetWeight(15)).toMatch(/20 y 250/i);
    expect(validators.targetWeight(72.0)).toBeUndefined();

    expect(filterToQuery('Natación')).toEqual({ 'sport@_ilike': 'Natación' });
    expect(filterToQuery('')).toEqual({});
    expect(userToQuery('Mateo')).toEqual({ 'firstname@_ilike': 'Mateo' });
    expect(userToQuery('')).toEqual({});
  });

  it('parses Spanish and English voice dictation for ISAK Level 2 Kerr fields and personalized targets', () => {
    const esVoice = parseDeterministicTranscript(
      'talla sentado 92.4, perímetro cefálico 56.5, antebrazo 27.8, biacromial 40.5, biiliocrestal 28.2, grasa objetivo 9.5, peso objetivo 73.2'
    );
    expect(esVoice.updates).toEqual([
      { field: 'height_sitting', value: 92.4 },
      { field: 'prm_head', value: 56.5 },
      { field: 'prm_forearm', value: 27.8 },
      { field: 'dm_biacromial', value: 40.5 },
      { field: 'dm_biiliocristal', value: 28.2 },
      { field: 'target_fat_pct', value: 9.5 },
      { field: 'target_weight', value: 73.2 },
    ]);

    const enVoice = parseDeterministicTranscript(
      'sitting height 91.0, head perimeter 55.8, forearm 26.5, biacromial 39.4, biiliocristal 27.9, target fat 12.0, target weight 68.5'
    );
    expect(enVoice.updates).toEqual([
      { field: 'height_sitting', value: 91 },
      { field: 'prm_head', value: 55.8 },
      { field: 'prm_forearm', value: 26.5 },
      { field: 'dm_biacromial', value: 39.4 },
      { field: 'dm_biiliocristal', value: 27.9 },
      { field: 'target_fat_pct', value: 12 },
      { field: 'target_weight', value: 68.5 },
    ]);

    const gemmaPrompt = buildGemmaAudioPrompt({ locale: 'es', isNutritionist: true });
    expect(gemmaPrompt).toContain('height_sitting');
    expect(gemmaPrompt).toContain('prm_head');
    expect(gemmaPrompt).toContain('target_fat_pct');
  });
});
