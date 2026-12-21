import { useCallback, useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import { loadTensorflowModel, TfliteModel } from 'react-native-fast-tflite';
import { isSpeechOnly, SPEECH_HOLD_MS, VOICE_EVERY_MS, VoiceBuffer } from './voice';

export type VoiceStatus = 'off' | 'loading' | 'ready' | 'error';

let modelPromise: Promise<TfliteModel> | null = null;
function getModel() {
  // En la versión instalada, el modelo va como recurso de Android y no como URL: expo-asset
  // lo copia a un archivo local (file://) que sí se puede leer.
  if (!modelPromise) {
    modelPromise = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const asset = Asset.fromModule(require('../../assets/models/yamnet.tflite'));
      await asset.downloadAsync();
      const url = asset.localUri ?? asset.uri;
      return loadTensorflowModel({ url }, []);
    })();
  }
  return modelPromise;
}

/** Versión móvil: el modelo va dentro de la app (TensorFlow Lite). */
export function useVoiceFilter(enabled: boolean) {
  const [status, setStatus] = useState<VoiceStatus>('off');
  const [speech, setSpeech] = useState(false);
  const speechRef = useRef(false);
  const holdUntil = useRef(0);
  const model = useRef<TfliteModel | null>(null);
  const buffer = useRef(new VoiceBuffer());
  const busy = useRef(false);
  const last = useRef(0);

  useEffect(() => {
    if (!enabled) { setStatus('off'); speechRef.current = false; setSpeech(false); return; }
    let cancelled = false;
    setStatus('loading');
    getModel()
      .then((m) => { if (!cancelled) { model.current = m; setStatus('ready'); } })
      .catch((e) => { console.warn('Flow: voice model unavailable', e); modelPromise = null; if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; buffer.current.reset(); };
  }, [enabled]);

  // `loud`: solo se analiza cuando hay sonido por encima del umbral (ahorra batería en los silencios).
  const push = useCallback((samples: Float32Array, rate: number, loud = true) => {
    const m = model.current;
    if (!enabled || !m) return;
    const b = buffer.current;
    b.push(samples, rate);
    const now = Date.now();
    if (!loud || !b.ready || busy.current || now - last.current < VOICE_EVERY_MS) return;
    last.current = now;
    busy.current = true;
    m.run([b.snapshot().buffer as ArrayBuffer])
      .then((out) => {
        const v = isSpeechOnly(new Float32Array(out[0]));
        if (v) holdUntil.current = Date.now() + SPEECH_HOLD_MS;
        const on = v || Date.now() < holdUntil.current;
        speechRef.current = on;
        setSpeech(on);
      })
      .catch(() => {})
      .finally(() => { busy.current = false; });
  }, [enabled]);

  return { status, speech, speechRef, push };
}
