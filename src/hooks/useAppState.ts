import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode } from '../types/portfolio';
import { foley } from '../audio/foley';

const COFFEE_STORAGE_KEY = 'ns_coffee_cups_v1';
const THEME_STORAGE_KEY = 'ns_studio_theme_v1';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useViewportBreakpoint(maxWidth = 767): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth <= maxWidth;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [maxWidth]);

  return isMobile;
}

export function useStudioPreferences() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'daylight' ? 'daylight' : '2am';
    } catch {
      return '2am';
    }
  });

  const [sfxEnabled, setSfxEnabled] = useState<boolean>(false);
  const [debugMode, setDebugMode] = useState<boolean>(false);

  const [coffeeCount, setCoffeeCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(COFFEE_STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  // Show the KineticTextLoader loading sequence on every fresh page load/reload (skippable on click/ESC)
  const [coldOpenSeen, setColdOpenSeen] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const hex = theme === '2am' ? '#07080B' : '#F3F0E8';
    const dynamicMeta = document.getElementById('dynamic-theme-color');
    if (dynamicMeta) {
      dynamicMeta.setAttribute('content', hex);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage unavailability
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.debug = debugMode ? 'true' : 'false';
  }, [debugMode]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === '2am' ? 'daylight' : '2am';
      foley.playThemeFlip(next === 'daylight');
      return next;
    });
  }, []);

  const toggleSfx = useCallback(() => {
    const nowMuted = foley.toggleMute();
    setSfxEnabled(!nowMuted);
  }, []);

  const toggleDebugMode = useCallback(() => {
    foley.playMechanicalClick();
    setDebugMode((prev) => !prev);
  }, []);

  const incrementCoffee = useCallback((): number => {
    let nextValue = 1;
    setCoffeeCount((prev) => {
      nextValue = prev + 1;
      try {
        localStorage.setItem(COFFEE_STORAGE_KEY, String(nextValue));
      } catch {
        // ignore storage errors
      }
      return nextValue;
    });
    foley.playComicPop();
    return nextValue;
  }, []);

  const markColdOpenComplete = useCallback(() => {
    setColdOpenSeen(true);
  }, []);

  const resetColdOpenForReplay = useCallback(() => {
    setColdOpenSeen(false);
  }, []);

  return {
    theme,
    toggleTheme,
    sfxEnabled,
    toggleSfx,
    debugMode,
    toggleDebugMode,
    coffeeCount,
    incrementCoffee,
    coldOpenSeen,
    markColdOpenComplete,
    resetColdOpenForReplay,
  };
}
