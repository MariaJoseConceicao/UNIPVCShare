import { useContext } from 'react';
import { FavoritesContext } from './favoritesContext.js';

// Shortcut for using favourites in any component:
// const { isFavorite, toggle } = useFavorites();
export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites tem de ser usado dentro do FavoritesProvider');
  return ctx;
}