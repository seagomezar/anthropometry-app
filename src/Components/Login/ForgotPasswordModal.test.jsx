import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import authProvider from '../../Providers/authProvider';

vi.mock('react-admin', () => ({
  useTranslate: () => (key, options) => (options && options._ ? options._ : key),
}));

describe('ForgotPasswordModal Component', () => {
  it('renders honest assistance modal when open with accessible dialog title and email hints', () => {
    render(<ForgotPasswordModal open={true} onClose={vi.fn()} />);
    expect(
      screen.getByRole('dialog', { name: /Asistencia para Acceso/i })
    ).toBeInTheDocument();

    const emailInput = screen.getByPlaceholderText(/especialista@anthropometry.com/i);
    expect(emailInput).toHaveAttribute('name', 'email');
    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('autocomplete', 'email');
    expect(emailInput).toHaveAttribute('inputmode', 'email');
    expect(emailInput).toHaveAttribute('spellcheck', 'false');
    expect(emailInput).toHaveAttribute('enterkeyhint', 'send');
    expect(screen.getByRole('button', { name: /Cancelar/i })).toHaveAttribute('type', 'button');
  });

  it('submits email without account enumeration and displays honest Clinic Administrator reset guidance', async () => {
    const spy = vi.spyOn(authProvider, 'requestPasswordAssistance').mockResolvedValue({
      status: 'manual_assistance_required',
      email: 'carolina.gomez@anthropometry.com',
    });

    render(<ForgotPasswordModal open={true} onClose={vi.fn()} />);

    const emailInput = screen.getByPlaceholderText(/especialista@anthropometry.com/i);
    fireEvent.change(emailInput, { target: { value: 'carolina.gomez@anthropometry.com' } });

    const submitBtn = screen.getByRole('button', { name: /Solicitar Asistencia/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('carolina.gomez@anthropometry.com');
      expect(
        screen.getByText(/Solicite el Restablecimiento al Administrador/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/no envía enlaces ni notificaciones automáticas/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Administración de la Clínica/i)).toBeInTheDocument();
    });
  });
});
