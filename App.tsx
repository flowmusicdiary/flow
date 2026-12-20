import {
  BricolageGrotesque_400Regular, BricolageGrotesque_500Medium, BricolageGrotesque_600SemiBold, useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, useColorScheme, View, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AgendaIcon, BarsIcon, StopwatchIcon } from './src/components/Icons';
import { ToastProvider } from './src/components/motion';
import { Splash } from './src/components/Splash';
import { TabTransition } from './src/components/TabTransition';
import { NavProvider, Tab, useNav } from './src/nav';
import { ActiveSession } from './src/screens/ActiveSession';
import { History } from './src/screens/History';
import { Onboarding } from './src/screens/Onboarding';
import { Practice } from './src/screens/Practice';
import { Privacy } from './src/screens/Privacy';
import { Progress } from './src/screens/Progress';
import { ManualEntry, SessionDetail } from './src/screens/SessionScreens';
import { Settings } from './src/screens/Settings';
import { StoreProvider, useStore } from './src/store';
import { applyScheme, colors, Scheme, themed } from './src/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ BricolageGrotesque_400Regular, BricolageGrotesque_500Medium, BricolageGrotesque_600SemiBold });
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <NavProvider>
          <Themed fontsReady={fontsLoaded || !!fontError} />
        </NavProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/** Aplica el modo claro/oscuro (o el del sistema) y vuelve a pintar la app cuando cambia. */
function Themed({ fontsReady }: { fontsReady: boolean }) {
  const { settings } = useStore();
  const system = useColorScheme();
  const scheme: Scheme = settings.theme === 'system' ? (system === 'dark' ? 'dark' : 'light') : settings.theme;
  const [applied, setApplied] = useState<Scheme | null>(null);
  if (applied !== scheme) {
    applyScheme(scheme);
    setApplied(scheme);
  }
  return (
    <React.Fragment key={scheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ToastProvider>
        <Root fontsReady={fontsReady} />
      </ToastProvider>
    </React.Fragment>
  );
}

let splashDone = false;

function Root({ fontsReady }: { fontsReady: boolean }) {
  const { ready, settings, active } = useStore();
  // La animación de entrada solo se ve al abrir la app, no al cambiar de modo claro/oscuro.
  const [splash, setSplash] = useState(!splashDone);
  const loaded = ready && fontsReady;

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      {loaded && (!settings.onboarded ? <Onboarding /> : active ? <ActiveSession /> : <Main />)}
      {splash && <Splash ready={loaded} onDone={() => { splashDone = true; setSplash(false); }} />}
    </View>
  );
}

function Main() {
  const { tab, stack } = useNav();
  const top = stack[stack.length - 1];

  // Las pantallas apiladas (detalle, ajustes…) ocupan toda la pantalla y se cierran con «Atrás».
  if (top) {
    const screen = (() => {
      switch (top.name) {
        case 'settings': return <Settings section={top.section} />;
        case 'privacy': return <Privacy />;
        case 'session': return <SessionDetail id={top.id} />;
        case 'manual': return <ManualEntry key={top.editId ?? 'new'} editId={top.editId} />;
      }
    })();
    return <TabTransition key={`${stack.length}-${top.name}`}>{screen}</TabTransition>;
  }

  return (
    <View style={{ flex: 1 }}>
      <TabTransition key={tab}>
        {tab === 'practice' && <Practice />}
        {tab === 'history' && <History />}
        {tab === 'progress' && <Progress />}
      </TabTransition>
      <TabBar />
    </View>
  );
}

const TAB_ICONS = { practice: StopwatchIcon, history: AgendaIcon, progress: BarsIcon };

function TabBar() {
  const { tab, setTab } = useNav();
  const { t } = useStore();
  const tabs: Tab[] = ['practice', 'history', 'progress'];
  return (
    <SafeAreaView edges={['bottom']} style={s.bar}>
      <View style={s.inner}>
        {tabs.map((k) => {
          const on = tab === k;
          const Icon = TAB_ICONS[k];
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={s.tab} accessibilityRole="tab" accessibilityLabel={t.tabs[k]} accessibilityState={{ selected: on }}>
              <View style={[s.mark, on && { backgroundColor: colors.ink }]} />
              <Icon size={28} color={on ? colors.ink : colors.muted} strong={on} />
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const s = themed(() => StyleSheet.create({
  bar: { borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.paperDeep },
  inner: { flexDirection: 'row', width: '100%', maxWidth: 640, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 60, paddingBottom: 4 },
  mark: { width: 28, height: 3, borderRadius: 2, marginBottom: 8, backgroundColor: 'transparent' },
}));
