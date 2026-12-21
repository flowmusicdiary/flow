import { useCallback, useEffect, useRef, useState } from 'react';
import { isSpeechOnly, SPEECH_HOLD_MS, VOICE_EVERY_MS, VOICE_RATE, VoiceBuffer } from './voice';

export type VoiceStatus = 'off' | 'loading' | 'ready' | 'error';

type Classifier = { classify(data: Float32Array, rate?: number): { classifications: { categories: { index: number; score: number }[] }[] }[] };
let classifierPromise: Promise<Classifier> | null = null;

/**
 * Versión web: el mismo modelo con MediaPipe (WebAssembly). El motor y el modelo se sirven
 * junto con Flow, desde la carpeta voice/, y solo se descargan si el filtro está activado.
 */
function getClassifier() {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const base = new URL('voice/', window.location.href).href.replace(/\/$/, '');
      // Se carga en tiempo de ejecución (no lo empaqueta Metro) desde la carpeta voice/.
      const load = new Function('u', 'return import(u)') as (u: string) => Promise<typeof import('@mediapipe/tasks-audio')>;
      const { AudioClassifier, FilesetResolver } = await load(`${base}/audio_bundle.mjs`);
      const fileset = await FilesetResolver.forAudioTasks(base);
      return (await AudioClassifier.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}/yamnet.tflite` },
        maxResults: -1,
      })) as unknown as Classifier;
    })();
    classifierPromise.catch(() => { classifierPromise = null; });
  }
  return classifierPromise;
}

export function useVoiceFilter(enabled: boolean) {
  const [status, setStatus] = useState<VoiceStatus>('off');
  const [speech, setSpeech] = useState(false);
  const speechRef = useRef(false);
  const holdUntil = useRef(0);
  const classifier = useRef<Classifier | null>(null);
  const buffer = useRef(new VoiceBuffer());
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) { setStatus('off'); speechRef.current = false; setSpeech(false); return; }
    let cancelled = false;
    setStatus('loading');
    getClassifier()
      .then((c) => { if (!cancelled) { classifier.current = c; setStatus('ready'); } })
      .catch((e) => { console.warn('Flow: voice model unavailable', e); if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; buffer.current.reset(); };
  }, [enabled]);

  // `loud`: solo se analiza cuando hay sonido por encima del umbral (ahorra batería en los silencios).
  const push = useCallback((samples: Float32Array, rate: number, loud = true) => {
    const c = classifier.current;
    if (!enabled || !c) return;
    const b = buffer.current;
    b.push(samples, rate);
    const now = Date.now();
    if (!loud || !b.ready || now - last.current < VOICE_EVERY_MS) return;
    last.current = now;
    try {
      const res = c.classify(b.snapshot(), VOICE_RATE);
      const scores = new Float32Array(521);
      for (const cat of res[res.length - 1]?.classifications[0]?.categories ?? []) scores[cat.index] = cat.score;
      const v = isSpeechOnly(scores);
      if (v) holdUntil.current = Date.now() + SPEECH_HOLD_MS;
        const on = v || Date.now() < holdUntil.current;
        speechRef.current = on;
      setSpeech(on);
    } catch (e) {
      console.warn('Flow: voice classification failed', e);
    }
  }, [enabled]);

  return { status, speech, speechRef, push };
}
