import { useEffect, useState } from 'react';
import type { AstroPhoto } from '../models/AstroPhoto';

// data.json is fetched once and shared by every page, newest photo first.
let cache: Promise<AstroPhoto[]> | null = null;

function loadPhotos(): Promise<AstroPhoto[]> {
  if (!cache) {
    cache = fetch(`${import.meta.env.BASE_URL}data.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<AstroPhoto[]>;
      })
      .then((data) => [...data].sort((a, b) => b.id - a.id))
      .catch((error) => {
        cache = null;
        throw error;
      });
  }
  return cache;
}

export function usePhotos() {
  const [photos, setPhotos] = useState<AstroPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPhotos()
      .then((data) => {
        if (!cancelled) setPhotos(data);
      })
      .catch((err) => {
        if (!cancelled) setError(`Error loading data: ${err}`);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { photos, isLoading, error };
}
