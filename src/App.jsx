// Initialize the dataProvider and session-aware routing for React-Admin resources.
import React, { useState, useEffect, useMemo, useRef } from 'react';
import buildHasuraProvider from 'ra-data-hasura';
import { customBuildFields, customBuildVariables } from './Providers/dataProvider';
import { Admin, Authenticated, CustomRoutes, Resource } from 'react-admin';
import { QueryClient } from '@tanstack/react-query';
import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { Route } from 'react-router-dom';

import UserIcon from '@mui/icons-material/Group';
import NearMeIcon from '@mui/icons-material/NearMe';
import StraightenIcon from '@mui/icons-material/Straighten';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import authProvider, {
  ATELIER_SESSION_EVENT,
  AUTH_SYNC_CHANNEL,
  JWT_STORAGE_KEY,
  LOGOUT_BROADCAST_KEY,
  SESSION_STORAGE_KEY,
  clearLocalSessionOnly,
  getHasuraHeaders,
  isDemoSession,
  readVerifiedSession,
} from './Providers/authProvider';
import demoDataProvider from './Providers/demoDataProvider';
import { i18nProvider } from './Providers/i18nProvider';

import { MeasurementList } from './Components/Measurements/MeasurementList';
import { MeasurementEdit } from './Components/Measurements/MeasurementEdit';
import { MeasurementCreate } from './Components/Measurements/MeasurementCreate';
import { MeasurementShowPageTable } from './Components/Measurements/MeasurementShow';

import { NutritionistList } from './Components/Nutritionist/NutritionistList';
import { NutritionistEdit } from './Components/Nutritionist/NutritionistEdit';
import { NutritionistCreate } from './Components/Nutritionist/NutritionistCreate';
import { NutritionistShow } from './Components/Nutritionist/NutritionistShow';

import { ReferencedSomatotypeList } from './Components/ReferencedSomatotype/ReferencedSomatotypeList';
import { ReferencedSomatotypeEdit } from './Components/ReferencedSomatotype/ReferencedSomatotypeEdit';
import { ReferencedSomatotypeCreate } from './Components/ReferencedSomatotype/ReferencedSomatotypeCreate';
import { ReferencedSomatotypeShow } from './Components/ReferencedSomatotype/ReferencedSomatotypeShow';

import { UserList } from './Components/Users/UserList';
import { UserEdit } from './Components/Users/UserEdit';
import { UserCreate } from './Components/Users/UserCreate';
import { UserShow } from './Components/Users/UserShow';
import { Results } from './Components/Results/Results';
import LoginPage from './Components/Login/Login';
import { NutritionAppLayout } from './Components/Layout/NutritionAppLayout';
import byPassAuthProvider from './Providers/byPassAuthProvider';
import { vintageTheme } from './theme/vintageTheme';
import './theme/vintage.css';
import { useFeaturePreferences } from './config/features';

export const shouldBypassLogin = () => {
  const enableLogin = (process.env.REACT_APP_ENABLE_LOGIN || '').trim().toLowerCase();
  const bypassLogin = (process.env.REACT_APP_BYPASS_LOGIN || '').trim().toLowerCase();
  return enableLogin === 'false' || bypassLogin === 'true';
};

export const createApolloClient = () => {
  const hasuraUri =
    process.env.REACT_APP_HASURA_GRAPHQL_URL ||
    'https://nutrition-app.hasura.app/v1/graphql';

  const authLink = new ApolloLink((operation, forward) => {
    operation.setContext(({ headers = {} }) => ({
      headers: {
        ...headers,
        ...getHasuraHeaders(),
      },
    }));
    return forward(operation);
  });

  const httpLink = new HttpLink({ uri: hasuraUri });

  return new ApolloClient({
    link: authLink.concat(httpLink),
    cache: new InMemoryCache(),
    headers: getHasuraHeaders(),
  });
};

const getSessionFingerprint = () => {
  const s = readVerifiedSession();
  if (!s) return 'anon';
  return `${s.mode || 'live'}:${s.role}:${s.id}:${s.jwt || ''}`;
};

