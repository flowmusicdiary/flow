# Flow

> Just you and your instrument. Register your flow.

Flow es una app gratuita, sin ánimo de lucro y de código abierto para registrar tu práctica musical en Android, iOS y web. Sin anuncios y sin cuenta obligatoria: tus datos se quedan en tu móvil.

## Qué hace (versión 1.0)

- **Modo Contador**: cronómetro con pausa; la sesión se guarda con la fecha y hora del teléfono.
- **Modo Manual**: añade una práctica que olvidaste registrar, eligiendo fecha, hora y duración. Lleva la etiqueta «Manual».
- Título, notas y puntuación sobre 20 opcionales. Sin título se muestra «Practice · fecha».
- **Historial** con vista semanal y mensual (hasta 2099), detalle, edición y borrado de sesiones.
- **Progreso**: rachas, totales, media de puntuación y tiempo por instrumento.
- Primer arranque con idioma (español / inglés) e instrumento; el último usado queda como predeterminado.
- Recordatorio de No molestar con opción «No volver a mostrar».
- Exportación de datos en JSON y sección «Sobre Flow».
- Estética de tinta electrónica cálida y animación de entrada.

Próximamente: modo Automático (micrófono y MIDI), metrónomo y afinador dentro de la sesión, copia de seguridad en la nube con inicio de sesión opcional.

## Probarla en tu móvil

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

## Estructura

```
App.tsx               navegación principal (3 pestañas + pantallas apiladas)
src/store.tsx         datos guardados en el dispositivo (AsyncStorage)
src/i18n.ts           textos en español e inglés
src/theme.ts          colores y tipografía (Literata)
src/screens/          pantallas
src/components/       piezas reutilizables
```

## Licencia

[MIT](LICENSE)
