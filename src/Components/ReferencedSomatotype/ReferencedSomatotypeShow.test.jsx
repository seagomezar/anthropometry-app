import React from 'react';
import { render, screen } from '@testing-library/react';
import { AdminContext, RecordContextProvider, ResourceContextProvider } from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { ReferencedSomatotypeShow } from './ReferencedSomatotypeShow';
import { classifySomatotypeProfile } from './MorphologicalAnalysis';
import { i18nProvider } from '../../Providers/i18nProvider';
import { vintageTheme } from '../../theme/vintageTheme';

const mockSomatotype = {
  id: 17,
  sport: 'Ciclismo de Ruta',
  gender: true,
  endomorph: 2.1,
  mesomorph: 5.4,
  ectomorph: 3.2,
  x: 1.1,
  y: 5.5,
};

const renderWithContext = (record = mockSomatotype) => {
  return render(
    <AdminContext
      dataProvider={{ getOne: () => Promise.resolve({ data: record }) }}
      i18nProvider={i18nProvider}
    >
      <ThemeProvider theme={vintageTheme}>
        <ResourceContextProvider value="referenced_somatotype">
          <RecordContextProvider value={record}>
            <ReferencedSomatotypeShow id={record.id} />
          </RecordContextProvider>
        </ResourceContextProvider>
      </ThemeProvider>
    </AdminContext>
  );
};

describe('ReferencedSomatotypeShow & MorphologicalAnalysis', () => {
  test('renders sport-neutral somatotype header, metric cards, and Atelier branding without legacy artifacts', async () => {
    const { container } = renderWithContext(mockSomatotype);

    expect(await screen.findByText('Ciclismo de Ruta')).toBeInTheDocument();
    expect(await screen.findByText(/ID #17/)).toBeInTheDocument();
    expect(await screen.findByText(/MASCULINO/i)).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: /GRÁFICO DE SOMATOCARTA/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /GRÁFICO DE SOMATOCARTA \(\+1\.10, \+5\.50\)/i })
    ).toBeInTheDocument();
    expect(container.querySelector('#atelierDotGrid')).not.toBeInTheDocument();
    expect(await screen.findByText('2.10')).toBeInTheDocument();
    expect(await screen.findByText('5.40')).toBeInTheDocument();
    expect(await screen.findByText('3.20')).toBeInTheDocument();
    expect(await screen.findByText(/Análisis Morfológico/i)).toBeInTheDocument();
    expect(await screen.findByText(/Mesomorfo Predominante/i)).toBeInTheDocument();
    expect(await screen.findByText(/Atelier Antropometría/i)).toBeInTheDocument();

    // Verify all legacy Stitch/underwater/Vitality/Unsplash artifacts are gone
    expect(screen.queryByText(/inmersiones prolongadas/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/flotabilidad neutra/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/CERTIFICACIÓN VITALITY/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/OBJETIVO: 5\.5/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\+0\.42 PARA META/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/2024-X/i)).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('images.unsplash.com');
  });

  test('renders 0 coordinates (0, 0) and 0 components accurately without falsy fallback overwrite', async () => {
    const zeroOriginRecord = {
      id: 21,
      sport: 'Gimnasia Artística',
      gender: false,
      endomorph: 0,
      mesomorph: 0,
      ectomorph: 0,
      x: 0,
      y: 0,
    };

    renderWithContext(zeroOriginRecord);

    expect(await screen.findByText('Gimnasia Artística')).toBeInTheDocument();
    expect(await screen.findByText(/FEMENINO/i)).toBeInTheDocument();
    expect(await screen.findByText(/X: 0\.00 \| Y: 0\.00/i)).toBeInTheDocument();
    expect((await screen.findAllByText('0.00')).length).toBe(3);

    // Must never overwrite 0 with -0.85, 2.93, 4.33, 5.08, 2.15
    expect(screen.queryByText(/-0\.85/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2\.93/)).not.toBeInTheDocument();
    expect(screen.queryByText(/4\.33/)).not.toBeInTheDocument();

    const plotPoint = screen.getByTestId('somatocarta-plot-point');
    expect(plotPoint).toHaveAttribute('cx', '250');
    expect(plotPoint).toHaveAttribute('cy', '200');
  });

  test('tightens SomatocartaSVG viewBox and safely clamps outlier coordinates inside viewport', async () => {
    const outlierRecord = {
      id: 22,
      sport: 'Halterofilia',
      gender: true,
      endomorph: 1.5,
      mesomorph: 9.5,
      ectomorph: 0.5,
      x: -14,
      y: 17,
    };

    const { container } = renderWithContext(outlierRecord);
    await screen.findByText('Halterofilia');

    const svg = container.querySelector('svg[role="img"]');
    expect(svg).toHaveAttribute('viewBox', '35 -10 430 385');

    const plotPoint = screen.getByTestId('somatocarta-plot-point');
    expect(Number(plotPoint.getAttribute('cx'))).toBeGreaterThanOrEqual(50);
    expect(Number(plotPoint.getAttribute('cx'))).toBeLessThanOrEqual(450);
    expect(Number(plotPoint.getAttribute('cy'))).toBeGreaterThanOrEqual(38);
    expect(Number(plotPoint.getAttribute('cy'))).toBeLessThanOrEqual(326);

    // Header exposes single labeled edit link
    const editLinks = screen.getAllByRole('link', { name: /Editar/i });
    expect(editLinks).toHaveLength(1);
    expect(editLinks[0]).toHaveAttribute('href', '#/referenced_somatotype/22');
  });

  test('prevents plot marker halo from overlapping MESOMORFO vertex label at extreme mesomorphy (1, 9, 1) (BUG-017)', async () => {
    const extremeMesoRecord = {
      id: 23,
      sport: 'Gimnasia Anillas',
      gender: true,
      endomorph: 1.0,
      mesomorph: 9.0,
      ectomorph: 1.0,
      x: 0.0,
      y: 16.0,
    };

    renderWithContext(extremeMesoRecord);
    await screen.findByText('Gimnasia Anillas');

    const mesoLabel = screen.getByTestId('somatocarta-label-meso');
    const plotPoint = screen.getByTestId('somatocarta-plot-point');
    const mesoBaselineY = Number(mesoLabel.getAttribute('y'));
    const plotCenterY = Number(plotPoint.getAttribute('cy'));
    const haloRadius = 12;

    expect(plotCenterY - haloRadius).toBeGreaterThan(mesoBaselineY + 8);
  });

  test('classifies dominant and co-dominant Heath-Carter profiles accurately', () => {
    expect(classifySomatotypeProfile(3, 3, 3)).toBe('central');
    expect(classifySomatotypeProfile(6, 3, 1.5)).toBe('endomorph');
    expect(classifySomatotypeProfile(2, 6, 2)).toBe('mesomorph');
    expect(classifySomatotypeProfile(1.5, 2.5, 6)).toBe('ectomorph');
    expect(classifySomatotypeProfile(5.0, 5.2, 1.8)).toBe('meso_endo');
    expect(classifySomatotypeProfile(1.5, 4.8, 4.6)).toBe('meso_ecto');
  });
});
