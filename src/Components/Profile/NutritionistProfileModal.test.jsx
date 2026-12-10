import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NutritionistProfileModal } from './NutritionistProfileModal';
import authProvider from '../../Providers/authProvider';

let mockPermissionsState = { role: 'nutritionist', nutritionistId: 2 };
let mockIdentityState = { id: 2, fullName: 'Dra. Carolina Gomez' };
const mockNotify = vi.fn();

vi.mock('react-admin', () => ({
  useTranslate: () => (key, options) => (options && options._ ? options._ : key),
  usePermissions: () => ({ permissions: mockPermissionsState }),
  useGetIdentity: () => ({ data: mockIdentityState }),
  useNotify: () => mockNotify,
}));

describe('NutritionistProfileModal Component', () => {
  beforeEach(() => {
    mockPermissionsState = { role: 'nutritionist', nutritionistId: 2 };
    mockIdentityState = { id: 2, fullName: 'Dra. Carolina Gomez' };
    mockNotify.mockReset();

    vi.spyOn(authProvider, 'getNutritionistProfile').mockResolvedValue({
      id: 2,
      firstname: 'Carolina',
      lastname: 'Gomez',
      email: 'carolina.gomez@anthropometry.com',
      phone: '+573104567890',
      address: 'Medellín, El Poblado',
      users_aggregate: { aggregate: { count: 1 } },
    });
  });

  it('renders profile title, specialist ID, and contact fields without Grid DOM warnings', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error');
    render(<NutritionistProfileModal open={true} onClose={vi.fn()} />);

    expect(
      screen.getByRole('dialog', { name: /Mi Perfil Profesional/i })
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByDisplayValue('Carolina')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Gomez')).toBeInTheDocument();
      expect(screen.getByDisplayValue('carolina.gomez@anthropometry.com')).toBeInTheDocument();
      expect(screen.getByText('#2')).toBeInTheDocument();
    });

    expect(screen.getByLabelText('Nombre')).toHaveAttribute('autocomplete', 'given-name');
    expect(screen.getByLabelText('Apellido')).toHaveAttribute('autocomplete', 'family-name');
    const phoneInput = screen.getByLabelText(/Teléfono \/ WhatsApp/i);
    expect(phoneInput).toHaveAttribute('type', 'tel');
    expect(phoneInput).toHaveAttribute('autocomplete', 'tel');
    expect(phoneInput).toHaveAttribute('inputmode', 'tel');
    expect(screen.getByLabelText(/Dirección de Consultorio/i)).toHaveAttribute(
      'autocomplete',
      'street-address'
    );
    expect(screen.getByLabelText('Contraseña Actual')).toHaveAttribute(
      'autocomplete',
      'current-password'
    );
    expect(screen.getByLabelText('Nueva Contraseña')).toHaveAttribute(
      'autocomplete',
      'new-password'
    );
    expect(screen.getByLabelText('Confirmar Nueva Contraseña')).toHaveAttribute(
      'autocomplete',
      'new-password'
    );
    expect(
      screen.getAllByRole('button', { name: /^Cerrar$/i }).every(
        (btn) => btn.getAttribute('type') === 'button'
      )
    ).toBe(true);

    const domWarnings = consoleErrorSpy.mock.calls.filter(([msg]) =>
      String(msg).includes('React does not recognize')
    );
    expect(domWarnings).toHaveLength(0);
    consoleErrorSpy.mockRestore();
  });

  it('allows updating phone and address without entering currentPassword', async () => {
    const updateSpy = vi
      .spyOn(authProvider, 'updateNutritionistProfile')
      .mockResolvedValue({
        id: 2,
        firstname: 'Carolina',
        lastname: 'Gomez',
        phone: '+57 300 555 0199',
        address: 'Consultorio 404 Laureles',
      });

    render(<NutritionistProfileModal open={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Carolina')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Teléfono \/ WhatsApp/i), {
      target: { value: '+57 300 555 0199' },
    });
    fireEvent.change(screen.getByLabelText(/Dirección de Consultorio/i), {
      target: { value: 'Consultorio 404 Laureles' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 2,
          phone: '+57 300 555 0199',
          address: 'Consultorio 404 Laureles',
          currentPassword: undefined,
          newPassword: undefined,
        })
      );
      expect(screen.getByText(/Perfil actualizado exitosamente/i)).toBeInTheDocument();
    });
  });

  it('validates password mismatch and requires currentPassword when newPassword is provided', async () => {
    render(<NutritionistProfileModal open={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Carolina')).toBeInTheDocument();
    });

    const newPwdInput = screen.getByLabelText('Nueva Contraseña');
    const confirmPwdInput = screen.getByLabelText('Confirmar Nueva Contraseña');

    fireEvent.change(newPwdInput, { target: { value: 'NewPassword2026!' } });
    fireEvent.change(confirmPwdInput, { target: { value: 'MismatchPassword!' } });

    const saveBtn = screen.getByRole('button', { name: /Guardar Cambios/i });
    fireEvent.click(saveBtn);

    expect(screen.getAllByText(/Las contraseñas.*no coinciden/i).length).toBeGreaterThan(0);

    // Matching new passwords without currentPassword must prompt for currentPassword
    fireEvent.change(confirmPwdInput, { target: { value: 'NewPassword2026!' } });
    fireEvent.click(saveBtn);

    expect(screen.getByText(/contraseña actual/i, { selector: '.MuiAlert-message' })).toBeInTheDocument();
  });

  it('disables editable inputs and shows honest environment notice for super-admin', async () => {
    mockPermissionsState = { role: 'admin' };
    mockIdentityState = { id: 'super-admin', fullName: 'Super Administrador' };

    render(<NutritionistProfileModal open={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('#super-admin')).toBeInTheDocument();
    });

    expect(
      screen.getByText(/configuración de entorno del servidor/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toBeDisabled();
    expect(screen.getByLabelText(/Teléfono \/ WhatsApp/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeDisabled();
  });
});
