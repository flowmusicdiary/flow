# Flow

> Just you and your instrument. Register your flow.

**[English](#english)** · **[Español](#español)**

Diseñada por / Designed by **Héctor de Miguel**.

---

## Español

Flow es una app gratuita, sin ánimo de lucro y de código abierto para registrar tu práctica musical en Android, iOS y web. Sin anuncios y sin cuenta obligatoria: tus datos se quedan en tu móvil.

### Qué hace (versión 1.2)

- **Modo Contador**: cronómetro con pausa; la sesión se guarda con la fecha y hora del teléfono.
- **Modo Automático**: escucha el micrófono y suma tiempo solo mientras tocas; se pausa tras unos segundos de silencio. Sensibilidad ajustable con medidor en vivo. En el navegador también detecta pianos digitales por MIDI. El audio se mide en el dispositivo y se descarta: nunca se graba ni se envía.
- Automático y Contador se alternan pausando la sesión.
- **Modo Manual**: añade una práctica que olvidaste registrar, eligiendo fecha, hora y duración. Lleva la etiqueta «Manual».
- Título, notas y puntuación sobre 20 opcionales. Sin título se muestra «Practice · fecha».
- **Metrónomo y afinador** dentro de la sesión (tempo, compás, marcar tempo; nota y cents con La de referencia ajustable).
- **Piezas y etiquetas** en cada sesión, con el tiempo acumulado por obra y por etiqueta.
- **Historial** con vista semanal y mensual (hasta 2099), detalle, edición y borrado de sesiones.
- **Progreso**: rachas, totales, tiempo por semana, evolución de la puntuación, mapa de calor del último año y tiempo por instrumento, obra y etiqueta.
- Primer arranque con idioma (español, inglés, alemán, francés, japonés, coreano o chino) e instrumento; el último usado queda como predeterminado.
- Recordatorio de No molestar con opción «No volver a mostrar».
- Objetivos diarios o semanales de tiempo, con su barra de progreso.
- Recordatorio diario para practicar (notificación local).
- Exportar e importar tus datos en JSON, sin cuenta.
- Modo claro, oscuro o del sistema.
- Sección «Sobre Flow» y [política de privacidad](PRIVACY.md).
- Estética de tinta electrónica cálida, tipografía de palo seco y animaciones suaves.

Próximamente: MIDI en la app del móvil, copia de seguridad en la nube con inicio de sesión opcional.

### Probarla en tu móvil

1. Instala **Expo Go** desde Play Store o App Store.
2. En un ordenador con [Node.js](https://nodejs.org) instalado:
   ```bash
   git clone https://github.com/flowmusicdiary/flow
   cd flow
   npm install
   npx expo start
   ```
3. Escanea el código QR que aparece con la cámara (iPhone) o con Expo Go (Android). El móvil y el ordenador deben estar en la misma red wifi.

Versión web de prueba: `npx expo start --web`, o `npx expo export --platform web` para generar los archivos `.html`.

### Estructura

```
App.tsx               navegación principal (3 pestañas + pantallas apiladas)
src/store.tsx         datos guardados en el dispositivo (AsyncStorage)
src/i18n.ts           textos en español e inglés
src/locales/          alemán, francés, japonés, coreano y chino
src/theme.ts          colores y tipografía (Bricolage Grotesque)
src/screens/          pantallas
src/components/       piezas reutilizables
```

### Licencia

[MIT](LICENSE)

---

## English

Flow is a free, non-profit, open-source app for logging your music practice on Android, iOS and the web. No ads and no mandatory account: your data stays on your phone.

### What it does (version 1.2)

- **Timer mode**: a stopwatch with pause; the session is saved with the phone's date and time.
- **Automatic mode**: listens to the microphone and adds time only while you play; pauses after a few seconds of silence. Adjustable sensitivity with a live meter. In the browser it also detects digital pianos via MIDI. Audio is measured on the device and thrown away: never recorded or sent.
- Switch between Automatic and Timer by pausing the session.
- **Manual mode**: add a practice you forgot to log, choosing date, time and duration. It is tagged "Manual".
- Optional title, notes and a score out of 20. Without a title it shows "Practice · date".
- **Metronome and tuner** inside the session (tempo, time signature, tap tempo; note and cents with adjustable reference A).
- **Pieces and tags** on each session, with accumulated time per piece and per tag.
- **History** with weekly and monthly views (up to 2099), plus session details, editing and deleting.
- **Progress**: streaks, totals, time per week, score trend, last-year heatmap and time per instrument, piece and tag.
- First launch asks for language (Spanish, English, German, French, Japanese, Korean or Chinese) and instrument; the last one used becomes the default.
- Do Not Disturb reminder with a "Don't show again" option.
- Daily or weekly time goals with a progress bar.
- Daily practice reminder (local notification).
- Export and import your data as JSON, no account needed.
- Light, dark or system appearance.
- "About Flow" section and [privacy policy](PRIVACY.md).
- Warm e-ink look, sans-serif type and subtle animations.

Coming soon: MIDI in the phone app, cloud backup with optional sign-in.

### Try it on your phone

1. Install **Expo Go** from the Play Store or App Store.
2. On a computer with [Node.js](https://nodejs.org) installed:
   ```bash
   git clone https://github.com/flowmusicdiary/flow
   cd flow
   npm install
   npx expo start
   ```
3. Scan the QR code with the camera (iPhone) or with Expo Go (Android). Phone and computer must be on the same Wi-Fi.

Web test version: `npx expo start --web`, or `npx expo export --platform web` to build the `.html` files.

### Structure

```
App.tsx               main navigation (3 tabs + stacked screens)
src/store.tsx         data stored on the device (AsyncStorage)
src/i18n.ts           Spanish and English texts
src/locales/          German, French, Japanese, Korean and Chinese
src/theme.ts          colours and typography (Bricolage Grotesque)
src/screens/          screens
src/components/       reusable pieces
```

### License

[MIT](LICENSE)
