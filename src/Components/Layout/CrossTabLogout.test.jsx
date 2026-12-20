import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AdminContext } from 'react-admin';
import { QueryClient } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { NutritionAppLayout } from './NutritionAppLayout';
import {
  LOGOUT_BROADCAST_KEY,
  SESSION_STORAGE_KEY,
  writeVerifiedSession,
} from '../../Providers/authProvider';
import { i18nProvider } from '../../Providers/i18nProvider';
import { vintageTheme } from '../../theme/vintageTheme';

describe('Cross-tab logout synchronization in NutritionAppLayout (BUG-027 / ESP-13)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('atelier_tour_completed', 'true');
  });

  const renderProtectedView = (authProviderOverride = {}) => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['user', 'getOne', { id: 344 }], {
      id: 344,
      firstname: 'Paciente',
      lastname: 'Confidencial',
      email: 'confidencial@clinica.test',
    });

    const logoutSpy = vi.fn(() => Promise.resolve());
    const authProvider = {
      login: () => Promise.resolve(),
      logout: logoutSpy,
      checkAuth: () => Promise.resolve(),
      checkError: () => Promise.resolve(),
      getIdentity: () =>
        Promise.resolve({ id: 1, fullName: 'Dra. QA', role: 'nutritionist' }),
      getPermissions: () =>
        Promise.resolve({ role: 'nutritionist', nutritionistId: 1 }),
      ...authProviderOverride,
    };

    render(
      <MemoryRouter
        initialEntries={['/user/344/show']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AdminContext
          authProvider={authProvider}
          i18nProvider={i18nProvider}
          queryClient={queryClient}
        >
          <ThemeProvider theme={vintageTheme}>
            <Routes>
              <Route
                path="/user/:id/show"
                element={
                  <NutritionAppLayout>
                    <section data-testid="protected-patient-dossier">
                      <h1>Paciente Confidencial</h1>
                      <p>confidencial@clinica.test</p>
                    </section>
                  </NutritionAppLayout>
                }
              />
              <Route path="/login" element={<div data-testid="login-screen">Login</div>} />
            </Routes>
          </ThemeProvider>
        </AdminContext>
      </MemoryRouter>
    );

    return { queryClient, logoutSpy };
  };

  it('immediately hides patient dossier, clears React Query cache, and redirects to /login on cross-tab storage logout', async () => {
    writeVerifiedSession({
      id: 1,
      fullName: 'Dra. QA',
      email: 'qa@clinica.test',
      role: 'nutritionist',
      nutritionistId: 1,
      jwt: 'header.payload.sig',
    });

    const { queryClient, logoutSpy } = renderProtectedView();

    expect(screen.getByTestId('protected-patient-dossier')).toBeInTheDocument();
    expect(screen.getByText('confidencial@clinica.test')).toBeInTheDocument();
    expect(queryClient.getQueryData(['user', 'getOne', { id: 344 }])).toBeDefined();

    // Simulate Tab A logging out: removes session from localStorage & writes logout timestamp
    act(() => {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.setItem(LOGOUT_BROADCAST_KEY, String(Date.now()));
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: SESSION_STORAGE_KEY,
          oldValue: '{"id":1}',
          newValue: null,
        })
      );
    });

    // Protected clinical data must vanish immediately without waiting for F5 or navigation
    expect(screen.queryByTestId('protected-patient-dossier')).not.toBeInTheDocument();
    expect(screen.queryByText('confidencial@clinica.test')).not.toBeInTheDocument();
    expect(queryClient.getQueryData(['user', 'getOne', { id: 344 }])).toBeUndefined();

    await waitFor(() => {
      expect(screen.getByTestId('login-screen')).toBeInTheDocument();
    });
    expect(logoutSpy).toHaveBeenCalledWith({ silent: true });
  });

  it('enforces logout on window focus if session disappeared while tab was inactive', async () => {
    writeVerifiedSession({
      id: 1,
      fullName: 'Dra. QA',
      email: 'qa@clinica.test',
      role: 'nutritionist',
      nutritionistId: 1,
    });

    const { queryClient } = renderProtectedView();
    expect(screen.getByTestId('protected-patient-dossier')).toBeInTheDocument();

    act(() => {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      window.dispatchEvent(new Event('focus'));
    });

    expect(screen.queryByTestId('protected-patient-dossier')).not.toBeInTheDocument();
    expect(queryClient.getQueryData(['user', 'getOne', { id: 344 }])).toBeUndefined();

    await waitFor(() => {
      expect(screen.getByTestId('login-screen')).toBeInTheDocument();
    });
  });
});
