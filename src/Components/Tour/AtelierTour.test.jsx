import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AtelierTour, TOUR_STORAGE_KEY } from './AtelierTour';

vi.mock('react-admin', () => ({
  useTranslate: () => (key, options) => {
    if (options && options._) return options._;
    return key;
  },
}));

describe('AtelierTour Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders step 1 with accessible dialog title, semantic highlights list, and step buttons', () => {
    render(<AtelierTour open={true} onClose={vi.fn()} />);
    expect(
      screen.getByRole('dialog', {
        name: /Bienvenido al Atelier de Antropometría/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Paso 1 de 6/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /Paso 1 de 6/i })).toBeInTheDocument();
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);

    const step1Dot = screen.getByRole('button', { name: /Ir al paso 1/i });
    const step3Dot = screen.getByRole('button', { name: /Ir al paso 3/i });
    expect(step1Dot).toHaveAttribute('type', 'button');
    expect(step1Dot).toHaveAttribute('aria-current', 'step');
    expect(step3Dot).not.toHaveAttribute('aria-current');

    fireEvent.click(step3Dot);
    expect(step3Dot).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/Paso 3 de 6/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Siguiente/i })).toBeInTheDocument();
  });

  it('advances through steps without Radar mention on step 4 and finishes', () => {
    const handleClose = vi.fn();
    render(<AtelierTour open={true} onClose={handleClose} />);

    // Step 2
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 2 de 6/i)).toBeInTheDocument();

    // Step 3
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 3 de 6/i)).toBeInTheDocument();

    // Step 4 - verify nonexistent Radar chart mention is removed
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 4 de 6/i)).toBeInTheDocument();
    expect(screen.getByText(/Analítica & Somatocarta/i)).toBeInTheDocument();
    expect(screen.queryByText(/Radar/i)).not.toBeInTheDocument();

    // Step 5
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 5 de 6/i)).toBeInTheDocument();

    // Step 6
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 6 de 6/i)).toBeInTheDocument();

    const finishBtn = screen.getByRole('button', { name: /Comenzar a Trabajar/i });
    fireEvent.click(finishBtn);
    expect(handleClose).toHaveBeenCalled();
  });

  it('persists completion in localStorage when skipping or finishing an automatic tour (isAutomatic=true)', () => {
    const handleClose = vi.fn();
    render(<AtelierTour open={true} isAutomatic={true} onClose={handleClose} />);

    // Without checking dontShowAgain, skipping initial auto-tour must persist completion
    const closeBtn = screen.getByLabelText(/Saltar Tutorial/i);
    fireEvent.click(closeBtn);
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('true');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('saves completion to localStorage when dontShowAgain is checked on manual tour', () => {
    const handleClose = vi.fn();
    render(<AtelierTour open={true} isAutomatic={false} onClose={handleClose} />);

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    const closeBtn = screen.getByLabelText(/Saltar Tutorial/i);
    fireEvent.click(closeBtn);
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('true');
  });
});
