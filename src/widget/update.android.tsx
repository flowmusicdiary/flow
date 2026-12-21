import React from 'react';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { ActiveSession, Goal, Lang, Session } from '../types';
import { widgetData } from './data';
import { FlowWidget } from './FlowWidget';

/** Repinta el widget de inicio cuando cambian las sesiones, el idioma o el objetivo. */
export function updateHomeWidget(sessions: Session[], lang: Lang, goal: Goal | null, active?: ActiveSession | null) {
  const data = widgetData(sessions, lang, goal, new Date(), active);
  requestWidgetUpdate({
    widgetName: 'FlowToday',
    renderWidget: () => ({ light: <FlowWidget data={data} theme="light" />, dark: <FlowWidget data={data} theme="dark" /> }),
  }).catch(() => {});
}
