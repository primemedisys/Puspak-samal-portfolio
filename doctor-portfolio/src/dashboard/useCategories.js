import { useEffect, useState } from 'react';
import { listCategories } from '../services/patientService';

// Categories change rarely, so they are cached for the session and refreshed after edits.
let cache = null;
let inflight = null;
const listeners = new Set();

export function invalidateCategories() {
  cache = null;
  inflight = null;
  load().then(() => listeners.forEach((fn) => fn(cache)));
}

function load() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = listCategories({ includeInactive: 'true' })
      .then((d) => (cache = d.items))
      .finally(() => (inflight = null));
  }
  return inflight;
}

/** All categories (including inactive). Use `.filter(c => c.isActive)` for pickers. */
export default function useCategories() {
  const [items, setItems] = useState(cache || []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let alive = true;
    listeners.add(setItems);
    load()
      .then((c) => alive && setItems(c))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
      listeners.delete(setItems);
    };
  }, []);

  return { categories: items, active: items.filter((c) => c.isActive), loading };
}
