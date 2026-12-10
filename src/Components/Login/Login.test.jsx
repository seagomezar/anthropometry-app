import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LoginPage from './Login';

const mockLogin = vi.fn();
const mockNotify = vi.fn();

vi.mock('react-admin', () => ({
  useLogin: () => mockLogin,
  useNotify: () => mockNotify,
  useTranslate: () => (key, options) => (options && options._ ? options._ : key),
}));

describe('LoginPage Component', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockNotify.mockReset();
  });

  it('resets loading state in .finally() after a resolved login promise', async () => {
    let resolveLogin;
    mockLogin.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );

    render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText(/usuario@ejemplo.com/i), {
      target: { value: 'wilravec18@gmail.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/••••/), {
      target: { value: 'WilsonRave2026!' },
    });

    const submitBtn = screen.getByRole('button', { name: /Entrar al Atelier/i });
    fireEvent.click(submitBtn);

    expect(screen.getByRole('button', { name: /Autenticando/i })).toBeDisabled();

    resolveLogin({ redirectTo: '/' });

    await waitFor(() => {
      const resetBtn = screen.getByRole('button', { name: /Entrar al Atelier/i });
      expect(resetBtn).not.toBeDisabled();
    });
  });

  it('displays error feedback and resets loading when login rejects', async () => {
    mockLogin.mockRejectedValueOnce(new Error('auth.invalid_credentials'));

    render(<LoginPage />);

    fireEvent.change(screen.getByPlaceholderText(/usuario@ejemplo.com/i), {
      target: { value: 'wrong@clinic.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/••••/), {
      target: { value: 'WrongPass' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Entrar al Atelier/i }));

    await waitFor(() => {
      expect(screen.getByText(/Las credenciales ingresadas son inválidas/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Entrar al Atelier/i })).not.toBeDisabled();
    });

    const userInput = screen.getByLabelText(/Correo Electrónico o Usuario/i);
    const pwdInput = screen.getByLabelText(/^Contraseña$/i);
    expect(userInput).toHaveAttribute('aria-invalid', 'true');
    expect(userInput).toHaveAttribute('aria-describedby');

    // Typing clears the error state immediately
    fireEvent.change(userInput, { target: { value: 'valid@clinic.com' } });
    expect(userInput).not.toHaveAttribute('aria-invalid');
    expect(pwdInput).not.toHaveAttribute('aria-invalid');
  });

  it('associates labels via htmlFor/id and sets autofill, text-correction, and button type attributes', () => {
    render(<LoginPage />);

    const userInput = screen.getByLabelText(/Correo Electrónico o Usuario/i);
    const pwdInput = screen.getByLabelText(/^Contraseña$/i);

    expect(userInput).toHaveAttribute('name', 'username');
    expect(userInput).toHaveAttribute('autocomplete', 'username');
    expect(userInput).toBeRequired();
    expect(userInput).toHaveAttribute('spellcheck', 'false');
    expect(userInput).toHaveAttribute('autocapitalize', 'none');
    expect(userInput).toHaveAttribute('autocorrect', 'off');
    expect(userInput).toHaveAttribute('enterkeyhint', 'next');

    expect(pwdInput).toHaveAttribute('name', 'password');
    expect(pwdInput).toHaveAttribute('autocomplete', 'current-password');
    expect(pwdInput).toBeRequired();
    expect(pwdInput).toHaveAttribute('enterkeyhint', 'done');

    const togglePwdBtn = screen.getByRole('button', { name: /Mostrar contraseña/i });
    const forgotBtn = screen.getByRole('button', { name: /¿Olvidó su contraseña\?/i });
    expect(togglePwdBtn).toHaveAttribute('type', 'button');
    expect(togglePwdBtn).not.toHaveAttribute('aria-pressed');
    expect(forgotBtn).toHaveAttribute('type', 'button');
  });
});
