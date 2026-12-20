// Copia el motor del filtro de voz (MediaPipe, WebAssembly) y el modelo YAMNet a public/voice,
// para que la versión web los sirva desde el mismo sitio, sin depender de servidores externos.
// Se ejecuta solo después de `npm install`.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'public', 'voice');
const mp = path.join(root, 'node_modules', '@mediapipe', 'tasks-audio');
fs.mkdirSync(out, { recursive: true });
const files = [
  [path.join(mp, 'audio_bundle.mjs'), 'audio_bundle.mjs'],
  [path.join(mp, 'wasm', 'audio_wasm_internal.js'), 'audio_wasm_internal.js'],
  [path.join(mp, 'wasm', 'audio_wasm_internal.wasm'), 'audio_wasm_internal.wasm'],
  [path.join(root, 'assets', 'models', 'yamnet.tflite'), 'yamnet.tflite'],
];
for (const [from, name] of files) {
  if (fs.existsSync(from)) fs.copyFileSync(from, path.join(out, name));
  else console.warn(`copy-voice-assets: falta ${from}`);
}
