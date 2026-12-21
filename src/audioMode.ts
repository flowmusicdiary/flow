import { Platform } from 'react-native';
import { setAudioModeAsync } from 'expo-audio';

/**
 * Un único sitio para el modo de audio. En iPhone, cada llamada a setAudioModeAsync
 * sustituye el modo entero: si el metrónomo pidiera solo «suena en silencio», apagaría
 * el micrófono del modo Automático. Por eso todos piden su parte aquí y se envía el modo completo.
 */
let micUsers = 0;
const ios = Platform.OS === 'ios';

function apply() {
  const mic = micUsers > 0;
  return setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: mic,
    // En iPhone, seguir escuchando y sonando con la pantalla bloqueada durante la sesión.
    shouldPlayInBackground: ios,
    allowsBackgroundRecording: ios && mic,
    interruptionMode: 'mixWithOthers',
  });
}

/** Para reproducir (metrónomo, bordón, grabaciones): respeta el micrófono si está en uso. */
export function audioForPlayback() {
  return apply().catch(() => {});
}

/** El micrófono empieza (true) o deja de usarse (false). */
export function audioForMic(on: boolean) {
  micUsers = Math.max(0, micUsers + (on ? 1 : -1));
  return apply();
}
