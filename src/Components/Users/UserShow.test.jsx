import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import { AdminContext, RecordContextProvider, ResourceContextProvider } from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { UserShow } from './UserShow';
import { i18nProvider } from '../../Providers/i18nProvider';
import { vintageTheme } from '../../theme/vintageTheme';
import { resetFeatures, setFeatureEnabled } from '../../config/features';

const renderUserShow = (record) =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AdminContext
        dataProvider={{
          getOne: () => Promise.resolve({ data: record }),
          getList: () => Promise.resolve({ data: [], total: 0 }),
          getManyReference: () => Promise.resolve({ data: [], total: 0 }),
          getMany: () => Promise.resolve({ data: [] }),
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="user">
            <RecordContextProvider value={record}>
              <UserShow id={record.id} />
            </RecordContextProvider>
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );

describe('UserShow — Athletic Profile & Default Targets (BUG-009 / BUG-010 / BUG-011)', () => {
  beforeEach(() => {
    resetFeatures();
    setFeatureEnabled('measurement', false);
    setFeatureEnabled('results_analytics', false);
    setFeatureEnabled('nutritionist', false);
  });

  it('displays sport discipline and default fat %, BMI, and weight targets on patient dossier', async () => {
    renderUserShow({
      id: 317,
      firstname: 'Mateo',
      lastname: 'Vargas',
      email: 'mateo@ejemplo.com',
      phone: '+57 300 111 2233',
      address: 'Medellín',
      birthday: '1998-04-12',
      gender: true,
      sport_discipline: 'Ciclismo de Ruta',
      default_target_fat_pct: 8.5,
      default_target_imc: 21.5,
      default_target_weight: 66.5,
    });

    expect(
      await screen.findByText(/Perfil Deportivo & Metas Antropométricas/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('user-show-sport-discipline')).toHaveTextContent(
      'Ciclismo de Ruta'
    );
    expect(screen.getByTestId('user-show-target-fat')).toHaveTextContent('8.5 %');
    expect(screen.getByTestId('user-show-target-imc')).toHaveTextContent('21.5 kg/m²');
    expect(screen.getByTestId('user-show-target-weight')).toHaveTextContent('66.5 kg');
  });

  it('renders graceful dash fallbacks when athletic profile and default targets are unset', async () => {
    renderUserShow({
      id: 318,
      firstname: 'Sofía',
      lastname: 'Díaz',
      email: 'sofia@ejemplo.com',
      gender: false,
      sport_discipline: '',
      default_target_fat_pct: null,
      default_target_imc: null,
      default_target_weight: null,
    });

    expect(
      await screen.findByText(/Perfil Deportivo & Metas Antropométricas/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('user-show-sport-discipline')).toHaveTextContent('—');
    expect(screen.getByTestId('user-show-target-fat')).toHaveTextContent('—');
    expect(screen.getByTestId('user-show-target-imc')).toHaveTextContent('—');
    expect(screen.getByTestId('user-show-target-weight')).toHaveTextContent('—');
  });
});
