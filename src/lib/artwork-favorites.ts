export const FAVORITES_KEY = "stuarts-favorite-artworks";

export function readFavorites(storage: Storage): string[] {
  const saved = storage.getItem(FAVORITES_KEY);
  if (saved === null) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === "string")) {
    throw new Error("Saved artwork data is invalid.");
  }
  return parsed;
}

export function toggleFavorite(storage: Storage, artworkId: string): string[] {
  const saved = readFavorites(storage);
  const updated = saved.includes(artworkId)
    ? saved.filter((id) => id !== artworkId)
    : [...saved, artworkId];
  storage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  return updated;
}
