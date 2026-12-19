import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AdminContext } from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { OfflineStatusBanner } from './NutritionAppLayout';
import { i18nProvider } from '../../Providers/i18nProvider';
import { vintageTheme } from '../../theme/vintageTheme';

describe('OfflineStatusBanner (BUG-016 / UX-13)', () => {
  const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(
    window.navigator,
    'onLine'
  );

  const setNavigatorOnline = (online) => {
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      get: () => online,
    });
  };

  beforeEach(() => {
    setNavigatorOnline(true);
  });

  afterEach(() => {
    if (originalOnLineDescriptor) {
      Object.defineProperty(window.navigator, 'onLine', originalOnLineDescriptor);
    } else {
      setNavigatorOnline(true);
    }
  });

  it('stays hidden while online, displays high-contrast alert when offline, and announces reconnection', () => {
    render(
      <AdminContext i18nProvider={i18nProvider}>
        <ThemeProvider theme={vintageTheme}>
          <OfflineStatusBanner />
        </ThemeProvider>
      </AdminContext>
    );

    expect(screen.queryByTestId('offline-status-banner')).not.toBeInTheDocument();

    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    const offlineBanner = screen.getByTestId('offline-status-banner');
    expect(offlineBanner).toHaveAttribute('role', 'alert');
    expect(offlineBanner).toHaveTextContent(/Sin conexión a internet/i);

    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    const restoredBanner = screen.getByTestId('online-restored-banner');
    expect(restoredBanner).toHaveAttribute('role', 'status');
    expect(restoredBanner).toHaveTextContent(/Conexión restablecida/i);
  });
});
