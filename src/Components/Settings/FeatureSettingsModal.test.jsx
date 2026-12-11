import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminContext } from 'react-admin';
import { FeatureSettingsModal } from './FeatureSettingsModal';
import { i18nProvider } from '../../Providers/i18nProvider';
import { resetFeatures, isFeatureEnabled } from '../../config/features';

describe('FeatureSettingsModal', () => {
  beforeEach(() => {
    resetFeatures();
  });

  it('renders localized toggle aria-labels and toggles modules cleanly', () => {
    render(
      <AdminContext i18nProvider={i18nProvider}>
        <FeatureSettingsModal open={true} onClose={vi.fn()} />
      </AdminContext>
    );

    expect(
      screen.getByRole('dialog', {
        name: /Configuración de Módulos & Funcionalidades/i,
      })
    ).toBeInTheDocument();

    const toggle = screen.getByLabelText('Alternar Expediente de Pacientes');
    expect(toggle).toHaveAttribute('role', 'switch');
    expect(toggle).toHaveAttribute('aria-describedby');
    expect(document.querySelector(`label[for="${toggle.id}"]`)).not.toBeNull();
    expect(toggle).toBeChecked();

    fireEvent.click(toggle);
    expect(isFeatureEnabled('user')).toBe(false);

    const voiceToggle = screen.getByLabelText('Alternar Asistente de Voz (Gemma 4)');
    expect(voiceToggle).toBeChecked();
    fireEvent.click(voiceToggle);
    expect(isFeatureEnabled('voice_assistant')).toBe(false);
  });
});
