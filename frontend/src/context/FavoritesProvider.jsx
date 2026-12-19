import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from './useAuth.js';
import { api } from '../lib/api.js';
import { FavoritesContext } from './favoritesContext.js';

// Loads favourites once (when logged in) and shares them with the entire app.
export function FavoritesProvider({ children }) {
  const { user } = useAuth();

  // Store favourite IDs and the user they belong to,
  // so favourites from one account are never shown in another account.
  const [data, setData] = useState({ userId: null, ids: new Set() });

  // --- Fetch the list from the API when the user logs in ---
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api('/api/favorites')
      .then((list) => {
        if (!cancelled) setData({ userId: user.id, ids: new Set(list.map((m) => m.id)) });
      })
      .catch(() => {}); // If it fails, the hearts appear empty.
    return () => {
      cancelled = true;
    };
  }, [user]);

  // --- Check whether a material is a favourite (only for this user's list) ---
  const isFavorite = useCallback(
    (materialId) => !!user && data.userId === user.id && data.ids.has(materialId),
    [user, data]
  );

  // --- Update the local list (add or remove) ---
  const setFavorite = useCallback((materialId, value) => {
    setData((prev) => {
      const ids = new Set(prev.ids);
      if (value) ids.add(materialId);
      else ids.delete(materialId);
      return { ...prev, ids };
    });
  }, []);

  // --- Add or remove: the heart changes immediately and rolls back only if the API fails ---
  const toggle = useCallback(
    async (materialId) => {
      if (!user) return;
      const wasFavorite = isFavorite(materialId);
      setFavorite(materialId, !wasFavorite);
      try {
        await api(`/api/favorites/${materialId}`, { method: wasFavorite ? 'DELETE' : 'POST' });
      } catch (err) {
        // 409 when adding means "it was already a favourite": leave the state unchanged.
        if (!(err.status === 409 && !wasFavorite)) setFavorite(materialId, wasFavorite);
      }
    },
    [user, isFavorite, setFavorite]
  );
  // "loaded" tells the favourites page that the API list has arrived.
  const loaded = !!user && data.userId === user.id;

  const value = useMemo(() => ({ isFavorite, toggle, loaded }), [isFavorite, toggle, loaded]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}