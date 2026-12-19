import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserImportModal, parseCSV, parseCSVRows } from './UserImportModal';
import { startDemoSession, exitDemoSession } from '../../Providers/authProvider';
import demoDataProvider from '../../Providers/demoDataProvider';

let mockPermissions = { role: 'nutritionist', nutritionistId: 2 };

vi.mock('react-admin', () => ({
  useTranslate: () => (key, options) => (options && options._ ? options._ : key),
  usePermissions: () => ({ permissions: mockPermissions }),
  useNotify: () => vi.fn(),
  useRefresh: () => vi.fn(),
}));

describe('UserImportModal & RFC-4180 CSV Parsing', () => {
  beforeEach(() => {
    mockPermissions = { role: 'nutritionist', nutritionistId: 2 };
  });

  it('parses valid CSV text into structured patient objects', () => {
    const csv = `firstname,lastname,email,phone,gender,birthday,address
Mateo,Valencia,mateo.valencia@ejemplo.com,3001112233,M,1999-05-12,Envigado`;

    const records = parseCSV(csv, 2);
    expect(records.length).toBe(1);
    expect(records[0].firstname).toBe('Mateo');
    expect(records[0].lastname).toBe('Valencia');
    expect(records[0].email).toBe('mateo.valencia@ejemplo.com');
    expect(records[0].gender).toBe(true);
    expect(records[0].birthday).toBe('1999-05-12');
    expect(records[0].nutritionist_id).toBe(2);
    expect(records[0].isValid).toBe(true);
  });

  it('parses RFC-4180 quoted fields with commas and escaped quotes (""), and keeps empty birthday as null', () => {
    const csv = `firstname,lastname,email,phone,gender,birthday,address
Laura,Gómez,laura@ejemplo.com,3105556677,F,,"Calle 10, #20, Edificio ""El Sol"""`;

    const rows = parseCSVRows(csv);
    expect(rows[1][6]).toBe('Calle 10, #20, Edificio "El Sol"');

    const records = parseCSV(csv, 3);
    expect(records.length).toBe(1);
    expect(records[0].gender).toBe(false);
    expect(records[0].birthday).toBeNull();
    expect(records[0].address).toBe('Calle 10, #20, Edificio "El Sol"');
    expect(records[0].nutritionist_id).toBe(3);
  });

  it('supports optional nutritionist_id column or null for admin instead of hardcoding 1', () => {
    const adminCsv = `firstname,lastname,email,phone,gender,birthday,address,nutritionist_id
Camila,Rojas,camila@ejemplo.com,3000000000,F,1995-04-10,Medellín,7
Andrés,Pino,andres@ejemplo.com,3000000001,M,,Bogotá,`;

    const records = parseCSV(adminCsv, null);
    expect(records.length).toBe(2);
    expect(records[0].nutritionist_id).toBe(7);
    expect(records[1].nutritionist_id).toBeNull();
    expect(records[1].birthday).toBeNull();
  });

  it('marks records without valid email (including incomplete abc@) or name as invalid (BUG-008 / PAC-13)', () => {
    const mixedCsv = [
      'firstname,lastname,email,phone,gender,birthday,address',
      'Ana,López,ana.lopez@ejemplo.com,3001112233,F,1997-04-01,Bogotá',
      'Carlos,Ruiz,carlos.ruiz@clinica.co,3004445566,M,1995-09-12,Cali',
      ',SinNombre,valido@ejemplo.com,123,F,,Dirección',
      'Pedro,Incompleto,abc@,456,M,,Dirección',
    ].join('\n');

    const records = parseCSV(mixedCsv, 2);
    expect(records.length).toBe(4);
    expect(records.filter((r) => r.isValid)).toHaveLength(2);
    expect(records.filter((r) => !r.isValid)).toHaveLength(2);
    expect(records[2].isValid).toBe(false);
    expect(records[3].isValid).toBe(false);
  });

  it('imports CSV strictly into local demoDataProvider with zero Hasura network calls during Demo Mode (BUG-001 / PAC-12)', async () => {
    startDemoSession();
    const before = await demoDataProvider.getList('user', {
      pagination: { page: 1, perPage: 100 },
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    try {
      render(<UserImportModal open={true} onClose={vi.fn()} />);

      const dropzone = screen.getByTestId('csv-dropzone');
      const bomCsv = `\uFEFFfirstname,lastname,email,phone,gender,birthday,address\nLucía,DemoQA,lucia.demoqa@ejemplo.com,+573001239999,F,1999-01-10,Medellín`;
      const file = new File([bomCsv], 'demo_bom.csv', { type: 'text/csv' });

      fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
      await screen.findByText('demo_bom.csv');

      const importBtn = screen.getByRole('button', { name: /Confirmar e Importar/i });
      await waitFor(() => expect(importBtn).not.toBeDisabled());
      fireEvent.click(importBtn);

      await screen.findByText(/Se registraron 1 pacientes/i);
      expect(fetchSpy).not.toHaveBeenCalled();

      const after = await demoDataProvider.getList('user', {
        pagination: { page: 1, perPage: 100 },
      });
      expect(after.total).toBe(before.total + 1);
      expect(after.data.some((u) => u.email === 'lucia.demoqa@ejemplo.com')).toBe(true);
    } finally {
      fetchSpy.mockRestore();
      exitDemoSession();
    }
  });

  it('revokes object URL on template download', () => {
    const createSpy = vi.fn(() => 'blob:mock-template-url');
    const revokeSpy = vi.fn();
    globalThis.URL.createObjectURL = createSpy;
    globalThis.URL.revokeObjectURL = revokeSpy;
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<UserImportModal open={true} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText(/Descargar Plantilla CSV/i));

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-template-url');
    clickSpy.mockRestore();
  });

  it('handles drag-and-drop file upload and displays count banner when > 10 rows', async () => {
    mockPermissions = { role: 'admin' };
    render(<UserImportModal open={true} onClose={vi.fn()} />);

    const dropzone = screen.getByTestId('csv-dropzone');
    const fileInput = dropzone.querySelector('input[type="file"]');
    expect(fileInput).toHaveClass('sr-only');
    expect(fileInput.getAttribute('style')).toBeNull();
    expect(
      screen.getByRole('dialog', { name: /Carga Masiva de Pacientes/i })
    ).toBeInTheDocument();
    fireEvent.dragOver(dropzone);
    fireEvent.dragLeave(dropzone);

    const rows = Array.from({ length: 12 }, (_, idx) =>
      `Atleta${idx + 1},Apellido${idx + 1},atleta${idx + 1}@ejemplo.com,30012345${idx},M,,Calle ${idx}`
    );
    const csvContent = ['firstname,lastname,email,phone,gender,birthday,address', ...rows].join('\n');
    const file = new File([csvContent], 'lote_atletas.csv', { type: 'text/csv' });

    fireEvent.drop(dropzone, {
      dataTransfer: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByText('lote_atletas.csv')).toBeInTheDocument();
    });

    expect(
      await screen.findByText(/Mostrando las primeras 10 filas de 12 registros/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /VISTA PREVIA/i })
    ).toHaveAttribute('tabindex', '0');
    expect(
      document.querySelectorAll('thead th[scope="col"]').length
    ).toBe(5);
    expect(screen.getAllByText('Válido').length).toBe(10);
  });

  it('uses getHasuraHeaders({ includeContentType: true }) with Bearer JWT when executing import', async () => {
    window.localStorage.setItem('anthropometry_jwt', 'mock-jwt-token');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: () => Promise.resolve({ data: { insert_user: { affected_rows: 1 } } }),
    });

    render(<UserImportModal open={true} onClose={vi.fn()} />);

    const dropzone = screen.getByTestId('csv-dropzone');
    const csvContent = [
      'firstname,lastname,email,phone,gender,birthday,address',
      'Sofia,Restrepo,sofia@ejemplo.com,3009998877,F,,Medellin',
    ].join('\n');
    const file = new File([csvContent], 'sofia.csv', { type: 'text/csv' });

    fireEvent.drop(dropzone, { dataTransfer: { files: [file] } });
    await screen.findByText('sofia.csv');

    const importBtn = screen.getByRole('button', { name: /Confirmar e Importar/i });
    await waitFor(() => expect(importBtn).not.toBeDisabled());
    fireEvent.click(importBtn);

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    const [, requestInit] = fetchSpy.mock.calls[0];
    expect(requestInit.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer mock-jwt-token',
    });

    fetchSpy.mockRestore();
    window.localStorage.removeItem('anthropometry_jwt');
  });

  it('renders dialog fullScreen on mobile viewports (<= 599px)', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('max-width:599.95px'),
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    render(<UserImportModal open={true} onClose={vi.fn()} />);
    expect(document.querySelector('.MuiDialog-paperFullScreen')).toBeInTheDocument();

    window.matchMedia = originalMatchMedia;
  });
});
