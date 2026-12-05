import { Link } from "react-router-dom";
import { thumbnailUrl, type AstroPhoto } from '../models/AstroPhoto.ts';

function PhotoCard({ photo }: { photo: AstroPhoto }) {
  const meta = [photo.date, photo.totalExposure].filter((v) => v && v !== '-');

  return (
    <Link
      to={`/photo/${photo.id}`}
      className="group relative mb-5 block break-inside-avoid overflow-hidden rounded-xl bg-gray-800 shadow-lg transition-shadow duration-300 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-cyan-400 sm:mb-8"
    >
      <img
        src={thumbnailUrl(photo)}
        alt={photo.object}
        className="block w-full transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-3 pb-2.5 pt-10 text-left">
        <div className="text-sm font-semibold leading-tight">{photo.object}</div>
        {meta.length > 0 && (
          <div className="mt-0.5 text-xs text-gray-300">{meta.join(' · ')}</div>
        )}
      </div>
    </Link>
  );
}

export default PhotoCard;
