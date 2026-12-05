import { useMemo, useState } from 'react';
import PhotoCard from './PhotoCard.tsx';
import { usePhotos } from '../hooks/usePhotos.ts';

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, '');

function GalleryPage() {
  const { photos, isLoading, error } = usePhotos();
  const [searchTerm, setSearchTerm] = useState('');
  const [telescope, setTelescope] = useState<string | null>(null);

  const telescopes = useMemo(
    () => [...new Set(photos.map((photo) => photo.telescope))],
    [photos]
  );

  const filteredPhotos = useMemo(() => {
    const term = normalize(searchTerm);
    return photos.filter((photo) => {
      if (telescope && photo.telescope !== telescope) return false;
      if (!term) return true;
      return [photo.object, photo.telescope, photo.camera, photo.filters].some(
        (field) => normalize(field ?? '').includes(term)
      );
    });
  }, [photos, searchTerm, telescope]);

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition-colors ${
      active
        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-100'
        : 'border-gray-700 bg-gray-800 text-gray-300 hover:border-gray-500'
    }`;

  return (
    <div>
      <div className="mb-8 space-y-3">
        <input
          type="search"
          placeholder="Search object, telescope, filter (M31, NGC 6960...)"
          aria-label="Search photos"
          className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:border-cyan-400 focus:outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {telescopes.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button className={chip(telescope === null)} onClick={() => setTelescope(null)}>
              All
            </button>
            {telescopes.map((name) => (
              <button
                key={name}
                className={chip(telescope === name)}
                onClick={() => setTelescope(telescope === name ? null : name)}
              >
                {name}
              </button>
            ))}
            {!isLoading && (
              <span className="ml-auto text-sm text-gray-400">
                {filteredPhotos.length} of {photos.length} photos
              </span>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
          <p className="mt-4">Loading...</p>
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-xl">{error}</p>
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-xl">Not found</p>
          <p className="text-gray-400 mt-2">Try something different</p>
        </div>
      ) : (
        <div className="columns-1 gap-5 sm:columns-2 sm:gap-8 md:columns-3 lg:columns-4">
          {filteredPhotos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} />
          ))}
        </div>
      )}
    </div>
  );
}

export default GalleryPage;
