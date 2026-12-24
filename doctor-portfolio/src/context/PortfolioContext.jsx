import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getPortfolio } from '../services/portfolioService';
import { getErrorMessage } from '../services/api';
import { HERO } from '../data/heroContent';

const PortfolioContext = createContext(null);

const EMPTY = { settings: null, clinics: [], services: [], testimonials: [], videos: [], awards: [], publications: [], blogs: [], education: [] };

/**
 * Public website content from the backend (GET /portfolio – published items only), loaded once per visit
 * and shared by every public page. The doctor edits it in the dashboard; nothing is hard-coded here.
 */
export function PortfolioProvider({ children }) {
  const [state, setState] = useState({ data: EMPTY, loading: true, error: '' });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await getPortfolio();
      setState({ data: { ...EMPTY, ...data }, loading: false, error: '' });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: getErrorMessage(err, 'The website content could not be loaded.') }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(() => {
    const settings = state.data.settings;
    return {
      ...state.data,
      // Backend unreachable: keep booking, call and social buttons working from the fixed content.
      clinics: state.error && !state.data.clinics.length ? HERO.clinics : state.data.clinics,
      profile: settings?.profile?.name ? settings.profile : HERO.profile,
      contact: settings?.contact || HERO.contact,
      social: settings?.social || HERO.social,
      loading: state.loading,
      error: state.error,
      reload: load,
    };
  }, [state, load]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
