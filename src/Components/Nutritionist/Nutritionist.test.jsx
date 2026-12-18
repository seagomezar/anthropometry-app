import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import {
  AdminContext,
  ResourceContextProvider,
  ShowContextProvider,
} from 'react-admin';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { NutritionistCreate } from './NutritionistCreate';
import { NutritionistEdit } from './NutritionistEdit';
import { NutritionistList } from './NutritionistList';
import { NutritionistShowLayout } from './NutritionistShow';
import { i18nProvider } from '../../Providers/i18nProvider';
import { verifyPassword } from '../../Utils/cryptoUtils';
import { customBuildVariables, formatLikeWildcard } from '../../Providers/dataProvider';

const theme = createTheme();
const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
};

describe('Nutritionist CRUD Module & DataProvider Wildcard Formatting', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('NutritionistCreate hashes password with PBKDF2 in transform and emits zero React DOM warnings', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error');
    const createMock = vi.fn(async (_resource, params) => ({
      data: { id: 10, ...params.data },
    }));

    render(
      <MemoryRouter initialEntries={['/nutritionist/create']} future={routerFuture}>
        <AdminContext dataProvider={{ create: createMock }} i18nProvider={i18nProvider}>
          <ThemeProvider theme={theme}>
            <ResourceContextProvider value="nutritionist">
              <Routes>
                <Route path="/nutritionist/create" element={<NutritionistCreate />} />
                <Route path="/nutritionist/*" element={<div>Saved</div>} />
              </Routes>
            </ResourceContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Nombre/i), {
      target: { value: 'Andrés' },
    });
    expect(screen.getByLabelText(/Nombre/i)).toHaveAttribute('autocomplete', 'given-name');
    expect(screen.getByLabelText(/Apellido/i)).toHaveAttribute('autocomplete', 'family-name');
    expect(screen.getByLabelText(/Correo Electrónico/i)).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText(/Correo Electrónico/i)).toHaveAttribute('inputmode', 'email');
    expect(screen.getByLabelText(/Teléfono/i)).toHaveAttribute('type', 'tel');
    expect(screen.getByLabelText(/Teléfono/i)).toHaveAttribute('autocomplete', 'tel');
    expect(screen.getByLabelText(/Teléfono/i)).toHaveAttribute('inputmode', 'tel');
    expect(screen.getByLabelText(/Dirección/i)).toHaveAttribute('autocomplete', 'street-address');
    expect(screen.getByLabelText(/Contraseña Inicial/i)).toHaveAttribute('autocomplete', 'new-password');
    fireEvent.change(screen.getByLabelText(/Apellido/i), {
      target: { value: 'Pérez' },
    });
    fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), {
      target: { value: 'andres.perez@atelier.com' },
    });
    fireEvent.change(screen.getByLabelText(/Contraseña Inicial/i), {
      target: { value: 'InitialSecret2026!' },
    });

    const saveBtn = screen.getByRole('button', { name: /Guardar|Save/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(createMock).toHaveBeenCalledTimes(1);
    });

    const submittedData = createMock.mock.calls[0][1].data;
    expect(submittedData.password).not.toBe('InitialSecret2026!');
    expect(submittedData.password).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await verifyPassword('InitialSecret2026!', submittedData.password)).toBe(true);

    const domWarnings = consoleErrorSpy.mock.calls.filter(([msg]) =>
      String(msg).includes('React does not recognize')
    );
    expect(domWarnings).toHaveLength(0);
    consoleErrorSpy.mockRestore();
  });

  it('NutritionistEdit validates password match, hashes new_password into password, and strips transient fields', async () => {
    const existingRecord = {
      id: 5,
      firstname: 'Laura',
      lastname: 'Gómez',
      email: 'laura@atelier.com',
      phone: '3101234567',
      address: 'Calle 100',
    };

    const updateMock = vi.fn(async (_resource, params) => ({
      data: { ...existingRecord, ...params.data },
    }));

    render(
      <MemoryRouter initialEntries={['/nutritionist/5']} future={routerFuture}>
        <AdminContext
          dataProvider={{
            getOne: vi.fn(async () => ({ data: existingRecord })),
            update: updateMock,
          }}
          i18nProvider={i18nProvider}
        >
          <ThemeProvider theme={theme}>
            <ResourceContextProvider value="nutritionist">
              <Routes>
                <Route path="/nutritionist/:id" element={<NutritionistEdit id={5} />} />
                <Route path="/nutritionist" element={<div>List</div>} />
              </Routes>
            </ResourceContextProvider>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue('Laura')).toBeInTheDocument();

    const newPwdInput = screen.getByLabelText(/^Nueva Contraseña/i);
    const confirmPwdInput = screen.getByLabelText(/Confirmar Nueva Contraseña/i);
    const saveBtn = screen.getByRole('button', { name: /Guardar|Save/i });

    // Mismatched passwords must block update
    fireEvent.change(newPwdInput, { target: { value: 'ResetSecret2026!' } });
    fireEvent.change(confirmPwdInput, { target: { value: 'DifferentPass!' } });
    fireEvent.click(saveBtn);

    expect(await screen.findByText(/Las contraseñas nuevas no coinciden/i)).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();

    // Matching passwords must hash into `password` and strip `new_password` / `confirm_password`
    fireEvent.change(confirmPwdInput, { target: { value: 'ResetSecret2026!' } });
    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledTimes(1);
    });

    const updatedPayload = updateMock.mock.calls[0][1].data;
    expect(updatedPayload).not.toHaveProperty('new_password');
    expect(updatedPayload).not.toHaveProperty('confirm_password');
    expect(updatedPayload.password).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await verifyPassword('ResetSecret2026!', updatedPayload.password)).toBe(true);
  });

  it('NutritionistList renders localized search input bound to firstname@_ilike and dataProvider wraps % wildcards cleanly', async () => {
    render(
      <AdminContext
        dataProvider={{
          getList: async () => ({
            data: [
              {
                id: 1,
                firstname: 'Laura',
                lastname: 'Gómez',
                email: 'laura@atelier.com',
                phone: '3109988776',
                address: 'Calle 100',
                created_at: '2026-01-15',
                updated_at: '2026-01-15',
              },
            ],
            total: 1,
          }),
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={theme}>
          <ResourceContextProvider value="nutritionist">
            <NutritionistList />
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    expect(await screen.findByText('Laura')).toBeInTheDocument();
    const searchInput = document.querySelector('input[name="firstname@_ilike"]');
    expect(searchInput).not.toBeNull();
    expect(searchInput).toHaveAttribute('inputmode', 'search');
    expect(searchInput).toHaveAttribute('spellcheck', 'false');
    expect(
      screen.getByRole('region', {
        name: /Directorio del Cuerpo de Especialistas/i,
      })
    ).toHaveAttribute('tabindex', '0');
    expect(screen.queryByLabelText('Search')).toBeNull();

    // Verify wildcard normalization in dataProvider
    expect(formatLikeWildcard('laura')).toBe('%laura%');
    expect(formatLikeWildcard('%laura%')).toBe('%laura%');

    const mockResource = {
      type: {
        name: 'nutritionist',
        fields: [{ name: 'firstname', type: { kind: 'SCALAR', name: 'String' } }],
      },
    };
    const builtVars = customBuildVariables({})(
      mockResource,
      'GET_LIST',
      {
        filter: { 'firstname@_ilike': '  %laura%  ' },
        pagination: { page: 1, perPage: 10 },
        sort: { field: 'id', order: 'ASC' },
      }
    );
    expect(builtVars.where._and).toEqual([{ firstname: { _ilike: '%laura%' } }]);
  });

  it('NutritionistShowLayout renders specialist dossier cleanly with zero DOM warnings', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error');
    const record = {
      id: 1,
      firstname: 'Carlos',
      lastname: 'Mendoza',
      email: 'carlos@atelier.com',
      phone: '+57 312 4567890',
      address: 'Carrera 7 #72-41',
      created_at: '2026-02-10',
      updated_at: '2026-02-10',
    };

    render(
      <AdminContext
        dataProvider={{ getOne: async () => ({ data: record }) }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={theme}>
          <ShowContextProvider value={{ record, isLoading: false, resource: 'nutritionist' }}>
            <NutritionistShowLayout />
          </ShowContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    expect(screen.getAllByText('Carlos Mendoza').length).toBeGreaterThan(0);
    const domWarnings = consoleErrorSpy.mock.calls.filter(([msg]) =>
      String(msg).includes('React does not recognize')
    );
    expect(domWarnings).toHaveLength(0);
    consoleErrorSpy.mockRestore();
  });

  it('NutritionistList exposes a single create link without duplicate CreateButton FABs', async () => {
    const { container } = render(
      <AdminContext
        dataProvider={{
          getList: async () => ({
            data: [
              {
                id: 1,
                firstname: 'Laura',
                lastname: 'Gómez',
                email: 'laura@atelier.com',
                phone: '',
                address: 'Calle 100',
                created_at: '2026-01-15',
                updated_at: '2026-01-15',
              },
            ],
            total: 1,
          }),
        }}
        i18nProvider={i18nProvider}
      >
        <ThemeProvider theme={theme}>
          <ResourceContextProvider value="nutritionist">
            <NutritionistList />
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    );

    expect(await screen.findByText('Laura')).toBeInTheDocument();
    const createLinks = screen.getAllByRole('link', { name: /Nuevo Especialista|Crear/i });
    expect(createLinks).toHaveLength(1);
    expect(container.querySelector('.RaCreateButton-floating')).not.toBeInTheDocument();
  });
});
