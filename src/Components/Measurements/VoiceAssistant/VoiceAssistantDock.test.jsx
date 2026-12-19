import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  AdminContext,
  RecordContextProvider,
  ResourceContextProvider,
  SimpleForm,
} from 'react-admin';
import { ThemeProvider } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { vintageTheme } from '../../../theme/vintageTheme';
import { i18nProvider } from '../../../Providers/i18nProvider';
import { resetFeatures, setFeatureEnabled } from '../../../config/features';
import { MeasurementCreate } from '../MeasurementCreate';
import { MeasurementEdit } from '../MeasurementEdit';
import { VoiceAssistantDock } from './VoiceAssistantDock';
import { MeasurementFormFields } from '../MeasurementFormFields';

const mockMeasurement = {
  id: 1,
  user_id: 1,
  nutritionist_id: 1,
  height: 180,
  weight: 75,
};

const createTestDataProvider = () => ({
  getOne: vi.fn(() => Promise.resolve({ data: mockMeasurement })),
  getList: vi.fn((resource) => {
    if (resource === 'user') {
      return Promise.resolve({
        data: [{ id: 7, firstname: 'Lucía', lastname: 'Mendoza' }],
        total: 1,
      });
    }
    return Promise.resolve({ data: [], total: 0 });
  }),
  getMany: vi.fn(() => Promise.resolve({ data: [], total: 0 })),
});

const renderInAdmin = (ui, dataProvider = createTestDataProvider()) =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AdminContext dataProvider={dataProvider} i18nProvider={i18nProvider}>
        <ThemeProvider theme={vintageTheme}>
          <ResourceContextProvider value="measurement">
            <RecordContextProvider value={mockMeasurement}>{ui}</RecordContextProvider>
          </ResourceContextProvider>
        </ThemeProvider>
      </AdminContext>
    </MemoryRouter>
  );

