'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AmbientEffectLayer } from '@/components/appearance/AmbientEffectLayer';
import type { PlatformTheme } from '@/types/database';

// Mounted once in the root layout. Reads the current user's
// theme_key/ambient_effect_key from their profile and applies the
// theme as CSS custom properties on :root — see tailwind.config.ts,
// where gold/background/surface now resolve through these variables
// with the original hex values as fallback, so every existing
// component that already uses bg-gold/text-gold/bg-background
// re-skins automatically without being touched.
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const [ambientKey, setAmbientKey] = useState('none');
  const [ambientIntensity, setAmbientIntensity] = useState<'low' | 'medium' | 'high'>('medium');

  useEffect(() => {
    let cancelled = false;

    function hexToRgbTriple(hex: string): string | null {
      const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      if (!match) return null;
      const [, r, g, b] = match;
      return `${parseInt(r, 16)} ${parseInt(g, 16)} ${parseInt(b, 16)}`;
    }

    async function applyForUser(themeKey: string, ambient: string, intensity: 'low' | 'medium' | 'high') {
      const { data: theme } = await supabase
        .from('platform_themes')
        .select('*')
        .eq('key', themeKey)
        .maybeSingle();

      if (cancelled) return;
      const t = theme as PlatformTheme | null;
      const root = document.documentElement;

      if (t?.colors) {
        // Hex form: consumed by plain CSS var() usages (globals.css).
        root.style.setProperty('--color-gold', t.colors.primary);
        root.style.setProperty('--color-background', t.colors.background);
        root.style.setProperty('--color-surface', t.colors.surface);

        // Space-separated RGB triple form: required by Tailwind's
        // rgb(var(--x) / <alpha-value>) pattern in tailwind.config.ts,
        // which is what makes opacity utilities (bg-gold/20 etc., used
        // throughout the app) work with a CSS-variable-driven color.
        const goldRgb = hexToRgbTriple(t.colors.primary);
        const bgRgb = hexToRgbTriple(t.colors.background);
        const surfaceRgb = hexToRgbTriple(t.colors.surface);
        if (goldRgb) root.style.setProperty('--color-gold-rgb', goldRgb);
        if (bgRgb) root.style.setProperty('--color-background-rgb', bgRgb);
        if (surfaceRgb) root.style.setProperty('--color-surface-rgb', surfaceRgb);
      } else {
        root.style.removeProperty('--color-gold');
        root.style.removeProperty('--color-background');
        root.style.removeProperty('--color-surface');
        root.style.removeProperty('--color-gold-rgb');
        root.style.removeProperty('--color-background-rgb');
        root.style.removeProperty('--color-surface-rgb');
      }

      setAmbientKey(ambient);
      setAmbientIntensity(intensity);
    }

    async function load() {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('theme_key, ambient_effect_key, ambient_intensity')
        .eq('id', user.id)
        .single();

      if (profile) applyForUser(profile.theme_key, profile.ambient_effect_key, profile.ambient_intensity);
    }

    load();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) load();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return (
    <>
      <AmbientEffectLayer effectKey={ambientKey} intensity={ambientIntensity} />
      {children}
    </>
  );
}
