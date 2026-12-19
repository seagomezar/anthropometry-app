import { buildFields, buildVariables } from 'ra-data-hasura';

/**
 * Normalizes a search pattern for SQL LIKE / ILIKE queries so values are
 * wrapped cleanly in single `%...%` wildcards without duplicating `%`.
 */
export const formatLikeWildcard = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().replace(/^%+/, '').replace(/%+$/, '');
  return trimmed ? `%${trimmed}%` : '';
};

const sanitizeFilterObject = (filter = {}) => {
  if (!filter || typeof filter !== 'object') return filter;
  return Object.entries(filter).reduce((acc, [key, value]) => {
    if (typeof value === 'string' && (key.includes('@_ilike') || key.includes('@_like'))) {
      const core = value.trim().replace(/^%+/, '').replace(/%+$/, '');
      if (core.length > 0) {
        acc[key] = core;
      }
      return acc;
    }
    acc[key] = value;
    return acc;
  }, {});
};

const ensureWildcardsInWhere = (node) => {
  if (Array.isArray(node)) {
    return node.map(ensureWildcardsInWhere);
  }
  if (!node || typeof node !== 'object') {
    return node;
  }
  return Object.entries(node).reduce((acc, [key, value]) => {
    if ((key === '_ilike' || key === '_like') && typeof value === 'string') {
      acc[key] = formatLikeWildcard(value);
    } else {
      acc[key] = ensureWildcardsInWhere(value);
    }
    return acc;
  }, {});
};

const BLOCKED_SCALAR_FIELDS = {
  nutritionist: new Set(['password']),
  user: new Set(['password']),
};

export const customBuildFields = (type, fetchType) => {
  const fields = buildFields(type, fetchType);
  const blocked = BLOCKED_SCALAR_FIELDS[type?.name];
  if (!blocked || !Array.isArray(fields)) {
    return fields;
  }
  return fields.filter((node) => !blocked.has(node?.name?.value));
};

export const customBuildVariables =
  (introspectionResults) => (resource, aorFetchType, params, queryType) => {
    const normalizedParams = params?.filter
      ? { ...params, filter: sanitizeFilterObject(params.filter) }
      : params;

    const built = buildVariables(introspectionResults)(
      resource,
      aorFetchType,
      normalizedParams,
      queryType
    );

    if (built && built.where) {
      return {
        ...built,
        where: ensureWildcardsInWhere(built.where),
      };
    }
    return built;
  };