describe('VoiceAssistantDock integration with Measurement forms', () => {
  beforeEach(() => {
    resetFeatures();
    vi.restoreAllMocks();
  });

  it('renders in MeasurementCreate and MeasurementEdit when voice_assistant feature is enabled and hides when disabled', async () => {
    const { unmount } = renderInAdmin(<MeasurementCreate />);
    expect(await screen.findByTestId('voice-assistant-dock')).toBeInTheDocument();
    unmount();

    const { unmount: unmountEdit } = renderInAdmin(<MeasurementEdit id={1} />);
    expect(await screen.findByTestId('voice-assistant-dock')).toBeInTheDocument();
    unmountEdit();

    setFeatureEnabled('voice_assistant', false);
    renderInAdmin(<MeasurementCreate />);
    await screen.findByText('Sección A: Datos Administrativos & Generales');
    expect(screen.queryByTestId('voice-assistant-dock')).not.toBeInTheDocument();
  });

  it('falls back to Web Speech when WebGPU is unavailable, fills form fields live, and supports Undo', async () => {
    setFeatureEnabled('voice_assistant', false);
    let activeRecognition = null;
    class MockSpeechRecognition {
      constructor() {
        this.continuous = false;
        this.interimResults = false;
        this.lang = '';
        activeRecognition = this;
      }
      start() {
        this.onstart?.();
      }
      stop() {}
      abort() {}
    }

    const detectCapabilities = vi.fn().mockResolvedValue({
      hasWebGPU: false,
      canUseGemma4: false,
      hasWebSpeech: true,
      hasMediaDevices: true,
      hasSpeechSynthesis: false,
      recommendedEngine: 'webspeech',
      recommendedDtype: 'q4',
      modelCached: false,
    });

    const { container } = renderInAdmin(
      <SimpleForm defaultValues={{}}>
        <VoiceAssistantDock
          assistantOverrides={{
            detectCapabilities,
            speechRecognitionCtor: MockSpeechRecognition,
          }}
        />
        <MeasurementFormFields />
      </SimpleForm>
    );

    const startBtn = await screen.findByRole('button', { name: /Iniciar dictado/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(activeRecognition).not.toBeNull();
    });

    // Simulate a live Spanish free-dictation phrase covering Sections A, B, and F
    await act(async () => {
      activeRecognition.onresult({
        resultIndex: 0,
        results: [
          Object.assign(
            [{ transcript: 'peso 73.4, talla 1.76, pliegue tríceps 11.8, presión arterial 120 sobre 80' }],
            { isFinal: true }
          ),
        ],
      });
    });

    await waitFor(() => {
      expect(container.querySelector('input[name="weight"]')).toHaveValue(73.4);
      expect(container.querySelector('input[name="height"]')).toHaveValue(176);
      expect(container.querySelector('input[name="plg_triceps"]')).toHaveValue(11.8);
      expect(container.querySelector('input[name="blood_pressure"]')).toHaveValue('120/80');
    });

    // Undo should revert the latest dictated batch cleanly
    const undoBtn = screen.getByRole('button', { name: /Deshacer/i });
    fireEvent.click(undoBtn);

    await waitFor(() => {
      expect(container.querySelector('input[name="plg_triceps"]')).toHaveValue(null);
      expect(container.querySelector('input[name="blood_pressure"]')).toHaveValue('');
    });
  });

  it('handles Gemma 4 WebGPU consent, download progress, worker inference, and disambiguation taps', async () => {
    setFeatureEnabled('voice_assistant', false);
    let mockWorkerInstance = null;
    let vadCallbacks = null;

    class MockWorker {
      constructor() {
        this.onmessage = null;
        this.onerror = null;
        this.posted = [];
        mockWorkerInstance = this;
      }
      postMessage(msg) {
        this.posted.push(msg);
      }
      terminate() {}
    }

    const createVAD = vi.fn((cbs) => {
      vadCallbacks = cbs;
      return {
        start: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
        resume: vi.fn(),
        stop: vi.fn(),
        flush: vi.fn(),
        setMutedForTTS: vi.fn(),
      };
    });

    const detectCapabilities = vi.fn().mockResolvedValue({
      hasWebGPU: true,
      hasShaderF16: true,
      canUseGemma4: true,
      hasWebSpeech: true,
      hasMediaDevices: true,
      hasSpeechSynthesis: false,
      recommendedEngine: 'gemma4',
      recommendedDtype: 'q4f16',
      modelCached: false,
    });

    const { container } = renderInAdmin(
      <SimpleForm defaultValues={{}}>
        <VoiceAssistantDock
          assistantOverrides={{
            detectCapabilities,
            createWorker: () => new MockWorker(),
            createVAD,
          }}
        />
        <MeasurementFormFields />
      </SimpleForm>
    );

    // Clicking start opens first-time download consent dialog
    const startBtn = await screen.findByRole('button', { name: /Iniciar dictado/i });
    fireEvent.click(startBtn);

    const confirmBtn = await screen.findByRole('button', {
      name: /Descargar y usar Gemma 4/i,
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockWorkerInstance).not.toBeNull();
      expect(mockWorkerInstance.posted[0].type).toBe('LOAD_MODEL');
      expect(mockWorkerInstance.posted[0].payload.dtype).toBe('q4f16');
    });

    // Simulate download progress -> ready
    await act(async () => {
      mockWorkerInstance.onmessage({
        data: { type: 'LOAD_PROGRESS', payload: { progress: 45, file: 'decoder_q4f16.onnx' } },
      });
    });
    expect(screen.getByText(/decoder_q4f16\.onnx \(45%\)/i)).toBeInTheDocument();

    await act(async () => {
      mockWorkerInstance.onmessage({
        data: { type: 'MODEL_READY', payload: { modelId: 'onnx-community/gemma-4-E2B-it-ONNX', dtype: 'q4f16' } },
      });
    });

    await waitFor(() => {
      expect(vadCallbacks).not.toBeNull();
    });

    // Simulate VAD emitting a 16kHz PCM audio clip -> sent to Gemma 4 Worker
    await act(async () => {
      vadCallbacks.onUtterance(new Float32Array([0.1, -0.1, 0.2]));
    });
    expect(mockWorkerInstance.posted.some((m) => m.type === 'INFER_AUDIO')).toBe(true);

    // Simulate Gemma 4 returning JSON with a measurement + an ambiguous anatomical term ("muslo 40")
    await act(async () => {
      mockWorkerInstance.onmessage({
        data: {
          type: 'INFER_RESULT',
          payload: {
            requestId: 1,
            rawText: JSON.stringify({
              transcript: 'cintura 82, muslo 40',
              updates: [{ field: 'prm_waist', value: 82 }],
              lookups: {},
              command: null,
              ambiguous_term: 'muslo',
              ambiguous_value: 40,
            }),
          },
        },
      });
    });

    await waitFor(() => {
      expect(container.querySelector('input[name="prm_waist"]')).toHaveValue(82);
    });

    // Resolve disambiguation by tapping "Pliegue muslo (mm)"
    const pickSkinfold = await screen.findByRole('button', { name: /Pliegue muslo/i });
    fireEvent.click(pickSkinfold);

    await waitFor(() => {
      expect(container.querySelector('input[name="plg_thigh"]')).toHaveValue(40);
    });

    // Regression guard: late INFER_RESULT arriving after Stop must NOT mutate form fields
    await act(async () => {
      vadCallbacks.onUtterance(new Float32Array([0.1, 0.2]));
    });
    const stopBtn = screen.getByRole('button', { name: /Detener/i });
    fireEvent.click(stopBtn);

    await act(async () => {
      mockWorkerInstance.onmessage({
        data: {
          type: 'INFER_RESULT',
          payload: {
            requestId: 2,
            rawText: JSON.stringify({
              transcript: 'peso 99',
              updates: [{ field: 'weight', value: 99 }],
              lookups: {},
              command: null,
            }),
          },
        },
      });
    });

    // Value remains at initial mockMeasurement weight (75), NOT mutated to stale 99
    expect(container.querySelector('input[name="weight"]')).toHaveValue(75);
  });

  it('defaults to compact single-row mobile bar when idle and supports expanding/collapsing panels', async () => {
    setFeatureEnabled('voice_assistant', false);
    const prevMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('max-width'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const detectCapabilities = vi.fn().mockResolvedValue({
        hasWebGPU: false,
        canUseGemma4: false,
        hasWebSpeech: true,
        hasMediaDevices: true,
        hasSpeechSynthesis: false,
        recommendedEngine: 'webspeech',
        recommendedDtype: 'q4',
        modelCached: false,
      });

      renderInAdmin(
        <SimpleForm defaultValues={{}}>
          <VoiceAssistantDock assistantOverrides={{ detectCapabilities }} />
          <MeasurementFormFields />
        </SimpleForm>
      );

      const dock = await screen.findByTestId('voice-assistant-dock');
      const paper = dock.querySelector('[data-compact-mobile]');
      expect(paper).toHaveAttribute('data-compact-mobile', 'true');

      // Expanding Progress panel opens full dock and exposes explicit Close panel control
      fireEvent.click(screen.getByRole('button', { name: /Progreso/i }));
      await waitFor(() => {
        expect(paper).toHaveAttribute('data-compact-mobile', 'false');
      });
      const closePanelBtn = screen.getByRole('button', { name: /Cerrar panel/i });
      fireEvent.click(closePanelBtn);
      await waitFor(() => {
        expect(paper).toHaveAttribute('data-compact-mobile', 'true');
      });
    } finally {
      window.matchMedia = prevMatchMedia;
    }
  });

  it('requires explicit confirmation before clearing Gemma 4 cache and reports honestly when cache is already empty (BUG-021 / MED-20)', async () => {
    setFeatureEnabled('voice_assistant', false);
    const detectCapabilities = vi.fn().mockResolvedValue({
      hasWebGPU: true,
      hasShaderF16: true,
      canUseGemma4: true,
      hasWebSpeech: true,
      hasMediaDevices: true,
      hasSpeechSynthesis: false,
      recommendedEngine: 'gemma4',
      recommendedDtype: 'q4f16',
      modelCached: false,
    });

    renderInAdmin(
      <SimpleForm defaultValues={{}}>
        <VoiceAssistantDock assistantOverrides={{ detectCapabilities }} />
        <MeasurementFormFields />
      </SimpleForm>
    );

    // Open Settings panel
    fireEvent.click(await screen.findByRole('button', { name: /Opciones/i }));

    const clearBtn = await screen.findByRole('button', {
      name: /Borrar caché de Gemma 4/i,
    });
    fireEvent.click(clearBtn);

    // Must open confirmation alertdialog first without claiming deletion yet
    expect(
      await screen.findByRole('alertdialog', {
        name: /Confirmar borrado de caché de Gemma 4/i,
      })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Caché del modelo eliminada/i)).not.toBeInTheDocument();

    // Confirming on empty cache reports honestly that no cache existed
    fireEvent.click(screen.getByRole('button', { name: /Sí, borrar caché/i }));
    const emptyNotices = await screen.findAllByText(
      /No había caché local de Gemma 4 almacenada/i
    );
    expect(emptyNotices.length).toBeGreaterThanOrEqual(1);
  });
});
