import { Lang } from './types';
import { dePrivacy } from './locales/de';
import { frPrivacy } from './locales/fr';
import { jaPrivacy } from './locales/ja';
import { koPrivacy } from './locales/ko';
import { zhPrivacy } from './locales/zh';
import { itPrivacy } from './locales/it';

/** Texto de la política de privacidad. Mantener igual que PRIVACY.md. */
export const PRIVACY_UPDATED = '2026-12-20';

export const privacyText: Record<Lang, { title: string; body: { h: string; p: string }[] }> = {
  es: {
    title: 'Política de privacidad',
    body: [
      { h: 'En resumen', p: 'Flow no recoge, envía ni vende ningún dato. No hay cuentas obligatorias, anuncios, analíticas ni rastreadores.' },
      { h: 'Qué se guarda', p: 'Tus sesiones (fecha, duración, instrumento, modo y, si los añades, título, notas y puntuación) y tus ajustes. Todo se guarda solo en tu dispositivo.' },
      { h: 'Exportar e importar', p: 'Cuando exportas tus datos, Flow crea un archivo y tú decides dónde guardarlo o a quién enviarlo. Al importar, Flow solo lee el archivo que eliges.' },
      { h: 'Notificaciones', p: 'El recordatorio diario es una notificación local programada en tu propio móvil. No pasa por ningún servidor. En Android, mientras una sesión automática escucha, Flow muestra una notificación fija para poder seguir con la pantalla apagada. Si activas «Activar No molestar al empezar», Flow solo cambia ese modo durante la sesión y lo devuelve como estaba.' },
      { h: 'Micrófono y MIDI', p: 'El modo Automático usa el micrófono solo mientras hay una sesión automática en marcha (o mientras pruebas el micrófono en Ajustes), para medir el volumen y saber si estás tocando, y para la afinación si abres el afinador. Si tienes activado «Ignorar la voz hablada», un modelo de inteligencia artificial (YAMNet, de código abierto) analiza dentro del dispositivo el último segundo de sonido para distinguir la voz de la música; el modelo viene incluido en Flow y no consulta ningún servidor. Cada fragmento de sonido se mide en el dispositivo al momento y se descarta: no se graba, no se guarda en ningún archivo y nunca se envía. Si conectas un piano digital por MIDI, Flow solo detecta que hay notas, no cuáles. Con un instrumento MIDI, Flow no usa el micrófono. El permiso de Bluetooth solo sirve para encontrar y conectar tu instrumento MIDI.' },
      { h: 'Grabaciones', p: 'Flow solo graba cuando pulsas el botón Grabar dentro de una sesión, y en pantalla se indica mientras graba. Cada toma se guarda como archivo .mp3 en la carpeta privada de Flow en tu dispositivo y nunca se envía a ningún sitio. Por defecto se borran solas a los 30 días (puedes cambiarlo en Ajustes), salvo las que marques con una estrella. Solo salen del dispositivo si tú decides compartir o descargar una toma, o si marcas «Incluir las grabaciones» al exportar. En la versión web, las grabaciones solo existen mientras la página está abierta.' },
      { h: 'Copias de seguridad', p: 'Copia automática (opcional): si eliges una carpeta en Ajustes, Flow guarda allí un archivo con tus datos cada día o cada semana (y tus grabaciones, si lo marcas). La carpeta la eliges tú con el selector del sistema y puede estar en tu móvil o en tu propia nube (Google Drive, Proton Drive, Dropbox…); Flow no tiene servidores ni cuentas y nunca ve tus contraseñas. Copia de Android: Android puede guardar los datos de Flow, sin las grabaciones, en la copia de seguridad de tu cuenta de Google, según cómo la tengas configurada en el móvil.' },
      { h: 'Código abierto', p: 'El código de Flow es público, así que cualquiera puede comprobar que lo que dice esta política es cierto.' },
      { h: 'Contacto', p: 'Para cualquier duda sobre privacidad, escribe a flow@demiguel.music o abre una incidencia en el repositorio de Flow en GitHub.' },
    ],
  },
  en: {
    title: 'Privacy policy',
    body: [
      { h: 'In short', p: 'Flow does not collect, send or sell any data. There are no mandatory accounts, ads, analytics or trackers.' },
      { h: 'What is stored', p: 'Your sessions (date, duration, instrument, mode and, if you add them, title, notes and score) and your settings. Everything is stored only on your device.' },
      { h: 'Export and import', p: 'When you export your data, Flow creates a file and you decide where to save it or who to send it to. When importing, Flow only reads the file you choose.' },
      { h: 'Notifications', p: 'The daily reminder is a local notification scheduled on your own phone. It does not go through any server. On Android, while an automatic session is listening, Flow shows a persistent notification so it can keep going with the screen off. If you turn on \"Turn on Do Not Disturb when starting\", Flow only changes that mode during the session and puts it back as it was.' },
      { h: 'Microphone and MIDI', p: 'Automatic mode uses the microphone only while an automatic session is running (or while you test the microphone in Settings), to measure the volume and tell whether you are playing, and to measure pitch if you open the tuner. If \"Ignore speech\" is on, an artificial intelligence model (YAMNet, open source) analyses the last second of sound on the device to tell speech from music; the model ships with Flow and does not contact any server. Each piece of sound is measured on the device in real time and thrown away: it is not recorded, not saved to any file and never sent. If you connect a digital piano via MIDI, Flow only detects that notes are being played, not which ones. With a MIDI instrument, Flow does not use the microphone. Bluetooth permission is only used to find and connect your MIDI instrument.' },
      { h: 'Recordings', p: 'Flow only records when you press the Record button inside a session, and the screen shows when it is recording. Each take is saved as an .mp3 file in Flow\'s private folder on your device and is never sent anywhere. By default they are deleted automatically after 30 days (you can change this in Settings), except the ones you star. They only leave your device if you choose to share or download a take, or tick "Include recordings" when exporting. In the web version, recordings only exist while the page is open.' },
      { h: 'Backups', p: 'Automatic backup (optional): if you choose a folder in Settings, Flow saves a file with your data there every day or every week (and your recordings, if you tick it). You choose the folder with the system picker, and it can be on your phone or in your own cloud (Google Drive, Proton Drive, Dropbox…); Flow has no servers or accounts and never sees your passwords. Android backup: Android may include Flow\'s data, without recordings, in your Google account\'s backup, depending on how you have it set up on your phone.' },
      { h: 'Open source', p: "Flow's code is public, so anyone can check that what this policy says is true." },
      { h: 'Contact', p: "For any privacy question, write to flow@demiguel.music or open an issue in Flow's GitHub repository." },
    ],
  },
  de: dePrivacy,
  fr: frPrivacy,
  ja: jaPrivacy,
  ko: koPrivacy,
  zh: zhPrivacy,
  it: itPrivacy,
};
