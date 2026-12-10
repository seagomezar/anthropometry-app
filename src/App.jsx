// Initialize the dataProvider before rendering react-admin resources.
import React, { useState, useEffect } from 'react';
import buildHasuraProvider from 'ra-data-hasura';
import { customBuildFields, customBuildVariables } from './Providers/dataProvider';
import { Admin, CustomRoutes, Resource } from 'react-admin';
import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { Route } from 'react-router-dom';

import UserIcon from '@mui/icons-material/Group';
import NearMeIcon from '@mui/icons-material/NearMe';
import StraightenIcon from '@mui/icons-material/Straighten';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import authProvider, { getHasuraHeaders } from './Providers/authProvider';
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

const App = () => {
  const [dataProvider, setDataProvider] = useState(null);
  const [error, setError] = useState(null);
  const { isFeatureEnabled } = useFeaturePreferences();

  useEffect(() => {
    let isMounted = true;
    const buildDataProvider = async () => {
      try {
        const client = createApolloClient();
        const provider = await buildHasuraProvider(
          { client },
          { buildFields: customBuildFields },
          customBuildVariables
        );
        if (isMounted) {
          setDataProvider(() => provider);
        }
      } catch (err) {
        console.error('Failed to initialize Hasura data provider:', err);
        if (isMounted) {
          setError(err);
        }
      }
    };
    buildDataProvider();
    return () => {
      isMounted = false;
    };
  }, []);

  if (error) {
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
          Please ensure that your Hasura endpoint and authentication configuration (JWT or{' '}
          <code>REACT_APP_HASURA_ADMIN_SECRET</code>) are properly set in your <code>.env</code>{' '}
          file.
        </p>
      </main>
    );
  }

  if (!dataProvider) {
    return (
      <main
        aria-busy="true"
        style={{
          padding: '2rem',
          fontFamily: "var(--font-serif, 'EB Garamond', Georgia, serif)",
          color: 'var(--vintage-forest-green, #1b3b2b)',
        }}
      >
        <p>Loading Anthropometry App...</p>
      </main>
    );
  }

  const activeAuthProvider = shouldBypassLogin() ? byPassAuthProvider : authProvider;

  return (
    <Admin
      theme={vintageTheme}
      layout={NutritionAppLayout}
      authProvider={activeAuthProvider}
      i18nProvider={i18nProvider}
      dataProvider={dataProvider}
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
              <Route path="/results/:measurementId" element={<Results />} />
            </CustomRoutes>
          )}
        </>
      )}
    </Admin>
  );
};

export default App;
