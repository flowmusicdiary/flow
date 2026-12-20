import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';

export type Tab = 'practice' | 'history' | 'progress';
export type Route =
  | { name: 'settings'; section?: 'general' | 'practice' | 'data' | 'help' }
  | { name: 'about' }
  | { name: 'privacy' }
  | { name: 'session'; id: string }
  | { name: 'manual'; editId?: string };

interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  stack: Route[];
  push: (r: Route) => void;
  back: () => void;
}

const Ctx = createContext<Nav | null>(null);

/**
 * Navegación deliberadamente simple: tres pestañas y, encima, una pila de pantallas
 * que siempre se cierran con «Atrás» (o el botón atrás de Android) volviendo a donde estabas.
 */
export function NavProvider({ children }: { children: React.ReactNode }) {
  const [tab, setTabState] = useState<Tab>('practice');
  const [stack, setStack] = useState<Route[]>([]);

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const setTab = useCallback((t: Tab) => {
    setStack([]);
    setTabState(t);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 0) {
        back();
        return true;
      }
      if (tab !== 'practice') {
        setTabState('practice');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, tab, back]);

  const value = useMemo(() => ({ tab, setTab, stack, push, back }), [tab, setTab, stack, push, back]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNav() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useNav outside NavProvider');
  return v;
}
