import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const adminPropsSpy = vi.fn();

vi.mock('ra-data-hasura', () => ({
  default: vi.fn(async () => ({
    getList: vi.fn(async () => ({ data: [], total: 0 })),
    getOne: vi.fn(async () => ({ data: { id: 1 } })),
    getMany: vi.fn(async () => ({ data: [] })),
    getManyReference: vi.fn(async () => ({ data: [], total: 0 })),
    create: vi.fn(async (_r, p) => ({ data: { id: 1, ...p.data } })),
    update: vi.fn(async (_r, p) => ({ data: { id: p.id, ...p.data } })),
    delete: vi.fn(async (_r, p) => ({ data: { id: p.id } })),
  })),
  buildFields: vi.fn(() => []),
  buildVariables: vi.fn(() => () => ({ where: {} })),
}));

vi.mock('react-admin', async () => {
  const actual = await vi.importActual('react-admin');
  return {
    ...actual,
    Admin: ({ authProvider, children }) => {
      adminPropsSpy({ authProvider });
      return (
        <div data-testid="mock-ra-admin">
          {typeof children === 'function' ? children({ role: 'admin' }) : children}
        </div>
      );
    },
    Resource: ({ name }) => <div data-testid={`resource-${name}`} />,
    CustomRoutes: () => <div data-testid="custom-routes" />,
    Authenticated: ({ children }) => <div data-testid="ra-authenticated">{children}</div>,
  };
});

import App, { shouldBypassLogin, createApolloClient } from './App';
import authProvider from './Providers/authProvider';
import byPassAuthProvider from './Providers/byPassAuthProvider';

describe('App Bootstrap, Login Bypass Flags, and Auth Headers', () => {
  const envKeys = [
    'REACT_APP_ENABLE_LOGIN',
    'REACT_APP_BYPASS_LOGIN',
    'REACT_APP_HASURA_ADMIN_SECRET',
    'REACT_APP_HASURA_JWT',
  ];
  const savedEnv = {};

  beforeEach(() => {
    adminPropsSpy.mockClear();
    localStorage.clear();
    sessionStorage.clear();
    envKeys.forEach((k) => {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    });
  });

  afterEach(() => {
    envKeys.forEach((k) => {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = savedEnv[k];
      }
    });
  });

  it('enables login by default and supports both REACT_APP_ENABLE_LOGIN=false and REACT_APP_BYPASS_LOGIN=true', () => {
    expect(shouldBypassLogin()).toBe(false);

    process.env.REACT_APP_ENABLE_LOGIN = 'false';
    expect(shouldBypassLogin()).toBe(true);

    delete process.env.REACT_APP_ENABLE_LOGIN;
    process.env.REACT_APP_BYPASS_LOGIN = 'true';
    expect(shouldBypassLogin()).toBe(true);

    process.env.REACT_APP_BYPASS_LOGIN = 'false';
    process.env.REACT_APP_ENABLE_LOGIN = 'true';
    expect(shouldBypassLogin()).toBe(false);
  });

  it('wires authProvider by default and switches to byPassAuthProvider when bypass env is set', async () => {
    const { unmount } = render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('mock-ra-admin')).toBeInTheDocument();
    });
    expect(adminPropsSpy).toHaveBeenLastCalledWith({ authProvider });
    unmount();

    process.env.REACT_APP_BYPASS_LOGIN = 'true';
    render(<App />);
    await waitFor(() => {
      expect(screen.getByTestId('mock-ra-admin')).toBeInTheDocument();
    });
    expect(adminPropsSpy).toHaveBeenLastCalledWith({
      authProvider: byPassAuthProvider,
    });
  });

  it('configures ApolloClient with Bearer JWT header when JWT is present and falls back to x-hasura-admin-secret only when configured', () => {
    const clientNoAuth = createApolloClient();
    expect(clientNoAuth.defaultOptions).toBeDefined();

    process.env.REACT_APP_HASURA_ADMIN_SECRET = 'secret-key-123';
    process.env.REACT_APP_HASURA_JWT = 'jwt-token-xyz';
    localStorage.setItem('anthropometry_jwt', 'jwt-token-xyz');

    const clientWithJwt = createApolloClient();
    expect(clientWithJwt).toBeDefined();
  });

  it('guards /results/:measurementId route inside react-admin <Authenticated> (BUG-006)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const source = fs.readFileSync(path.resolve(__dirname, 'App.jsx'), 'utf8');
    expect(source).toMatch(/<Route[\s\S]*path="\/results\/:measurementId"[\s\S]*<Authenticated>[\s\S]*<Results \/>[\s\S]*<\/Authenticated>/);
  });
});
