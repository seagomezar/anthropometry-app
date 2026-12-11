import { describe, it, expect, vi } from 'vitest';
import { resolveReferenceQuery } from './referenceResolver';

const createMockDataProvider = () => ({
  getList: vi.fn(async (resource, params) => {
    if (resource === 'user') {
      const allUsers = [
        { id: 10, firstname: 'María', lastname: 'Gómez', nutritionist_id: 5 },
        { id: 11, firstname: 'Carlos', lastname: 'Pérez', nutritionist_id: 5 },
        { id: 12, firstname: 'Carlos', lastname: 'Ruiz', nutritionist_id: 5 },
        { id: 13, firstname: 'Sofía', lastname: 'Díaz', nutritionist_id: 99 },
      ];
      const filtered = params?.filter?.nutritionist_id
        ? allUsers.filter((u) => u.nutritionist_id === params.filter.nutritionist_id)
        : allUsers;
      return { data: filtered, total: filtered.length };
    }
    if (resource === 'referenced_somatotype') {
      return {
        data: [
          { id: 1, sport: 'Fútbol', gender: true },
          { id: 2, sport: 'Fútbol', gender: false },
          { id: 3, sport: 'Natación', gender: false },
        ],
        total: 3,
      };
    }
    return { data: [], total: 0 };
  }),
});

describe('referenceResolver', () => {
  it('resolves accent-insensitive patient match while enforcing nutritionist isolation', async () => {
    const dataProvider = createMockDataProvider();
    const res = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'user_id',
      query: 'maria gomez',
      permissions: { role: 'nutritionist', nutritionistId: 5 },
    });

    expect(res.status).toBe('matched');
    expect(res.match.id).toBe(10);
    expect(dataProvider.getList).toHaveBeenCalledWith(
      'user',
      expect.objectContaining({ filter: { nutritionist_id: 5 } })
    );

    const otherNutPatient = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'user_id',
      query: 'Sofía Díaz',
      permissions: { role: 'nutritionist', nutritionistId: 5 },
    });
    expect(otherNutPatient.status).toBe('not_found');
  });

  it('returns ambiguous candidates when multiple patients share the same spoken first name', async () => {
    const dataProvider = createMockDataProvider();
    const res = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'user_id',
      query: 'Carlos',
      permissions: { role: 'nutritionist', nutritionistId: 5 },
    });

    expect(res.status).toBe('ambiguous');
    expect(res.candidates.map((c) => c.id)).toEqual([11, 12]);
  });

  it('disambiguates reference somatotype by spoken gender', async () => {
    const dataProvider = createMockDataProvider();

    const both = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'referenced_somatotype_id',
      query: 'fútbol',
    });
    expect(both.status).toBe('ambiguous');
    expect(both.candidates).toHaveLength(2);

    const female = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'referenced_somatotype_id',
      query: 'fútbol femenino',
    });
    expect(female.status).toBe('matched');
    expect(female.match.id).toBe(2);
  });

  it('blocks nutritionist_id lookup when caller is a nutritionist', async () => {
    const dataProvider = createMockDataProvider();
    const res = await resolveReferenceQuery({
      dataProvider,
      fieldKey: 'nutritionist_id',
      query: 'Ana',
      permissions: { role: 'nutritionist', nutritionistId: 5 },
    });
    expect(res.status).toBe('forbidden');
  });
});
