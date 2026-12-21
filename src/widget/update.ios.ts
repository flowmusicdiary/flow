import { ExtensionStorage } from '@bacons/apple-targets';
import { dayKey } from '../time';
import { ActiveSession, Goal, Lang, Session } from '../types';
import { widgetData } from './data';

// Debe coincidir con el App Group de app.json y con targets/widget/FlowWidget.swift
const storage = new ExtensionStorage('group.io.github.flowmusicdiary.flow');

/** Guarda en el App Group lo que muestra el widget de iPhone y le pide que se repinte. */
export function updateHomeWidget(sessions: Session[], lang: Lang, goal: Goal | null, active?: ActiveSession | null) {
  try {
    const d = widgetData(sessions, lang, goal, new Date(), active);
    storage.set('day', dayKey(new Date()));
    storage.set('todayLabel', d.todayLabel);
    storage.set('today', d.today);
    storage.set('streakLabel', d.streakLabel);
    storage.set('streak', d.streak);
    storage.set('goalRatio', d.goalRatio === null ? undefined : d.goalRatio);
    ExtensionStorage.reloadWidget('FlowWidget');
  } catch {}
}
