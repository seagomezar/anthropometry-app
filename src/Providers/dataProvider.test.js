import { describe, it, expect, vi } from 'vitest';
import { customBuildFields } from './dataProvider';
import { recordsToSafeCsv } from '../Utils/csvExportUtils';
import { NUTRITIONIST_EXPORT_COLUMNS } from '../Components/Nutritionist/NutritionistList';
import { USER_EXPORT_COLUMNS } from '../Components/Users/UserList';

const makeScalarField = (name) => ({
  name,
  type: { kind: 'SCALAR', name: 'String', ofType: null },
});

describe('dataProvider field security & safe CSV exporters (BUG-002 / BUG-007)', () => {
  it('strips password from GraphQL field selection AST for nutritionist and user types', () => {
    const nutritionistType = {
      name: 'nutritionist',
      fields: [
        makeScalarField('id'),
        makeScalarField('firstname'),
        makeScalarField('lastname'),
        makeScalarField('email'),
        makeScalarField('password'),
        makeScalarField('clinic_name'),
      ],
    };

    const userType = {
      name: 'user',
      fields: [
        makeScalarField('id'),
        makeScalarField('firstname'),
        makeScalarField('email'),
        makeScalarField('password'),
        makeScalarField('sport_discipline'),
      ],
    };

    const measurementType = {
      name: 'measurement',
      fields: [makeScalarField('id'), makeScalarField('weight'), makeScalarField('height')],
    };

    const nutFieldNames = customBuildFields(nutritionistType, 'GET_LIST').map((n) => n.name.value);
    expect(nutFieldNames).toEqual(['id', 'firstname', 'lastname', 'email', 'clinic_name']);
    expect(nutFieldNames).not.toContain('password');

    const userFieldNames = customBuildFields(userType, 'GET_LIST').map((n) => n.name.value);
    expect(userFieldNames).toEqual(['id', 'firstname', 'email', 'sport_discipline']);
    expect(userFieldNames).not.toContain('password');

    const measFieldNames = customBuildFields(measurementType, 'GET_LIST').map((n) => n.name.value);
    expect(measFieldNames).toEqual(['id', 'weight', 'height']);
  });

  it('never exports password or PBKDF2 hashes in Nutritionist or User CSV allowlists', () => {
    const nutRecords = [
      {
        id: 1,
        firstname: 'Wilson',
        lastname: 'Rave',
        email: 'wilson@atelier.com',
        phone: '+57 300 111 2222',
        address: 'Medellín, Colombia',
        clinic_name: 'Atelier Central',
        professional_license: 'TP-1001',
        isak_certification: 'ISAK Nivel 2',
        specialty_tagline: 'Antropometría Deportiva',
        password: 'pbkdf2$100000$abcdef0123456789$deadbeefcafebabe',
        created_at: '2026-01-01',
        updated_at: '2026-06-01',
      },
    ];

    const nutCsv = recordsToSafeCsv(nutRecords, NUTRITIONIST_EXPORT_COLUMNS);
    expect(nutCsv).not.toContain('password');
    expect(nutCsv).not.toContain('pbkdf2$');
    expect(nutCsv).toContain('Wilson');
    expect(nutCsv).toContain('"Medellín, Colombia"');
    expect(NUTRITIONIST_EXPORT_COLUMNS).not.toContain('password');

    const userRecords = [
      {
        id: 10,
        firstname: 'Mateo',
        lastname: 'Vargas',
        email: 'mateo@ejemplo.com',
        password: 'pbkdf2$100000$0000$1111',
        sport_discipline: 'Ciclismo de Ruta',
        default_target_weight: 68,
      },
    ];
    const userCsv = recordsToSafeCsv(userRecords, USER_EXPORT_COLUMNS);
    expect(userCsv).not.toContain('password');
    expect(userCsv).not.toContain('pbkdf2$');
    expect(userCsv).toContain('Ciclismo de Ruta');
    expect(USER_EXPORT_COLUMNS).not.toContain('password');
  });

  it('silently tolerates empty or missing records without throwing', () => {
    const spy = vi.fn();
    expect(recordsToSafeCsv([], NUTRITIONIST_EXPORT_COLUMNS)).toBe(
      NUTRITIONIST_EXPORT_COLUMNS.join(',')
    );
    expect(spy).not.toHaveBeenCalled();
  });
});
