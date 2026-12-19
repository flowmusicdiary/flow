import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const native = Platform.OS !== 'web';

/**
 * Apertura sutil al cambiar de sección, al estilo de las ventanas de macOS:
 * la pantalla aparece desde un 96 % de tamaño, con un leve desplazamiento y fundido.
 * Se desactiva si el sistema pide reducir el movimiento.
 */
export function TabTransition({ children }: { children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) v.setValue(1);
        else Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
      });
    return () => { cancelled = true; };
  }, [v]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: v,
        transform: [
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
