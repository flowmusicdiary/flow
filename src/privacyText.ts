import { Lang } from './types';

/** Texto de la política de privacidad. Mantener igual que PRIVACY.md. */
export const PRIVACY_UPDATED = '2026-12-19';

export const privacyText: Record<Lang, { title: string; body: { h: string; p: string }[] }> = {
  es: {
    title: 'Política de privacidad',
    body: [
      { h: 'En resumen', p: 'Flow no recoge, envía ni vende ningún dato. No hay cuentas obligatorias, anuncios, analíticas ni rastreadores.' },
      { h: 'Qué se guarda', p: 'Tus sesiones (fecha, duración, instrumento, modo y, si los añades, título, notas y puntuación) y tus ajustes. Todo se guarda solo en tu dispositivo.' },
      { h: 'Exportar e importar', p: 'Cuando exportas tus datos, Flow crea un archivo y tú decides dónde guardarlo o a quién enviarlo. Al importar, Flow solo lee el archivo que eliges.' },
      { h: 'Notificaciones', p: 'El recordatorio diario es una notificación local programada en tu propio móvil. No pasa por ningún servidor.' },
      { h: 'Micrófono (próximamente)', p: 'El futuro modo Automático usará el micrófono solo para detectar si estás tocando. El audio se analizará en el dispositivo y nunca se grabará ni se enviará.' },
      { h: 'Copia en la nube (próximamente)', p: 'Si en el futuro se añade una copia de seguridad con inicio de sesión, será opcional y esta política se actualizará antes explicando qué se guarda y dónde.' },
      { h: 'Código abierto', p: 'El código de Flow es público, así que cualquiera puede comprobar que lo que dice esta política es cierto.' },
      { h: 'Contacto', p: 'Para cualquier duda sobre privacidad, abre una incidencia en el repositorio de Flow en GitHub.' },
    ],
  },
  en: {
    title: 'Privacy policy',
    body: [
      { h: 'In short', p: 'Flow does not collect, send or sell any data. There are no mandatory accounts, ads, analytics or trackers.' },
      { h: 'What is stored', p: 'Your sessions (date, duration, instrument, mode and, if you add them, title, notes and score) and your settings. Everything is stored only on your device.' },
      { h: 'Export and import', p: 'When you export your data, Flow creates a file and you decide where to save it or who to send it to. When importing, Flow only reads the file you choose.' },
      { h: 'Notifications', p: 'The daily reminder is a local notification scheduled on your own phone. It does not go through any server.' },
      { h: 'Microphone (coming soon)', p: 'The future Automatic mode will use the microphone only to detect whether you are playing. Audio will be analysed on the device and never recorded or sent.' },
      { h: 'Cloud backup (coming soon)', p: 'If a backup with sign-in is added in the future, it will be optional and this policy will be updated beforehand to explain what is stored and where.' },
      { h: 'Open source', p: "Flow's code is public, so anyone can check that what this policy says is true." },
      { h: 'Contact', p: "For any privacy question, open an issue in Flow's GitHub repository." },
    ],
  },
};
