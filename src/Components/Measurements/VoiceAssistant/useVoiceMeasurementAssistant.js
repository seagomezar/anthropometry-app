import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useDataProvider, usePermissions, useTranslate, useLocaleState } from 'react-admin';
import {
  FIELD_MAP,
  getFieldLabel,
  getSpokenUnit,
  getSuggestedNextField,
  computeFormProgress,
} from './measurementFieldSchema';
import { normalizeAndValidateField } from './voiceNormalization';
import { parseDeterministicTranscript } from './deterministicVoiceParser';
import { resolveReferenceQuery } from './referenceResolver';
import { buildGemmaAudioPrompt, parseGemmaResponse } from './gemmaPromptBuilder';
import {
  DEFAULT_GEMMA4_MODEL_ID,
  detectVoiceCapabilities,
  getInitialVoiceEngineGuess,
  getSpeechRecognitionCtor,
  clearGemmaModelCache,
} from './hardwareCapabilities';
import { createAudioCaptureVAD } from './audioCaptureVAD';
import {
  speakConfirmation,
  cancelSpokenFeedback,
  playFeedbackChime,
} from './voiceFeedback';

function highlightFormField(fieldName) {
  if (typeof document === 'undefined' || !fieldName) return;

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent('atelier:voice-field-focus', { detail: { field: fieldName } })
    );
  }

  const escaped =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(fieldName)
      : String(fieldName).replace(/"/g, '\\"');
  const el = document.querySelector(`[name="${escaped}"]`);
  if (!el) return;

  const container =
    el.closest('.MuiFormControl-root') ||
    el.closest('.MuiInputBase-root') ||
    el.parentElement;

  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  }

  if (container) {
    container.classList.remove('voice-field-updated');
    // Force reflow so rapid consecutive edits to the same field retrigger highlight
    void container.offsetWidth;
    container.classList.add('voice-field-updated');
    window.setTimeout(() => {
      container.classList.remove('voice-field-updated');
    }, 1800);
  }
}

function defaultCreateWorker() {
  return new Worker(new URL('./gemmaVoiceWorker.js', import.meta.url), {
    type: 'module',
  });
}