const DATA_PROVIDER_METHODS = [
  'getList',
  'getOne',
  'getMany',
  'getManyReference',
  'create',
  'update',
  'updateMany',
  'delete',
  'deleteMany',
];

const WRITE_METHODS = new Set([
  'create',
  'update',
  'updateMany',
  'delete',
  'deleteMany',
]);

const App = () => {
  const [error, setError] = useState(null);
  const [, setSessionFingerprint] = useState(getSessionFingerprint);
  const liveProviderPromiseRef = useRef(null);
  const lastFingerprintRef = useRef(getSessionFingerprint());
  const { isFeatureEnabled } = useFeaturePreferences();

  const appQueryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: {
            networkMode: 'always',
          },
        },
      }),
    []
  );

  useEffect(() => {
    const syncSessionState = (forceLogoutRedirect = false) => {
      const prevFp = lastFingerprintRef.current;
      const nextFp = getSessionFingerprint();
      if (nextFp !== prevFp) {
        lastFingerprintRef.current = nextFp;
        liveProviderPromiseRef.current = null;
        appQueryClient.clear();
      }
      setError(null);
      setSessionFingerprint(nextFp);

      const becameLoggedOut =
        !shouldBypassLogin() &&
        nextFp === 'anon' &&
        (prevFp !== 'anon' || forceLogoutRedirect);

      if (becameLoggedOut) {
        appQueryClient.clear();
        if (
          typeof window !== 'undefined' &&
          window.location &&
          !String(window.location.hash || '').startsWith('#/login')
        ) {
          window.location.hash = '#/login';
        }
      }
    };

    const handleLocalEvent = () => syncSessionState(false);

    const handleStorageEvent = (event) => {
      if (
        !event ||
        event.key === null ||
        event.key === SESSION_STORAGE_KEY ||
        event.key === JWT_STORAGE_KEY ||
        event.key === LOGOUT_BROADCAST_KEY
      ) {
        const isExplicitLogout =
          !event ||
          event.key === null ||
          event.key === LOGOUT_BROADCAST_KEY ||
          (event.key === SESSION_STORAGE_KEY && !event.newValue) ||
          (event.key === JWT_STORAGE_KEY && !event.newValue);
        if (isExplicitLogout && !readVerifiedSession()) {
          clearLocalSessionOnly();
        }
        syncSessionState(isExplicitLogout);
      }
    };

    let channel = null;
    try {
      if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
        channel = new window.BroadcastChannel(AUTH_SYNC_CHANNEL);
        channel.onmessage = (msg) => {
          if (msg?.data?.type === 'logout') {
            clearLocalSessionOnly();
            syncSessionState(true);
          }
        };
      }
    } catch {
      channel = null;
    }

    window.addEventListener(ATELIER_SESSION_EVENT, handleLocalEvent);
    window.addEventListener('storage', handleStorageEvent);
    return () => {
      window.removeEventListener(ATELIER_SESSION_EVENT, handleLocalEvent);
      window.removeEventListener('storage', handleStorageEvent);
      if (channel) {
        try {
          channel.close();
        } catch {
          // ignore
        }
      }
    };
  }, [appQueryClient]);

  const appDataProvider = useMemo(() => {
    const ensureLiveProvider = () => {
      const currentFp = getSessionFingerprint();
      if (currentFp !== lastFingerprintRef.current) {
        lastFingerprintRef.current = currentFp;
        liveProviderPromiseRef.current = null;
      }

      if (!liveProviderPromiseRef.current) {
        const client = createApolloClient();
        liveProviderPromiseRef.current = buildHasuraProvider(
          { client },
          { buildFields: customBuildFields },
          customBuildVariables
        ).catch((err) => {
          liveProviderPromiseRef.current = null;
          console.error('Failed to initialize Hasura data provider:', err);
          setError(err);
          throw err;
        });
      }
      return liveProviderPromiseRef.current;
    };

    const proxy = {};
    for (const method of DATA_PROVIDER_METHODS) {
      proxy[method] = async (resource, params) => {
        if (isDemoSession()) {
          return demoDataProvider[method](resource, params);
        }
        // Fail fast on offline write attempts in Live mode (BUG-016 / UX-13)
        if (
          WRITE_METHODS.has(method) &&
          typeof navigator !== 'undefined' &&
          navigator.onLine === false
        ) {
          throw new Error('offline.save_error');
        }
        if (!shouldBypassLogin() && !readVerifiedSession()) {
          if (method === 'getList' || method === 'getManyReference') {
            return { data: [], total: 0 };
          }
          if (method === 'getMany' || method === 'updateMany' || method === 'deleteMany') {
            return { data: [] };
          }
          return { data: { id: params?.id ?? 0 } };
        }
        const liveProvider = await ensureLiveProvider();
        return liveProvider[method](resource, params);
      };
    }
    return proxy;
  }, []);

  if (error && !isDemoSession()) {
    return (
      <main
        style={{
          padding: '2rem',
          fontFamily: "var(--font-sans, 'Inter', sans-serif)",
          color: 'var(--vintage-ink, #1c1c19)',
          backgroundColor: 'var(--vintage-parchment, #fcf9f4)',
          maxWidth: '600px',
          margin: '2rem auto',
          border: '2px solid #ba1a1a',
          borderRadius: '4px',
        }}
        role="alert"
      >
        <h1
          style={{
            fontFamily: "var(--font-serif, 'EB Garamond', Georgia, serif)",
            color: '#ba1a1a',
            marginTop: 0,
          }}
        >
          Error Initializing Data Provider
        </h1>
        <p style={{ color: '#ba1a1a', fontWeight: 600 }}>
          {error.message || 'Could not connect to Hasura GraphQL backend.'}
        </p>
        <p>
          Please ensure that your Hasura endpoint and authentication configuration (JWT Gateway or{' '}
          <code>REACT_APP_HASURA_ADMIN_SECRET</code>) are properly set in your <code>.env</code>{' '}
          file.
        </p>
      </main>
    );
  }

  const activeAuthProvider =
    shouldBypassLogin() && !readVerifiedSession() ? byPassAuthProvider : authProvider;

  return (
    <Admin
      theme={vintageTheme}
      layout={NutritionAppLayout}
      authProvider={activeAuthProvider}
      i18nProvider={i18nProvider}
      dataProvider={appDataProvider}
      queryClient={appQueryClient}
      loginPage={LoginPage}
    >
      {(permissions) => (
        <>
          {isFeatureEnabled('user') && (
            <Resource
              name="user"
              icon={UserIcon}
              list={UserList}
              edit={UserEdit}
              create={UserCreate}
              show={UserShow}
              recordRepresentation={(record) =>
                `${record.firstname} ${record.lastname}`
              }
            />
          )}
          {isFeatureEnabled('measurement') && (
            <Resource
              name="measurement"
              icon={StraightenIcon}
              list={MeasurementList}
              edit={MeasurementEdit}
              create={MeasurementCreate}
              show={MeasurementShowPageTable}
            />
          )}
          {isFeatureEnabled('nutritionist') && (!permissions || permissions?.role === 'admin') && (
            <Resource
              name="nutritionist"
              icon={LocalPharmacyIcon}
              list={NutritionistList}
              edit={NutritionistEdit}
              create={NutritionistCreate}
              show={NutritionistShow}
              recordRepresentation={(record) =>
                `${record.firstname} ${record.lastname}`
              }
            />
          )}
          {isFeatureEnabled('referenced_somatotype') && (
            <Resource
              name="referenced_somatotype"
              icon={NearMeIcon}
              list={ReferencedSomatotypeList}
              edit={ReferencedSomatotypeEdit}
              create={ReferencedSomatotypeCreate}
              show={ReferencedSomatotypeShow}
              recordRepresentation={(record) =>
                `${record.sport} - ${record.gender ? 'M' : 'F'}`
              }
            />
          )}

          {isFeatureEnabled('results_analytics') && (
            <CustomRoutes>
              <Route
                path="/results/:measurementId"
                element={
                  <Authenticated>
                    <Results />
                  </Authenticated>
                }
              />
            </CustomRoutes>
          )}
        </>
      )}
    </Admin>
  );
};

export default App;
