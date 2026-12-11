#!/usr/bin/env node
/**
 * Idempotent Hasura Cloud v1.0 Migration & Row-Level Security (RLS) Configurator
 * - Reads REACT_APP_HASURA_GRAPHQL_URL and REACT_APP_HASURA_ADMIN_SECRET from .env / process.env
 * - Never prints or logs secrets
 * - Adds NULL-safe v1.0 columns to public.measurement, public."user", and public.nutritionist
 * - Configures RLS permissions for role `nutritionist` via Hasura /v1/metadata
 * - Verifies live GraphQL schema introspection for both admin and `nutritionist` role
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

function parseDotEnvFile(filePath) {
  const parsed = {};
  if (!fs.existsSync(filePath)) {
    return parsed;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }
  return parsed;
}

function redactSecret(text, secret) {
  if (!text) return '';
  const str = String(text);
  if (!secret) return str;
  return str.split(secret).join('[REDACTED]');
}

const EXPECTED_COLUMNS = {
  measurement: [
    ['prm_wrist', 'NUMERIC'],
    ['target_fat_pct', 'NUMERIC'],
    ['target_imc', 'NUMERIC'],
    ['target_weight', 'NUMERIC'],
    ['isak_profile_level', 'TEXT'],
    ['prm_head', 'NUMERIC'],
    ['prm_forearm', 'NUMERIC'],
    ['dm_biacromial', 'NUMERIC'],
    ['dm_biiliocristal', 'NUMERIC'],
    ['height_sitting', 'NUMERIC'],
  ],
  user: [
    ['sport_discipline', 'TEXT'],
    ['default_target_fat_pct', 'NUMERIC'],
    ['default_target_imc', 'NUMERIC'],
    ['default_target_weight', 'NUMERIC'],
  ],
  nutritionist: [
    ['clinic_name', 'TEXT'],
    ['professional_license', 'TEXT'],
    ['isak_certification', 'TEXT'],
    ['specialty_tagline', 'TEXT'],
  ],
};

function buildMigrationSql() {
  const statements = [];

  for (const [col, sqlType] of EXPECTED_COLUMNS.measurement) {
    statements.push(`ALTER TABLE public.measurement ADD COLUMN IF NOT EXISTS ${col} ${sqlType};`);
  }
  for (const [col, sqlType] of EXPECTED_COLUMNS.user) {
    statements.push(`ALTER TABLE public."user" ADD COLUMN IF NOT EXISTS ${col} ${sqlType};`);
  }
  for (const [col, sqlType] of EXPECTED_COLUMNS.nutritionist) {
    statements.push(`ALTER TABLE public.nutritionist ADD COLUMN IF NOT EXISTS ${col} ${sqlType};`);
  }

  return statements.join('\n');
}

async function hasuraPost(url, adminSecret, body, extraHeaders = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': adminSecret,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Non-JSON error body
  }

  if (!response.ok) {
    const safeDetail = redactSecret(text, adminSecret);
    throw new Error(`Hasura HTTP ${response.status} on ${new URL(url).pathname}: ${safeDetail}`);
  }

  return json;
}

async function fetchTableColumns(queryUrl, adminSecret, sourceName) {
  const sql = `
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('user', 'measurement', 'referenced_somatotype', 'nutritionist')
    ORDER BY table_name, ordinal_position;
  `;

  const res = await hasuraPost(queryUrl, adminSecret, {
    type: 'run_sql',
    args: {
      source: sourceName,
      sql,
      read_only: true,
    },
  });

  const rows = res?.result || [];
  const byTable = {
    user: [],
    measurement: [],
    referenced_somatotype: [],
    nutritionist: [],
  };

  // Row 0 is header ['table_name', 'column_name']
  for (let i = 1; i < rows.length; i++) {
    const [tableName, columnName] = rows[i];
    if (byTable[tableName]) {
      byTable[tableName].push(columnName);
    }
  }

  return byTable;
}

function buildRlsMetadataOperations(sourceMetadata, columnsByTable, sourceName) {
  const ops = [];
  const role = 'nutritionist';
  const tablesMeta = new Map();

  for (const entry of sourceMetadata?.tables || []) {
    if (entry?.table?.schema === 'public' && entry?.table?.name) {
      tablesMeta.set(entry.table.name, entry);
    }
  }

  const hasPermission = (tableName, permListKey) => {
    const meta = tablesMeta.get(tableName);
    const list = meta?.[permListKey] || [];
    return list.some((p) => p.role === role);
  };

  const resetAndAdd = (tableName, kind, args) => {
    const listKeyMap = {
      select: 'select_permissions',
      insert: 'insert_permissions',
      update: 'update_permissions',
      delete: 'delete_permissions',
    };
    if (hasPermission(tableName, listKeyMap[kind])) {
      ops.push({
        type: `pg_drop_${kind}_permission`,
        args: {
          source: sourceName,
          table: { schema: 'public', name: tableName },
          role,
        },
      });
    }
    ops.push({
      type: `pg_create_${kind}_permission`,
      args: {
        source: sourceName,
        table: { schema: 'public', name: tableName },
        role,
        permission: args,
      },
    });
  };

  const tenantFilter = {
    nutritionist_id: { _eq: 'X-Hasura-Nutritionist-Id' },
  };

  // 1. user & measurement: tenant-scoped CRUD
  for (const tableName of ['user', 'measurement']) {
    const allCols = columnsByTable[tableName];
    const updateCols = allCols.filter((c) => c !== 'id');

    resetAndAdd(tableName, 'select', {
      columns: allCols,
      filter: tenantFilter,
      allow_aggregations: true,
    });

    // Note: Using `check` + all `columns` (including `nutritionist_id`) without column-stripping `set`
    // ensures `user_insert_input` and `measurement_insert_input` retain `nutritionist_id` for ra-data-hasura
    // while strictly enforcing `nutritionist_id == X-Hasura-Nutritionist-Id` on every INSERT.
    resetAndAdd(tableName, 'insert', {
      columns: allCols,
      check: tenantFilter,
    });

    resetAndAdd(tableName, 'update', {
      columns: updateCols,
      filter: tenantFilter,
      check: tenantFilter,
    });

    resetAndAdd(tableName, 'delete', {
      filter: tenantFilter,
    });
  }

  // 2. referenced_somatotype: shared catalog CRUD
  {
    const allCols = columnsByTable.referenced_somatotype;
    const updateCols = allCols.filter((c) => c !== 'id');

    resetAndAdd('referenced_somatotype', 'select', {
      columns: allCols,
      filter: {},
      allow_aggregations: true,
    });

    resetAndAdd('referenced_somatotype', 'insert', {
      columns: allCols,
      check: {},
    });

    resetAndAdd('referenced_somatotype', 'update', {
      columns: updateCols,
      filter: {},
      check: null,
    });

    resetAndAdd('referenced_somatotype', 'delete', {
      filter: {},
    });
  }

  // 3. nutritionist: self-scoped select (excluding password) & profile/letterhead update
  {
    const allCols = columnsByTable.nutritionist;
    const selectCols = allCols.filter((c) => c !== 'password');
    const allowedProfileUpdateSet = new Set([
      'firstname',
      'lastname',
      'phone',
      'address',
      'clinic_name',
      'professional_license',
      'isak_certification',
      'specialty_tagline',
      'updated_at',
    ]);
    const updateCols = allCols.filter((c) => allowedProfileUpdateSet.has(c));
    const selfFilter = {
      id: { _eq: 'X-Hasura-Nutritionist-Id' },
    };

    resetAndAdd('nutritionist', 'select', {
      columns: selectCols,
      filter: selfFilter,
      allow_aggregations: true,
    });

    resetAndAdd('nutritionist', 'update', {
      columns: updateCols,
      filter: selfFilter,
      check: selfFilter,
    });

    // Ensure no unintended insert/delete permissions exist on nutritionist for role `nutritionist`
    if (hasPermission('nutritionist', 'insert_permissions')) {
      ops.push({
        type: 'pg_drop_insert_permission',
        args: { source: sourceName, table: { schema: 'public', name: 'nutritionist' }, role },
      });
    }
    if (hasPermission('nutritionist', 'delete_permissions')) {
      ops.push({
        type: 'pg_drop_delete_permission',
        args: { source: sourceName, table: { schema: 'public', name: 'nutritionist' }, role },
      });
    }
  }

  return ops;
}

async function introspectTypeFields(graphqlUrl, adminSecret, typeName, roleHeaders = {}) {
  const res = await hasuraPost(
    graphqlUrl,
    adminSecret,
    {
      query: `
        query IntrospectType($name: String!) {
          __type(name: $name) {
            name
            fields {
              name
            }
            inputFields {
              name
            }
          }
        }
      `,
      variables: { name: typeName },
    },
    roleHeaders
  );

  if (res?.errors?.length) {
    throw new Error(`GraphQL introspection error for ${typeName}: ${JSON.stringify(res.errors)}`);
  }

  const fields = (res?.data?.__type?.fields || []).map((f) => f.name);
  const inputFields = (res?.data?.__type?.inputFields || []).map((f) => f.name);
  return { fields, inputFields };
}

export async function runMigration() {
  const fileEnv = parseDotEnvFile(ENV_PATH);
  const graphqlUrl = (
    process.env.REACT_APP_HASURA_GRAPHQL_URL ||
    fileEnv.REACT_APP_HASURA_GRAPHQL_URL ||
    ''
  ).trim();
  const adminSecret = (
    process.env.REACT_APP_HASURA_ADMIN_SECRET ||
    fileEnv.REACT_APP_HASURA_ADMIN_SECRET ||
    process.env.REACT_APP_HASURA_API_KEY ||
    fileEnv.REACT_APP_HASURA_API_KEY ||
    ''
  ).trim();

  if (!graphqlUrl) {
    throw new Error('Missing REACT_APP_HASURA_GRAPHQL_URL in .env or environment.');
  }
  if (!adminSecret) {
    throw new Error('Missing REACT_APP_HASURA_ADMIN_SECRET in .env or environment.');
  }

  const baseUrl = graphqlUrl.replace(/\/v1\/graphql\/?$/i, '');
  const queryUrl = `${baseUrl}/v2/query`;
  const metadataUrl = `${baseUrl}/v1/metadata`;
  const endpointHost = new URL(graphqlUrl).host;

  console.log(`[Hasura v1.0 Migration] Target host: ${endpointHost}`);

  // 1. Export current metadata to confirm source name
  const exportedMeta = await hasuraPost(metadataUrl, adminSecret, {
    type: 'export_metadata',
    version: 2,
    args: {},
  });

  const metadataObj = exportedMeta?.metadata || exportedMeta;
  const sources = metadataObj?.sources || [];
  const defaultSource =
    sources.find((s) => s.name === 'default') || sources[0] || { name: 'default', tables: [] };
  const sourceName = defaultSource.name;
  console.log(`[Hasura v1.0 Migration] Resolved Postgres source: "${sourceName}"`);

  // 2. Apply idempotent SQL column additions
  const sql = buildMigrationSql();
  await hasuraPost(queryUrl, adminSecret, {
    type: 'run_sql',
    args: {
      source: sourceName,
      sql,
      cascade: false,
      read_only: false,
    },
  });
  console.log('[Hasura v1.0 Migration] Executed idempotent ALTER TABLE ADD COLUMN IF NOT EXISTS (18 columns).');

  // 3. Reload metadata so Hasura schema cache picks up newly added columns immediately
  await hasuraPost(metadataUrl, adminSecret, {
    type: 'reload_metadata',
    args: {
      reload_remote_schemas: false,
      reload_sources: true,
    },
  });

  // 4. Inspect live columns & re-export metadata for accurate RLS permission generation
  const columnsByTable = await fetchTableColumns(queryUrl, adminSecret, sourceName);
  const refreshedExport = await hasuraPost(metadataUrl, adminSecret, {
    type: 'export_metadata',
    version: 2,
    args: {},
  });
  const refreshedMeta = refreshedExport?.metadata || refreshedExport;
  const refreshedSource =
    (refreshedMeta?.sources || []).find((s) => s.name === sourceName) || defaultSource;

  // 5. Apply RLS permissions for role `nutritionist` atomically via bulk metadata API
  const rlsOps = buildRlsMetadataOperations(refreshedSource, columnsByTable, sourceName);
  await hasuraPost(metadataUrl, adminSecret, {
    type: 'bulk',
    source: sourceName,
    args: rlsOps,
  });
  console.log(
    `[Hasura v1.0 Migration] Applied ${rlsOps.length} RLS metadata operations for role "nutritionist".`
  );

  // Reload metadata cache across Hasura Cloud nodes so introspection reflects changes immediately
  await hasuraPost(metadataUrl, adminSecret, {
    type: 'reload_metadata',
    args: {
      reload_remote_schemas: false,
      reload_sources: true,
    },
  });

  const introspectWithRetry = async (typeName, roleHeaders = {}, maxAttempts = 4) => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const result = await introspectTypeFields(graphqlUrl, adminSecret, typeName, roleHeaders);
      if (result.fields.length > 0 || result.inputFields.length > 0 || attempt === maxAttempts) {
        return result;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
    return { fields: [], inputFields: [] };
  };

  // 6. Verify via GraphQL introspection (Admin + simulated `nutritionist` role)
  for (const [tableName, expectedCols] of Object.entries(EXPECTED_COLUMNS)) {
    const { fields: adminFields } = await introspectWithRetry(tableName);
    const missingAdmin = expectedCols
      .map(([col]) => col)
      .filter((col) => !adminFields.includes(col));
    if (missingAdmin.length > 0) {
      throw new Error(
        `Admin GraphQL introspection missing columns on "${tableName}": ${missingAdmin.join(', ')}`
      );
    }
  }

  const rlsHeaders = {
    'x-hasura-role': 'nutritionist',
    'x-hasura-nutritionist-id': '1',
  };

  for (const [tableName, expectedCols] of Object.entries(EXPECTED_COLUMNS)) {
    const { fields: roleFields } = await introspectWithRetry(tableName, rlsHeaders);
    const missingRole = expectedCols
      .map(([col]) => col)
      .filter((col) => !roleFields.includes(col));
    if (missingRole.length > 0) {
      throw new Error(
        `Role "nutritionist" GraphQL introspection missing columns on "${tableName}": ${missingRole.join(', ')}`
      );
    }
    if (tableName === 'nutritionist' && roleFields.includes('password')) {
      throw new Error('SECURITY VIOLATION: Role "nutritionist" must NOT expose nutritionist.password!');
    }
  }

  const { inputFields: measurementInsertFields } = await introspectWithRetry(
    'measurement_insert_input',
    rlsHeaders
  );
  if (
    !measurementInsertFields.includes('nutritionist_id') ||
    !measurementInsertFields.includes('prm_wrist') ||
    !measurementInsertFields.includes('height_sitting')
  ) {
    throw new Error(
      'Role "nutritionist" measurement_insert_input is missing required fields (nutritionist_id, prm_wrist, height_sitting).'
    );
  }

  console.log('[Hasura v1.0 Migration] GraphQL Introspection verified 100%:');
  console.log(
    `  - measurement (${columnsByTable.measurement.length} cols): ${EXPECTED_COLUMNS.measurement.map(([c]) => c).join(', ')}`
  );
  console.log(
    `  - user (${columnsByTable.user.length} cols): ${EXPECTED_COLUMNS.user.map(([c]) => c).join(', ')}`
  );
  console.log(
    `  - nutritionist (${columnsByTable.nutritionist.length} cols, password hidden for role "nutritionist"): ${EXPECTED_COLUMNS.nutritionist.map(([c]) => c).join(', ')}`
  );
  console.log(
    `  - referenced_somatotype (${columnsByTable.referenced_somatotype.length} cols): shared catalog CRUD enabled for role "nutritionist"`
  );
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runMigration().catch((err) => {
    console.error('[Hasura v1.0 Migration] FAILED:', err.message);
    process.exit(1);
  });
}
