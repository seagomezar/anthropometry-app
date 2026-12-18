import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  AdminContext,
  defaultI18nProvider,
  ResourceDefinitionContextProvider,
} from 'react-admin';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NutritionAppMenu } from './NutritionAppMenu';
import { NutritionAppBar } from './NutritionAppLayout';
import { ShellModalsContext } from './ShellModalsContext';
import { TOUR_STORAGE_KEY } from '../Tour/AtelierTour';
import { setFeatureEnabled, resetFeatures } from '../../config/features';

const mockDefinitions = {
  user: { name: 'user', hasList: true },
  measurement: { name: 'measurement', hasList: true },
  nutritionist: { name: 'nutritionist', hasList: true },
  referenced_somatotype: { name: 'referenced_somatotype', hasList: true },
};

const renderMenu = () => {
  return render(
    <AdminContext i18nProvider={defaultI18nProvider}>
      <ResourceDefinitionContextProvider definitions={mockDefinitions}>
        <NutritionAppMenu />
      </ResourceDefinitionContextProvider>
    </AdminContext>
  );
};

describe('NutritionAppMenu & NutritionAppBar', () => {
  beforeEach(() => {
    localStorage.clear();
    resetFeatures();
  });

  it('renders all resource items when all features are enabled', () => {
    renderMenu();

    expect(screen.getByText('Configuración de Módulos')).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('Measurements')).toBeInTheDocument();
    expect(screen.getByText('Nutritionists')).toBeInTheDocument();
    expect(screen.getByText('Referenced somatotypes')).toBeInTheDocument();
  });

  it('hides nutritionist when nutritionist feature is disabled', () => {
    setFeatureEnabled('nutritionist', false);
    renderMenu();

    expect(screen.queryByText('Nutritionists')).not.toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('Measurements')).toBeInTheDocument();
  });

  it('opens the configuration modal when clicking Configuración de Módulos', () => {
    renderMenu();

    const configBtn = screen.getByText('Configuración de Módulos');
    fireEvent.click(configBtn);

    expect(
      screen.getByText('Configuración de Módulos & Funcionalidades')
    ).toBeInTheDocument();
  });

  it('persists atelier_tour_completed when skipping the auto-opened initial tour and exposes mobile profile trigger', async () => {
    render(
      <AdminContext i18nProvider={defaultI18nProvider}>
        <NutritionAppBar />
      </AdminContext>
    );

    // Auto-opened tour appears on mount when localStorage is empty
    const skipBtn = await screen.findByLabelText(/Saltar Tutorial/i);
    fireEvent.click(skipBtn);

    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('true');

    // Mobile profile IconButton is rendered with accessible label
    expect(screen.getByLabelText(/Mi Perfil Profesional/i)).toBeInTheDocument();

    // Language toggle button preserves exact visible text at the start of its accessible name (WCAG 2.5.3 Label in Name)
    const localeBtn = await screen.findByRole('button', { name: /^EN: Cambiar a Español$/i });
    expect(localeBtn).toHaveTextContent('EN');
    expect(localeBtn).toHaveAttribute('type', 'button');

    // Duplicate React-Admin default toolbar/userMenu controls are suppressed to prevent AppBar overflow
    expect(screen.queryByLabelText(/^Refresh$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Profile$/i)).not.toBeInTheDocument();
  });

  it('delegates menu modal triggers to ShellModalsContext when hosted inside NutritionAppLayout', () => {
    const openSettings = vi.fn();
    const openProfile = vi.fn();
    const openTour = vi.fn();

    render(
      <AdminContext i18nProvider={defaultI18nProvider}>
        <ResourceDefinitionContextProvider definitions={mockDefinitions}>
          <ShellModalsContext.Provider value={{ openSettings, openProfile, openTour }}>
            <NutritionAppMenu />
          </ShellModalsContext.Provider>
        </ResourceDefinitionContextProvider>
      </AdminContext>
    );

    fireEvent.click(screen.getByText('Configuración de Módulos'));
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