export function useVoiceMeasurementAssistant(overrides = {}) {
  const formContext = useFormContext();
  const dataProvider = useDataProvider();
  const { permissions } = usePermissions();
  const translate = useTranslate();
  const [locale = 'es'] = useLocaleState();

  const isNutritionist = permissions?.role === 'nutritionist';
  const watchedValues = useWatch({ control: formContext?.control });

  const hasDetectCapabilitiesOverride = Boolean(overrides.detectCapabilities);
  const createWorkerFn = overrides.createWorker || defaultCreateWorker;
  const detectCapabilitiesFn = overrides.detectCapabilities || detectVoiceCapabilities;
  const createVADFn = overrides.createVAD || createAudioCaptureVAD;
  const speechRecognitionCtorOverride = overrides.speechRecognitionCtor;

  const [capabilities, setCapabilities] = useState(null);
  const [engine, setEngine] = useState(() =>
    hasDetectCapabilitiesOverride ? 'gemma4' : getInitialVoiceEngineGuess()
  );
  const [status, setStatus] = useState('idle'); // idle | checking | consent | downloading | initializing | listening | recording | processing | speaking | paused | error
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadFile, setDownloadFile] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [lastTranscript, setLastTranscript] = useState('');
  const [recentUpdates, setRecentUpdates] = useState([]);
  const [pendingDisambiguations, setPendingDisambiguations] = useState([]);
  const [errorMessage, setErrorMessage] = useState(null);
  const [noticeMessage, setNoticeMessage] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [modelReady, setModelReady] = useState(false);

  // User preferences
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [suggestNextEnabled, setSuggestNextEnabled] = useState(true);
  const [chimeEnabled, setChimeEnabled] = useState(false);

  const workerRef = useRef(null);
  const vadRef = useRef(null);
  const recognitionRef = useRef(null);
  const activeSectionRef = useRef(null);
  const sessionActiveRef = useRef(false);
  const isPausedRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const requestIdRef = useRef(0);
  const lastSpokenRef = useRef('');
  const engineRef = useRef(engine);
  const ttsEnabledRef = useRef(ttsEnabled);
  const suggestNextRef = useRef(suggestNextEnabled);
  const chimeEnabledRef = useRef(chimeEnabled);
  const localeRef = useRef(locale);
  const isNutritionistRef = useRef(isNutritionist);
  const translateRef = useRef(translate);
  const restartTimerRef = useRef(null);
  const undoStackRef = useRef([]);
  const sessionGenRef = useRef(0);
  const inFlightRequestIdRef = useRef(null);
  const processParsedTurnRef = useRef(null);
  const startGemmaVADSessionRef = useRef(null);
  const userSelectedEngineRef = useRef(false);
  const detectCapabilitiesRef = useRef(detectCapabilitiesFn);

  const pushUndoBatch = useCallback((batch) => {
    if (!batch || batch.length === 0) return;
    const next = [...undoStackRef.current.slice(-19), batch];
    undoStackRef.current = next;
    setUndoStack(next);
  }, []);

  useEffect(() => { engineRef.current = engine; }, [engine]);
  useEffect(() => { ttsEnabledRef.current = ttsEnabled; }, [ttsEnabled]);
  useEffect(() => { suggestNextRef.current = suggestNextEnabled; }, [suggestNextEnabled]);
  useEffect(() => { chimeEnabledRef.current = chimeEnabled; }, [chimeEnabled]);
  useEffect(() => { localeRef.current = locale; }, [locale]);
  useEffect(() => { isNutritionistRef.current = isNutritionist; }, [isNutritionist]);
  useEffect(() => { translateRef.current = translate; }, [translate]);
  useEffect(() => { detectCapabilitiesRef.current = detectCapabilitiesFn; }, [detectCapabilitiesFn]);

  const progress = useMemo(
    () => computeFormProgress(watchedValues || {}, isNutritionist),
    [watchedValues, isNutritionist]
  );

  const suggestedNext = useMemo(
    () => getSuggestedNextField(watchedValues || {}, isNutritionist),
    [watchedValues, isNutritionist]
  );

  const ensureCapabilitiesChecked = useCallback(async ({ announceFallback = false } = {}) => {
    const caps = await detectCapabilitiesRef.current(DEFAULT_GEMMA4_MODEL_ID);
    setCapabilities(caps);
    if (!userSelectedEngineRef.current) {
      setEngine(caps.recommendedEngine);
      engineRef.current = caps.recommendedEngine;
    }
    if (announceFallback && caps.recommendedEngine === 'webspeech' && !caps.canUseGemma4) {
      setNoticeMessage(
        translateRef.current('voice_assistant.fallback_notice', {
          _: 'WebGPU o memoria GPU insuficiente en este dispositivo. Usando respaldo Web Speech.',
        })
      );
    }
    return caps;
  }, []);

  // Only probe eagerly on mount when a test override is supplied; in real browsers,
  // probe lazily on Start / Settings so idle forms never trigger WebGPU adapter warnings.
  useEffect(() => {
    if (!hasDetectCapabilitiesOverride) return undefined;
    let active = true;
    detectCapabilitiesRef.current(DEFAULT_GEMMA4_MODEL_ID).then((caps) => {
      if (!active) return;
      setCapabilities(caps);
      if (!userSelectedEngineRef.current) {
        setEngine(caps.recommendedEngine);
        engineRef.current = caps.recommendedEngine;
      }
      if (caps.recommendedEngine === 'webspeech' && !caps.canUseGemma4) {
        setNoticeMessage(
          translateRef.current('voice_assistant.fallback_notice', {
            _: 'WebGPU o memoria GPU insuficiente en este dispositivo. Usando respaldo Web Speech.',
          })
        );
      }
    });
    return () => {
      active = false;
    };
  }, [hasDetectCapabilitiesOverride]);

  const speakWithGate = useCallback(
    async (text) => {
      if (!text) return;
      lastSpokenRef.current = text;
      if (!ttsEnabledRef.current) return;

      isSpeakingRef.current = true;
      vadRef.current?.setMutedForTTS(true);

      // Pause Web Speech recognition while speaking to prevent echo loops
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }

      setStatus((prev) => (sessionActiveRef.current && !isPausedRef.current ? 'speaking' : prev));

      await speakConfirmation(text, {
        locale: localeRef.current,
      });

      isSpeakingRef.current = false;
      vadRef.current?.setMutedForTTS(false);

      if (sessionActiveRef.current && !isPausedRef.current) {
        setStatus('listening');
        if (engineRef.current === 'webspeech' && recognitionRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            if (sessionActiveRef.current && !isPausedRef.current && !isSpeakingRef.current) {
              try {
                recognitionRef.current?.start();
              } catch {
                // Already started
              }
            }
          }, 260);
        }
      }
    },
    []
  );

  const applyFieldValue = useCallback(
    (fieldKey, value, displayLabel) => {
      if (!formContext?.setValue || !formContext?.getValues) return null;
      const prevValue = formContext.getValues(fieldKey);
      let finalValue = value;

      // Append clinical notes rather than wiping previous observations
      const def = FIELD_MAP[fieldKey];
      if (def?.type === 'multiline' && prevValue && String(prevValue).trim()) {
        const prevStr = String(prevValue).trim();
        if (!prevStr.endsWith(String(value).trim())) {
          finalValue = `${prevStr}\n${String(value).trim()}`;
        }
      }

      formContext.setValue(fieldKey, finalValue, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });

      if (def) {
        activeSectionRef.current = def.section;
      }

      highlightFormField(fieldKey);

      return {
        field: fieldKey,
        value: finalValue,
        prevValue,
        displayValue: displayLabel ?? finalValue,
        label: getFieldLabel(fieldKey, localeRef.current),
        unit: def?.unit || '',
      };
    },
    [formContext]
  );

  const handleUndo = useCallback(async () => {
    const current = undoStackRef.current;
    if (current.length === 0) {
      const msg = translate('voice_assistant.tts_nothing_to_undo', {
        _: 'No hay cambios recientes para deshacer.',
      });
      setNoticeMessage(msg);
      await speakWithGate(msg);
      return;
    }

    const popped = current[current.length - 1];
    const remaining = current.slice(0, -1);
    undoStackRef.current = remaining;
    setUndoStack(remaining);

    for (const item of popped) {
      formContext?.setValue(item.field, item.prevValue ?? '', {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
      highlightFormField(item.field);
    }

    setRecentUpdates((prev) => prev.filter((u) => !popped.some((p) => p.field === u.field)));
    const msg = translate('voice_assistant.tts_undone', {
      _: 'Último cambio deshecho.',
    });
    setNoticeMessage(msg);
    if (chimeEnabledRef.current) playFeedbackChime('confirm');
    await speakWithGate(msg);
  }, [formContext, speakWithGate, translate]);

  const stopAudioLoop = useCallback(() => {
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    vadRef.current?.stop();
    vadRef.current = null;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    cancelSpokenFeedback();
    isSpeakingRef.current = false;
    setAudioLevel(0);
  }, []);

  const pauseDictation = useCallback(
    async (announce = false) => {
      sessionGenRef.current += 1;
      inFlightRequestIdRef.current = null;
      isPausedRef.current = true;
      vadRef.current?.pause();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
      setAudioLevel(0);
      setStatus('paused');
      if (announce) {
        await speakWithGate(
          translate('voice_assistant.tts_paused', { _: 'Dictado en pausa.' })
        );
      }
    },
    [speakWithGate, translate]
  );

  const processParsedTurn = useCallback(
    async (parsed) => {
      if (!parsed) return;
      if (parsed.transcript) {
        setLastTranscript(parsed.transcript);
      }

      // 1. Handle voice commands
      if (parsed.command === 'undo') {
        await handleUndo();
        return;
      }

      if (parsed.command === 'pause') {
        await pauseDictation(true);
        return;
      }

      if (parsed.command === 'repeat') {
        if (lastSpokenRef.current) {
          await speakWithGate(lastSpokenRef.current);
        }
        return;
      }

      if (parsed.command === 'status') {
        const currentVals = formContext?.getValues ? formContext.getValues() : {};
        const stats = computeFormProgress(currentVals, isNutritionist);
        const nextField = getSuggestedNextField(currentVals, isNutritionist);
        const msg = nextField
          ? translate('voice_assistant.tts_status_summary', {
              filled: stats.filled,
              total: stats.total,
              next: getFieldLabel(nextField.key, localeRef.current),
              _: `Llevas ${stats.filled} de ${stats.total} campos. Siguiente sugerido: ${getFieldLabel(nextField.key, localeRef.current)}.`,
            })
          : translate('voice_assistant.tts_status_complete', {
              _: 'Has completado los campos antropométricos principales.',
            });
        setNoticeMessage(msg);
        await speakWithGate(msg);
        return;
      }

      if (parsed.command === 'clear_field' && parsed.targetField) {
        const prevValue = formContext?.getValues?.(parsed.targetField);
        formContext?.setValue?.(parsed.targetField, '', {
          shouldDirty: true,
          shouldTouch: true,
          shouldValidate: true,
        });
        pushUndoBatch([{ field: parsed.targetField, prevValue }]);
        const label = getFieldLabel(parsed.targetField, localeRef.current);
        const msg = translate('voice_assistant.tts_cleared_field', {
          label,
          _: `${label} borrado.`,
        });
        setNoticeMessage(msg);
        await speakWithGate(msg);
        return;
      }

      // 2. Apply direct updates and collect validation errors / disambiguations
      const applied = [];
      const errors = [];
      const newDisambiguations = [];
      let convertedHeightVal = null;

      for (const item of parsed.updates || []) {
        const res = normalizeAndValidateField(item.field, item.value, translate);
        if (!res.valid) {
          errors.push({
            field: item.field,
            label: getFieldLabel(item.field, localeRef.current),
            error: res.error,
          });
          continue;
        }
        if (res.convertedFromMeters) {
          convertedHeightVal = res.value;
        }
        const entry = applyFieldValue(res.field, res.value);
        if (entry) applied.push(entry);
      }

      // 3. Resolve reference lookups (patient, sport, nutritionist)
      const lookupPairs = [
        { fieldKey: 'user_id', query: parsed.lookups?.user_query, entityKey: 'voice_assistant.entity_patient' },
        { fieldKey: 'referenced_somatotype_id', query: parsed.lookups?.sport_query, entityKey: 'voice_assistant.entity_sport' },
        { fieldKey: 'nutritionist_id', query: parsed.lookups?.nutritionist_query, entityKey: 'voice_assistant.entity_nutritionist' },
      ];

      for (const lk of lookupPairs) {
        if (!lk.query) continue;
        try {
          const resolved = await resolveReferenceQuery({
            dataProvider,
            fieldKey: lk.fieldKey,
            query: lk.query,
            permissions,
            locale: localeRef.current,
          });

          if (resolved.status === 'matched' && resolved.match) {
            const entry = applyFieldValue(lk.fieldKey, resolved.match.id, resolved.match.label);
            if (entry) applied.push(entry);
          } else if (resolved.status === 'ambiguous') {
            newDisambiguations.push({
              id: `${lk.fieldKey}-${Date.now()}`,
              kind: 'reference',
              fieldKey: lk.fieldKey,
              term: lk.query,
              options: resolved.candidates.map((c) => ({
                value: c.id,
                label: c.label,
              })),
            });
          } else if (resolved.status === 'not_found') {
            const entity = translate(lk.entityKey, { _: 'registro' });
            errors.push({
              field: lk.fieldKey,
              label: getFieldLabel(lk.fieldKey, localeRef.current),
              error: translate('voice_assistant.tts_not_found', {
                entity,
                query: lk.query,
                _: `No encontré ${entity} llamado ${lk.query}.`,
              }),
            });
          }
        } catch (err) {
          errors.push({
            field: lk.fieldKey,
            label: getFieldLabel(lk.fieldKey, localeRef.current),
            error: err?.message || 'Error consultando registros.',
          });
        }
      }

      // 4. Anatomical disambiguations (muslo, pantorrilla, pecho, muñeca)
      for (const amb of parsed.disambiguations || []) {
        newDisambiguations.push({
          id: `field-${amb.term}-${Date.now()}`,
          kind: 'field',
          term: amb.term,
          rawValue: amb.rawValue,
          options: amb.candidates.map((key) => ({
            fieldKey: key,
            label: getFieldLabel(key, localeRef.current),
            unit: FIELD_MAP[key]?.unit || '',
          })),
        });
      }

      if (applied.length > 0) {
        pushUndoBatch(applied);
        setRecentUpdates((prev) => [...applied, ...prev].slice(0, 6));
        setErrorMessage(null);
      }

      if (newDisambiguations.length > 0) {
        setPendingDisambiguations(newDisambiguations);
      }

      // 5. Build concise TTS confirmation + alert feedback
      const spokenParts = [];

      if (applied.length > 0) {
        if (chimeEnabledRef.current) playFeedbackChime('confirm');
        const spokenSummary = applied
          .slice(0, 4)
          .map((item) => {
            const unitSpoken = getSpokenUnit(item.field, localeRef.current);
            return `${item.label} ${item.displayValue}${unitSpoken ? ` ${unitSpoken}` : ''}`;
          })
          .join(', ');

        spokenParts.push(
          translate(
            applied.length > 1
              ? 'voice_assistant.tts_registered_plural'
              : 'voice_assistant.tts_registered',
            {
              summary: spokenSummary,
              _: `${spokenSummary} ${applied.length > 1 ? 'registrados' : 'registrado'}.`,
            }
          )
        );

        if (convertedHeightVal !== null) {
          spokenParts.push(
            translate('voice_assistant.tts_height_converted', {
              value: convertedHeightVal,
              _: `Estatura ajustada a ${convertedHeightVal} centímetros.`,
            })
          );
        }
      }

      if (errors.length > 0) {
        if (chimeEnabledRef.current) playFeedbackChime('warn');
        const firstErr = errors[0];
        setErrorMessage(`${firstErr.label}: ${firstErr.error}`);
        spokenParts.push(
          translate('voice_assistant.tts_out_of_range', {
            label: firstErr.label,
            error: firstErr.error,
            _: `Atención: ${firstErr.label}, ${firstErr.error} Repite el valor.`,
          })
        );
      }

      if (newDisambiguations.length > 0) {
        const firstAmb = newDisambiguations[0];
        const optionLabels = firstAmb.options.map((o) => o.label).join(' o ');
        spokenParts.push(
          translate('voice_assistant.tts_ambiguous', {
            term: firstAmb.term,
            options: optionLabels,
            _: `Aclaración necesaria para ${firstAmb.term}. ¿Te refieres a ${optionLabels}?`,
          })
        );
      } else if (applied.length > 0 && errors.length === 0 && suggestNextRef.current) {
        const nextField = getSuggestedNextField(
          formContext?.getValues ? formContext.getValues() : {},
          isNutritionist
        );
        if (nextField) {
          spokenParts.push(
            translate('voice_assistant.tts_next_suggestion', {
              label: getFieldLabel(nextField.key, localeRef.current),
              _: `Siguiente sugerido: ${getFieldLabel(nextField.key, localeRef.current)}.`,
            })
          );
        }
      }

      if (
        applied.length === 0 &&
        errors.length === 0 &&
        newDisambiguations.length === 0 &&
        parsed.transcript
      ) {
        setNoticeMessage(
          translate('voice_assistant.tts_unrecognized', {
            _: 'No identifiqué una medición clara. Intenta decir el nombre del campo y el número.',
          })
        );
      }

      if (spokenParts.length > 0) {
        await speakWithGate(spokenParts.join(' '));
      } else if (sessionActiveRef.current && !isPausedRef.current) {
        setStatus('listening');
      }
    },
    [
      applyFieldValue,
      dataProvider,
      formContext,
      handleUndo,
      isNutritionist,
      pauseDictation,
      permissions,
      pushUndoBatch,
      speakWithGate,
      translate,
    ]
  );

  const resolvePendingDisambiguation = useCallback(
    async (item, option) => {
      setPendingDisambiguations((prev) => prev.filter((d) => d.id !== item.id));
      if (item.kind === 'field') {
        await processParsedTurn({
          transcript: `${option.label} ${item.rawValue}`,
          updates: [{ field: option.fieldKey, value: item.rawValue }],
          lookups: {},
          disambiguations: [],
          command: null,
        });
      } else if (item.kind === 'reference') {
        const applied = applyFieldValue(item.fieldKey, option.value, option.label);
        if (applied) {
          pushUndoBatch([applied]);
          setRecentUpdates((prev) => [applied, ...prev].slice(0, 6));
          await speakWithGate(
            translate('voice_assistant.tts_registered', {
              summary: `${applied.label} ${applied.displayValue}`,
              _: `${applied.label} ${applied.displayValue} registrado.`,
            })
          );
        }
      }
    },
    [applyFieldValue, processParsedTurn, pushUndoBatch, speakWithGate, translate]
  );

  const dismissDisambiguations = useCallback(() => {
    setPendingDisambiguations([]);
  }, []);

  // Start Web Speech API continuous fallback loop
  const startWebSpeechSession = useCallback(() => {
    const SpeechRec = speechRecognitionCtorOverride || getSpeechRecognitionCtor();
    if (!SpeechRec) {
      setStatus('error');
      setErrorMessage(
        translate('voice_assistant.engine_unavailable', {
          _: 'Sin soporte de voz en este navegador',
        })
      );
      return;
    }

    stopAudioLoop();
    sessionActiveRef.current = true;
    isPausedRef.current = false;
    setErrorMessage(null);

    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = localeRef.current.startsWith('en') ? 'en-US' : 'es-ES';

    recognition.onstart = () => {
      if (sessionActiveRef.current && !isPausedRef.current) {
        setStatus('listening');
      }
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalText += `${res[0]?.transcript || ''} `;
        } else {
          interim += `${res[0]?.transcript || ''} `;
        }
      }

      if (interim.trim()) {
        setLastTranscript(interim.trim());
        setStatus('recording');
        setAudioLevel(0.55);
      }

      if (finalText.trim()) {
        setAudioLevel(0);
        setStatus('processing');
        const parsed = parseDeterministicTranscript(finalText.trim(), {
          activeSection: activeSectionRef.current,
          isNutritionist,
        });
        processParsedTurn(parsed);
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        sessionActiveRef.current = false;
        setStatus('error');
        setErrorMessage(
          translate('voice_assistant.mic_permission_denied', {
            _: 'Permiso de micrófono denegado. Habilita el micrófono en tu navegador e intenta de nuevo.',
          })
        );
      } else if (code !== 'no-speech' && code !== 'aborted') {
        setNoticeMessage(`Web Speech: ${code}`);
      }
    };

    recognition.onend = () => {
      setAudioLevel(0);
      if (sessionActiveRef.current && !isPausedRef.current && !isSpeakingRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          if (sessionActiveRef.current && !isPausedRef.current && !isSpeakingRef.current) {
            try {
              recognition.start();
            } catch {
              // Already running
            }
          }
        }, 250);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      if (chimeEnabledRef.current) playFeedbackChime('start');
    } catch (err) {
      setStatus('error');
      setErrorMessage(err?.message || 'Error iniciando Web Speech API.');
    }
  }, [
    isNutritionist,
    processParsedTurn,
    speechRecognitionCtorOverride,
    stopAudioLoop,
    translate,
  ]);

  // Start Gemma 4 continuous VAD capture loop (model already loaded)
  const startGemmaVADSession = useCallback(async () => {
    stopAudioLoop();
    sessionActiveRef.current = true;
    isPausedRef.current = false;
    setErrorMessage(null);

    const vad = createVADFn({
      onLevel: (lvl) => setAudioLevel(lvl),
      onSpeechStateChange: (speaking) => {
        if (!sessionActiveRef.current || isPausedRef.current) return;
        setStatus((curr) => {
          if (curr === 'processing' || curr === 'speaking') return curr;
          return speaking ? 'recording' : 'listening';
        });
      },
      onUtterance: (pcm16k) => {
        if (!workerRef.current || !sessionActiveRef.current || isPausedRef.current) return;
        // Drop overlapping clip cleanly while an inference is already in flight
        if (inFlightRequestIdRef.current !== null) return;
        setStatus('processing');
        setAudioLevel(0);
        const reqId = ++requestIdRef.current;
        inFlightRequestIdRef.current = reqId;
        const currentVals = formContext?.getValues ? formContext.getValues() : {};
        const nextSuggested = getSuggestedNextField(currentVals, isNutritionist);
        const promptText = buildGemmaAudioPrompt({
          locale: localeRef.current,
          activeSection: activeSectionRef.current,
          suggestedNextKey: nextSuggested?.key || null,
          isNutritionist,
        });

        // Transfer PCM buffer zero-copy into the dedicated Web Worker
        workerRef.current.postMessage(
          {
            type: 'INFER_AUDIO',
            payload: {
              requestId: reqId,
              audio: pcm16k,
              promptText,
              maxNewTokens: 256,
            },
          },
          [pcm16k.buffer]
        );
      },
      onError: (err) => {
        sessionActiveRef.current = false;
        setStatus('error');
        const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
        setErrorMessage(
          denied
            ? translate('voice_assistant.mic_permission_denied', {
                _: 'Permiso de micrófono denegado. Habilita el micrófono en tu navegador e intenta de nuevo.',
              })
            : err?.message || 'Error accediendo al micrófono.'
        );
      },
    });

    vadRef.current = vad;
    try {
      await vad.start();
      setStatus('listening');
      if (chimeEnabledRef.current) playFeedbackChime('start');
    } catch {
      // Handled by onError callback
    }
  }, [createVADFn, formContext, isNutritionist, stopAudioLoop, translate]);

  useEffect(() => { processParsedTurnRef.current = processParsedTurn; }, [processParsedTurn]);
  useEffect(() => { startGemmaVADSessionRef.current = startGemmaVADSession; }, [startGemmaVADSession]);

  const terminateWorker = useCallback(() => {
    inFlightRequestIdRef.current = null;
    if (workerRef.current) {
      try {
        workerRef.current.terminate();
      } catch {
        // Ignore
      }
      workerRef.current = null;
    }
  }, []);

  const ensureWorkerAndLoadGemma = useCallback(() => {
    const loadSessionGen = ++sessionGenRef.current;
    if (!workerRef.current) {
      const worker = createWorkerFn();
      worker.onmessage = (event) => {
        const { type, payload = {} } = event.data || {};
        if (type === 'LOAD_PROGRESS') {
          if (engineRef.current !== 'gemma4') return;
          setDownloadProgress(payload.progress ?? 0);
          setDownloadFile(payload.file || '');
          const isModelFinalizing = payload.stage === 'model' && (payload.progress ?? 0) >= 99;
          setStatus(isModelFinalizing ? 'initializing' : 'downloading');
        } else if (type === 'MODEL_READY') {
          setModelReady(true);
          setDownloadProgress(100);
          setDownloadFile('');
          setCapabilities((prev) => (prev ? { ...prev, modelCached: true } : prev));
          if (engineRef.current === 'gemma4' && sessionGenRef.current === loadSessionGen) {
            startGemmaVADSessionRef.current?.();
          }
        } else if (type === 'INFER_RESULT') {
          const isCurrent =
            inFlightRequestIdRef.current !== null &&
            payload.requestId === inFlightRequestIdRef.current &&
            sessionActiveRef.current &&
            !isPausedRef.current &&
            engineRef.current === 'gemma4';
          if (payload.requestId === inFlightRequestIdRef.current) {
            inFlightRequestIdRef.current = null;
          }
          if (!isCurrent) return;

          const parsed = parseGemmaResponse(payload.rawText, {
            activeSection: activeSectionRef.current,
            isNutritionist: isNutritionistRef.current,
          });
          processParsedTurnRef.current?.(parsed);
        } else if (type === 'INFER_SKIPPED') {
          if (payload.requestId === inFlightRequestIdRef.current) {
            inFlightRequestIdRef.current = null;
            if (sessionActiveRef.current && !isPausedRef.current && engineRef.current === 'gemma4') {
              setStatus('listening');
            }
          }
        } else if (type === 'CACHE_CLEARED') {
          setModelReady(false);
          setDownloadProgress(0);
          setCapabilities((prev) => (prev ? { ...prev, modelCached: false } : prev));
          setNoticeMessage(
            translateRef.current('voice_assistant.cache_cleared', { _: 'Caché del modelo eliminada.' })
          );
        } else if (type === 'ERROR') {
          if (payload.stage === 'infer' && payload.requestId !== inFlightRequestIdRef.current) {
            return;
          }
          if (payload.stage === 'infer') {
            inFlightRequestIdRef.current = null;
          }
          if (engineRef.current !== 'gemma4' && payload.stage !== 'cache') return;
          setStatus('error');
          setModelReady((prev) => (payload.isDeviceLost ? false : prev));
          setErrorMessage(
            payload.isDeviceLost
              ? translateRef.current('voice_assistant.webgpu_lost', {
                  _: 'Se perdió la sesión de WebGPU. Puedes reintentar o cambiar al modo Web Speech.',
                })
              : payload.message || 'Error en Gemma 4 Web Worker.'
          );
        }
      };

      worker.onerror = (err) => {
        inFlightRequestIdRef.current = null;
        if (engineRef.current !== 'gemma4') return;
        setStatus('error');
        setErrorMessage(err?.message || 'Error inesperado en Web Worker.');
      };

      workerRef.current = worker;
    }

    setStatus('downloading');
    setErrorMessage(null);
    workerRef.current.postMessage({
      type: 'LOAD_MODEL',
      payload: {
        modelId: DEFAULT_GEMMA4_MODEL_ID,
        dtype: capabilities?.recommendedDtype || 'q4f16',
      },
    });
  }, [capabilities?.recommendedDtype, createWorkerFn]);

  const startDictation = useCallback(async () => {
    setErrorMessage(null);
    setNoticeMessage(null);

    let caps = capabilities;
    if (!caps) {
      setStatus('checking');
      caps = await ensureCapabilitiesChecked({ announceFallback: true });
    }

    const selectedEngine =
      engineRef.current === 'gemma4' && caps.canUseGemma4
        ? 'gemma4'
        : caps.hasWebSpeech
          ? 'webspeech'
          : 'unsupported';
    setEngine(selectedEngine);
    engineRef.current = selectedEngine;

    if (selectedEngine === 'unsupported') {
      setStatus('error');
      setErrorMessage(
        translate('voice_assistant.engine_unavailable', {
          _: 'Sin soporte de voz en este navegador',
        })
      );
      return;
    }

    if (selectedEngine === 'webspeech') {
      startWebSpeechSession();
      return;
    }

    // Gemma 4 WebGPU mode
    if (modelReady) {
      await startGemmaVADSession();
      return;
    }

    if (!caps.modelCached) {
      setStatus('consent');
      return;
    }

    ensureWorkerAndLoadGemma();
  }, [
    capabilities,
    ensureCapabilitiesChecked,
    ensureWorkerAndLoadGemma,
    modelReady,
    startGemmaVADSession,
    startWebSpeechSession,
    translate,
  ]);

  const confirmGemmaDownload = useCallback(() => {
    ensureWorkerAndLoadGemma();
  }, [ensureWorkerAndLoadGemma]);

  const cancelDownload = useCallback(() => {
    sessionGenRef.current += 1;
    terminateWorker();
    setModelReady(false);
    setDownloadProgress(0);
    setDownloadFile('');
    setStatus('idle');
  }, [terminateWorker]);

  const switchEngine = useCallback(
    (nextEngine) => {
      userSelectedEngineRef.current = true;
      sessionGenRef.current += 1;
      inFlightRequestIdRef.current = null;
      stopAudioLoop();
      if (nextEngine !== 'gemma4' && (status === 'downloading' || status === 'initializing' || status === 'processing')) {
        terminateWorker();
        setModelReady(false);
      }
      sessionActiveRef.current = false;
      isPausedRef.current = false;
      setEngine(nextEngine);
      engineRef.current = nextEngine;
      setStatus('idle');
      setErrorMessage(null);
    },
    [status, stopAudioLoop, terminateWorker]
  );

  const useFallbackNow = useCallback(() => {
    userSelectedEngineRef.current = true;
    sessionGenRef.current += 1;
    if (status === 'downloading' || status === 'initializing' || status === 'processing') {
      terminateWorker();
      setModelReady(false);
    } else {
      inFlightRequestIdRef.current = null;
    }
    setEngine('webspeech');
    engineRef.current = 'webspeech';
    startWebSpeechSession();
  }, [startWebSpeechSession, status, terminateWorker]);

  const resumeDictation = useCallback(() => {
    if (!sessionActiveRef.current) {
      startDictation();
      return;
    }
    isPausedRef.current = false;
    if (engineRef.current === 'gemma4') {
      vadRef.current?.resume();
      setStatus('listening');
    } else if (engineRef.current === 'webspeech') {
      try {
        recognitionRef.current?.start();
      } catch {
        // Already running
      }
      setStatus('listening');
    }
  }, [startDictation]);

  const stopDictation = useCallback(() => {
    sessionGenRef.current += 1;
    inFlightRequestIdRef.current = null;
    sessionActiveRef.current = false;
    isPausedRef.current = false;
    stopAudioLoop();
    setStatus('idle');
  }, [stopAudioLoop]);

  const flushCurrentSpeech = useCallback(() => {
    if (engineRef.current === 'gemma4') {
      vadRef.current?.flush();
    }
  }, []);

  const handleClearCache = useCallback(async () => {
    stopDictation();
    terminateWorker();
    const hadCachedData = Boolean(await clearGemmaModelCache());
    setModelReady(false);
    setDownloadProgress(0);
    setCapabilities((prev) => (prev ? { ...prev, modelCached: false } : prev));
    setNoticeMessage(
      hadCachedData
        ? translate('voice_assistant.cache_cleared', {
            _: 'Caché del modelo eliminada.',
          })
        : translate('voice_assistant.cache_already_empty', {
            _: 'No había caché local de Gemma 4 almacenada.',
          })
    );
  }, [stopDictation, terminateWorker, translate]);

  // Global Alt+M shortcut (supports macOS Option+M via event.code === 'KeyM')
  useEffect(() => {
    const onKeyDown = (event) => {
      if (
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.code === 'KeyM' || event.key.toLowerCase() === 'm')
      ) {
        if (engineRef.current === 'unsupported') return;
        event.preventDefault();
        if (status === 'idle' || status === 'error') {
          startDictation();
        } else if (status === 'paused') {
          resumeDictation();
        } else if (status === 'listening' || status === 'recording') {
          pauseDictation(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pauseDictation, resumeDictation, startDictation, status]);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      sessionGenRef.current += 1;
      sessionActiveRef.current = false;
      stopAudioLoop();
      terminateWorker();
    };
  }, [stopAudioLoop, terminateWorker]);

  return {
    capabilities,
    engine,
    status,
    downloadProgress,
    downloadFile,
    audioLevel,
    lastTranscript,
    recentUpdates,
    pendingDisambiguations,
    errorMessage,
    noticeMessage,
    canUndo: undoStack.length > 0,
    modelReady,
    progress,
    suggestedNext,
    ttsEnabled,
    setTtsEnabled,
    suggestNextEnabled,
    setSuggestNextEnabled,
    chimeEnabled,
    setChimeEnabled,
    isNutritionist,
    locale,
    startDictation,
    confirmGemmaDownload,
    cancelDownload,
    pauseDictation,
    resumeDictation,
    stopDictation,
    flushCurrentSpeech,
    handleUndo,
    switchEngine,
    useFallbackNow,
    resolvePendingDisambiguation,
    dismissDisambiguations,
    handleClearCache,
    ensureCapabilitiesChecked,
    // Exposed for unit/integration testing and manual debug replay
    processParsedTurn,
  };
}
