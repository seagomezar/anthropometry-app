import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterModal } from './RegisterModal';
import authProvider from '../../Providers/authProvider';

vi.mock('react-admin', () => ({
  useTranslate: () => (key, options) => (options && options._ ? options._ : key),
}));

describe('RegisterModal Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates weak password and mismatched confirmation before calling registerNutritionist', async () => {
    const regSpy = vi.spyOn(authProvider, 'registerNutritionist');

    render(<RegisterModal open={true} onClose={vi.fn()} onRegistered={vi.fn()} />);

    expect(
      screen.getByRole('dialog', { name: /Crear Cuenta Profesional Gratis/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nombre\(s\)/i), { target: { value: 'Andrés' } });
    fireEvent.change(screen.getByLabelText(/Apellido\(s\)/i), { target: { value: 'Salazar' } });
    fireEvent.change(screen.getByLabelText(/Correo Electrónico Profesional/i), {
      target: { value: 'andres@clinica.co' },
    });

    // Weak password
    fireEvent.change(screen.getByLabelText(/^Crear Contraseña/i), {
      target: { value: '12345' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: '12345' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Crear Cuenta y Entrar/i }));
    expect(screen.getByText(/al menos 8 caracteres/i)).toBeInTheDocument();
    expect(regSpy).not.toHaveBeenCalled();

    // Strong password with mismatched confirm
    fireEvent.change(screen.getByLabelText(/^Crear Contraseña/i), {
      target: { value: 'AndresStrong2026!' },
    });
    expect(screen.getByText(/Excelente|Fuerte/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: 'Different2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Crear Cuenta y Entrar/i }));
    expect(screen.getAllByText(/no coincide/i).length).toBeGreaterThan(0);
    expect(regSpy).not.toHaveBeenCalled();
  });

  it('submits specialist details & letterhead fields and invokes onRegistered', async () => {
    const onClose = vi.fn();
    const onRegistered = vi.fn();
    const regSpy = vi.spyOn(authProvider, 'registerNutritionist').mockResolvedValue({
      user: { id: 15, firstname: 'Camila', lastname: 'Rojas', email: 'camila@deporte.co' },
    });

    render(<RegisterModal open={true} onClose={onClose} onRegistered={onRegistered} />);

    fireEvent.change(screen.getByLabelText(/Nombre\(s\)/i), { target: { value: 'Camila' } });
    fireEvent.change(screen.getByLabelText(/Apellido\(s\)/i), { target: { value: 'Rojas' } });
    fireEvent.change(screen.getByLabelText(/Correo Electrónico Profesional/i), {
      target: { value: 'camila@deporte.co' },
    });
    fireEvent.change(screen.getByLabelText(/Teléfono \/ WhatsApp/i), {
      target: { value: '+57 310 222 4455' },
    });
    fireEvent.change(screen.getByLabelText(/Dirección de Consultorio/i), {
      target: { value: 'Calle 5 # 30-10, Cali' },
    });
    fireEvent.change(screen.getByLabelText(/Consultorio \/ Clínica \/ Club/i), {
      target: { value: 'Centro Olímpico Cali' },
    });
    fireEvent.change(screen.getByLabelText(/Registro \/ Tarjeta Profesional/i), {
      target: { value: 'TP-77123' },
    });
    fireEvent.change(screen.getByLabelText(/^Crear Contraseña/i), {
      target: { value: 'CamilaStrong2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: 'CamilaStrong2026!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Crear Cuenta y Entrar/i }));

    await waitFor(() => {
      expect(regSpy).toHaveBeenCalledWith({
        firstname: 'Camila',
        lastname: 'Rojas',
        email: 'camila@deporte.co',
        phone: '+57 310 222 4455',
        address: 'Calle 5 # 30-10, Cali',
        clinic_name: 'Centro Olímpico Cali',
        professional_license: 'TP-77123',
        isak_certification: undefined,
        password: 'CamilaStrong2026!',
      });
      expect(onRegistered).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('displays user-friendly conflict error when email is already registered', async () => {
    vi.spyOn(authProvider, 'registerNutritionist').mockRejectedValue(
      new Error('auth.email_already_registered')
    );

    render(<RegisterModal open={true} onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Nombre\(s\)/i), { target: { value: 'Camila' } });
    fireEvent.change(screen.getByLabelText(/Apellido\(s\)/i), { target: { value: 'Rojas' } });
    fireEvent.change(screen.getByLabelText(/Correo Electrónico Profesional/i), {
      target: { value: 'duplicado@deporte.co' },
    });
    fireEvent.change(screen.getByLabelText(/^Crear Contraseña/i), {
      target: { value: 'CamilaStrong2026!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: 'CamilaStrong2026!' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Crear Cuenta y Entrar/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Ya existe una cuenta registrada con este correo electrónico/i)
      ).toBeInTheDocument();
    });
  });
});
