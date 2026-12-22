# Flow

> Just you and your instrument. Register your flow.

**[English](#english)** · **[Español](#español)**

Diseñada por / Designed by **Héctor de Miguel**.

---

## Español

Flow es una app gratuita, sin ánimo de lucro y de código abierto para registrar tu práctica musical en Android, iOS y web. Sin anuncios y sin cuenta obligatoria: tus datos se quedan en tu móvil.

### Qué hace (versión 1.4)

- **Modo Contador**: cronómetro con pausa; la sesión se guarda con la fecha y hora del teléfono.
- **Modo Automático**: suma tiempo solo mientras tocas y se pausa tras unos segundos de silencio. Puede escucharte de dos formas:
  - **Micrófono o entrada de audio** (también interfaces de audio USB). Un modelo de IA dentro del dispositivo (YAMNet) ignora la voz hablada; el canto sí cuenta.
  - **Instrumento MIDI** por USB o Bluetooth (pianos digitales, teclados, baterías electrónicas…), sin usar el micrófono.
  - En Android sigue escuchando con la pantalla apagada. El audio se mide en el dispositivo y se descarta: nunca se graba ni se envía.
- Automático y Contador se alternan pausando la sesión.
- **Modo Manual**: añade una práctica que olvidaste registrar, eligiendo fecha, hora y duración. Lleva la etiqueta «Manual».
- Título, notas y puntuación sobre 20 opcionales. Sin título se muestra «Practice · fecha».
- **Metrónomo, afinador y bordón** dentro de la sesión (tempo, compás, marcar con toques; nota y cents del La0 al Do8 con La de referencia ajustable; nota tenida con dos timbres).
- **Piezas y etiquetas** en cada sesión, con el tiempo acumulado por obra y por etiqueta.
- **Historial** con vista semanal y mensual (hasta 2099), detalle, edición y borrado de sesiones.
- **Progreso**: rachas, totales, tiempo por semana, evolución de la puntuación, mapa de calor del último año y tiempo por instrumento, obra y etiqueta.
- Ocho idiomas: español, inglés, alemán, francés, italiano, japonés, coreano y chino.
- No molestar: recordatorio o, en Android, activación automática durante la sesión.
- Objetivos diarios o semanales de tiempo, con su barra de progreso.
- Recordatorio diario para practicar (notificación local).
- Exportar e importar tus datos en JSON, sin cuenta.
- Modo claro, oscuro o del sistema.
- Sección «Sobre Flow» y [política de privacidad](PRIVACY.md).
- Estética de tinta electrónica cálida, tipografía de palo seco y animaciones suaves.

Próximamente: copia de seguridad en la nube con inicio de sesión opcional, versión de iOS y publicación en tiendas.

### Instalarla

- **Android:** descarga el archivo `.apk` de la última versión en [Releases](https://github.com/flowmusicdiary/flow/releases) desde el móvil y ábrelo (hay que permitir instalar apps desde el navegador).
- **Web:** [flowmusicdiary.github.io/flow](https://flowmusicdiary.github.io/flow/), en cualquier navegador.

Para desarrolladores: `npm install` y `npx expo start` (las funciones nativas como el MIDI necesitan una compilación de desarrollo, no Expo Go).

### Estructura

```
App.tsx               navegación principal (3 pestañas + pantallas apiladas)
src/store.tsx         datos guardados en el dispositivo (AsyncStorage)
src/i18n.ts           textos en español e inglés
src/locales/          alemán, francés, italiano, japonés, coreano y chino
src/theme.ts          colores y tipografía (Bricolage Grotesque)
src/screens/          pantallas
src/components/       piezas reutilizables
```

### Contacto

¿Algún problema o sugerencia? Escribe a [flow@demiguel.music](mailto:flow@demiguel.music) o abre una [incidencia](https://github.com/flowmusicdiary/flow/issues).

### Apoya Flow

Flow es gratuita y sin ánimo de lucro. Para estar en la App Store, Apple cobra 99 € cada año, y Google Play cobra 25 $ una sola vez. Si te resulta útil, puedes ayudar a cubrir esos costes invitándome a un café en [Buy Me a Coffee](https://buymeacoffee.com/flow.app).

### Licencia

[GNU GPL 3.0](LICENSE). Puedes usar, estudiar, modificar y compartir Flow libremente, pero cualquier versión modificada que se distribuya tiene que seguir siendo código abierto con esta misma licencia.

---

## English

Flow is a free, non-profit, open-source app for logging your music practice on Android, iOS and the web. No ads and no mandatory account: your data stays on your phone.

### What it does (version 1.4)

- **Timer mode**: a stopwatch with pause; the session is saved with the phone's date and time.
- **Automatic mode**: adds time only while you play and pauses after a few seconds of silence. It can listen in two ways:
  - **Microphone or audio input** (USB audio interfaces too). An on-device AI model (YAMNet) ignores speech; singing still counts.
  - **MIDI instrument** via USB or Bluetooth (digital pianos, keyboards, electronic drums…), without using the microphone.
  - On Android it keeps listening with the screen off. Audio is measured on the device and thrown away: never recorded or sent.
- Switch between Automatic and Timer by pausing the session.
- **Manual mode**: add a practice you forgot to log, choosing date, time and duration. It is tagged "Manual".
- Optional title, notes and a score out of 20. Without a title it shows "Practice · date".
- **Metronome, tuner and drone** inside the session (tempo, time signature, tap tempo; note and cents from A0 to C8 with adjustable reference A; sustained note with two timbres).
- **Pieces and tags** on each session, with accumulated time per piece and per tag.
- **History** with weekly and monthly views (up to 2099), plus session details, editing and deleting.
- **Progress**: streaks, totals, time per week, score trend, last-year heatmap and time per instrument, piece and tag.
- Eight languages: Spanish, English, German, French, Italian, Japanese, Korean and Chinese.
- Do Not Disturb: a reminder or, on Android, turned on automatically during the session.
- Daily or weekly time goals with a progress bar.
- Daily practice reminder (local notification).
- Export and import your data as JSON, no account needed.
- Light, dark or system appearance.
- "About Flow" section and [privacy policy](PRIVACY.md).
- Warm e-ink look, sans-serif type and subtle animations.

Coming soon: cloud backup with optional sign-in, iOS version and store releases.

### Install it

- **Android:** on your phone, download the `.apk` file of the latest version from [Releases](https://github.com/flowmusicdiary/flow/releases) and open it (you need to allow installing apps from the browser).
- **Web:** [flowmusicdiary.github.io/flow](https://flowmusicdiary.github.io/flow/), in any browser.

For developers: `npm install` and `npx expo start` (native features such as MIDI need a development build, not Expo Go).

### Structure

```
App.tsx               main navigation (3 tabs + stacked screens)
src/store.tsx         data stored on the device (AsyncStorage)
src/i18n.ts           Spanish and English texts
src/locales/          German, French, Italian, Japanese, Korean and Chinese
src/theme.ts          colours and typography (Bricolage Grotesque)
src/screens/          screens
src/components/       reusable pieces
```

### Contact

Any problem or suggestion? Write to [flow@demiguel.music](mailto:flow@demiguel.music) or open an [issue](https://github.com/flowmusicdiary/flow/issues).

### Support Flow

Flow is free and non-profit. To be on the App Store, Apple charges €99 every year, and Google Play charges a one-time $25. If you find it useful, you can help cover those costs by buying me a coffee on [Buy Me a Coffee](https://buymeacoffee.com/flow.app).

### License

[GNU GPL 3.0](LICENSE). You are free to use, study, modify and share Flow, but any modified version that is distributed must remain open source under this same license.
