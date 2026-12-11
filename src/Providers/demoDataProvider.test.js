import { describe, it, expect, beforeEach, vi } from 'vitest';
import demoDataProvider, {
  DEMO_DB_STORAGE_KEY,
  resetDemoDatabase,
  getDemoNutritionistProfile,
  updateDemoNutritionistProfile,
} from './demoDataProvider';

describe('demoDataProvider — In-Browser $0 Interactive Laboratory', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('seeds 4 multi-sport athletes, 6 longitudinal controls (Level 1 & Level 2 Kerr), and 7 reference somatotypes in sessionStorage without network calls', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch');

    const users = await demoDataProvider.getList('user', {
      pagination: { page: 1, perPage: 25 },
      sort: { field: 'id', order: 'ASC' },
      filter: {},
    });
    expect(users.total).toBe(4);
    expect(users.data.map((u) => `${u.firstname} ${u.lastname}`)).toEqual([
      'Mateo Vargas',
      'Sofía Castellanos',
      'Lucas Andrade',
      'Valentina Ríos',
    ]);

    const measurements = await demoDataProvider.getList('measurement', {
      pagination: { page: 1, perPage: 25 },
      sort: { field: 'evaluation_date', order: 'DESC' },
      filter: {},
    });
    expect(measurements.total).toBe(6);
    // Verify Kerr Level 2 fields and custom targets exist on Mateo's Control #2
    const mateoLatest = measurements.data.find((m) => m.id === 2);
    expect(mateoLatest.prm_head).toBeGreaterThan(50);
    expect(mateoLatest.height_sitting).toBeGreaterThan(80);
    expect(mateoLatest.dm_biacromial).toBeGreaterThan(30);
    expect(mateoLatest.dm_biiliocristal).toBeGreaterThan(20);
    expect(mateoLatest.prm_wrist).toBeGreaterThan(14);
    expect(mateoLatest.target_fat_pct).toBe(7.2);

    const refs = await demoDataProvider.getList('referenced_somatotype', {
      pagination: { page: 1, perPage: 25 },
      sort: { field: 'id', order: 'ASC' },
      filter: {},
    });
    expect(refs.total).toBe(7);

    expect(sessionStorage.getItem(DEMO_DB_STORAGE_KEY)).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('supports @_ilike, @_eq, nested Hasura operators, sorting, and pagination in getList & getManyReference', async () => {
    const searchRes = await demoDataProvider.getList('user', {
      pagination: { page: 1, perPage: 10 },
      sort: { field: 'firstname', order: 'ASC' },
      filter: { 'firstname@_ilike': '%sofía%' },
    });
    expect(searchRes.total).toBe(1);
    expect(searchRes.data[0].lastname).toBe('Castellanos');

    const nestedRes = await demoDataProvider.getList('referenced_somatotype', {
      pagination: { page: 1, perPage: 2 },
      sort: { field: 'sport', order: 'ASC' },
      filter: { sport: { _ilike: '%ciclismo%' } },
    });
    expect(nestedRes.total).toBe(1);
    expect(nestedRes.data[0].sport).toBe('Ciclismo de Ruta Élite');

    const mateoControls = await demoDataProvider.getManyReference('measurement', {
      target: 'user_id',
      id: '1',
      pagination: { page: 1, perPage: 10 },
      sort: { field: 'control', order: 'DESC' },
      filter: {},
    });
    expect(mateoControls.total).toBe(2);
    expect(mateoControls.data[0].control).toBe(2);
    expect(mateoControls.data[1].control).toBe(1);
  });

  it('supports getOne (numeric & string IDs), getMany, create, update, updateMany, delete, deleteMany, and profile letterhead persistence', async () => {
    // String ID lookup (as passed by useParams() in /results/:measurementId)
    const one = await demoDataProvider.getOne('measurement', { id: '2' });
    expect(one.data.id).toBe(2);

    const many = await demoDataProvider.getMany('user', { ids: [1, '4'] });
    expect(many.data.map((u) => u.id)).toEqual([1, 4]);

    const created = await demoDataProvider.create('user', {
      data: {
        nutritionist_id: 1,
        firstname: 'Camila',
        lastname: 'Ospina',
        sport_discipline: 'Patinaje de Velocidad',
        gender: false,
      },
    });
    expect(created.data.id).toBe(5);

    const updated = await demoDataProvider.update('user', {
      id: 5,
      data: { default_target_fat_pct: 15.2 },
    });
    expect(updated.data.default_target_fat_pct).toBe(15.2);

    await demoDataProvider.updateMany('user', {
      ids: [1, 5],
      data: { address: 'Sede Olímpica' },
    });
    expect((await demoDataProvider.getOne('user', { id: 1 })).data.address).toBe('Sede Olímpica');

    // Demo specialist profile reflects 5 assigned athletes now
    const profileBefore = getDemoNutritionistProfile(1);
    expect(profileBefore.users_aggregate.aggregate.count).toBe(5);

    const updatedProfile = updateDemoNutritionistProfile({
      id: 1,
      clinic_name: 'Clínica Deportiva Personalizada',
      professional_license: 'TP-55555',
    });
    expect(updatedProfile.clinic_name).toBe('Clínica Deportiva Personalizada');
    expect(
      (await demoDataProvider.getOne('nutritionist', { id: 1 })).data.professional_license
    ).toBe('TP-55555');

    await demoDataProvider.delete('user', { id: 5 });
    expect((await demoDataProvider.getList('user')).total).toBe(4);

    await demoDataProvider.deleteMany('referenced_somatotype', { ids: [6, 7] });
    expect((await demoDataProvider.getList('referenced_somatotype')).total).toBe(5);

    resetDemoDatabase();
    expect((await demoDataProvider.getList('referenced_somatotype')).total).toBe(7);
  });
});
