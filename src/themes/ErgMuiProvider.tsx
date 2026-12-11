'use client';

import { useEffect, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import { ThemeProvider } from '@mui/material/styles';
import { ergSchemeCssVars, ergSchemes } from './erg-color-schemes';
import { createErgTheme } from './erg-enterprise-theme';
import { useActiveErgScheme } from './student-theme-store';

interface Props {
  children: ReactNode;
  portal?: 'admin' | 'teacher' | 'student' | 'crm' | 'lms' | 'lcms' | 'elearning' | 'default';
}

export function ErgMuiProvider({ children }: Props) {
  const schemeId = useActiveErgScheme();
  const scheme = ergSchemes[schemeId];

  // The phone status bar follows the page ground; the light scheme keeps the brand colour index.html ships with.
  useEffect(() => {
    if (schemeId === 'light') return;
    const meta = document.querySelector('meta[name="theme-color"]');
    const brand = meta?.getAttribute('content');
    meta?.setAttribute('content', scheme.color.surfaceSubtle);
    return () => {
      if (brand) meta?.setAttribute('content', brand);
    };
  }, [schemeId, scheme]);

  return (
    <ThemeProvider theme={createErgTheme(schemeId)}>
      <CssBaseline />
      {schemeId === 'light' ? null : <GlobalStyles styles={{ ':root': { ...ergSchemeCssVars(schemeId), colorScheme: scheme.dark ? 'dark' : 'light' } }} />}
      {children}
    </ThemeProvider>
  );
}

export default ErgMuiProvider;
