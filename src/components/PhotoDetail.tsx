import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Link as LinkIcon, Maximize2 } from "lucide-react";
import { originalUrl, thumbnailUrl } from "../models/AstroPhoto";
import { useBackground } from "../BackgroundContext";
import { usePhotos } from "../hooks/usePhotos";
import ImageViewer from "./ImageViewer";

function PhotoDetail() {
  const { id } = useParams<{ id: string }>();
  const { photos, isLoading, error } = usePhotos();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const { setBackground } = useBackground();
  const navigate = useNavigate();

  // Same order as the gallery: newest first.
  const index = photos.findIndex((p) => p.id === Number(id));
  const photo = index >= 0 ? photos[index] : null;
  const newer = index > 0 ? photos[index - 1] : null;
  const older = index >= 0 && index < photos.length - 1 ? photos[index + 1] : null;

  useEffect(() => {
    if (!photo) return;
    setBackground(thumbnailUrl(photo));
    return () => setBackground(null);
  }, [photo, setBackground]);

  useEffect(() => {
    setIsFullscreen(false);
    setCopied(false);
  }, [id]);

  useEffect(() => {
    if (isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && newer) navigate(`/photo/${newer.id}`);
      else if (e.key === "ArrowRight" && older) navigate(`/photo/${older.id}`);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen, newer, older, navigate]);

  const closeViewer = useCallback(() => setIsFullscreen(false), []);

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
        <p className="mt-4">Loading photo info...</p>
      </div>
    );
  }

  if (error || !photo) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">{error || "Photo not found"}</h2>
        <Link to="/" className="text-cyan-400 hover:underline">
          Return to gallery
        </Link>
      </div>
    );
  }

  const isLoaded = loadedId === photo.id;
  const navClass =
    "inline-flex items-center gap-1 rounded-lg bg-gray-800/70 px-3 py-1.5 text-sm transition-colors hover:bg-gray-700";

  const share = () => {
    const shareUrl = `${window.location.origin}${import.meta.env.BASE_URL}?imgid=${photo.id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center hover:text-cyan-300">
          <ArrowLeft size={20} className="mr-2" />
          <span className="sm:hidden">Gallery</span>
          <span className="hidden sm:inline">Return to gallery</span>
        </Link>
        <div className="flex items-center gap-2">
          {newer ? (
            <Link to={`/photo/${newer.id}`} className={navClass} title={`${newer.object} (←)`}>
              <ChevronLeft size={18} /> Newer
            </Link>
          ) : (
            <span className={`${navClass} pointer-events-none opacity-40`}>
              <ChevronLeft size={18} /> Newer
            </span>
          )}
          <span className="whitespace-nowrap text-sm text-gray-300">
            {index + 1} / {photos.length}
          </span>
          {older ? (
            <Link to={`/photo/${older.id}`} className={navClass} title={`${older.object} (→)`}>
              Older <ChevronRight size={18} />
            </Link>
          ) : (
            <span className={`${navClass} pointer-events-none opacity-40`}>
              Older <ChevronRight size={18} />
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-2/3 flex items-start justify-center">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="group relative cursor-zoom-in overflow-hidden rounded-xl"
            title="Open fullscreen viewer"
          >
            {/* The thumbnail holds the layout until the multi-megabyte original arrives. */}
            {!isLoaded && (
              <img
                src={thumbnailUrl(photo)}
                alt=""
                className="max-h-[80vh] w-screen max-w-full object-contain blur-sm"
              />
            )}
            <img
              key={photo.id}
              src={originalUrl(photo)}
              alt={photo.object}
              onLoad={() => setLoadedId(photo.id)}
              className={
                isLoaded
                  ? "max-h-[80vh] w-auto max-w-full object-contain"
                  : "absolute inset-0 h-full w-full opacity-0"
              }
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white opacity-80 transition-opacity group-hover:opacity-100">
              <Maximize2 size={14} />
              {isLoaded ? "Click to zoom" : "Loading full resolution…"}
            </span>
          </button>
        </div>

        <div className="lg:w-1/3 self-start bg-gray-800/70 p-6 rounded-xl">
          <h2 className="text-2xl font-bold mb-2">{photo.object}</h2>
          <div className="flex items-center gap-2 mb-6">
            <h3 className="text-xl text-cyan-200">{photo.date}</h3>
            <button
              onClick={share}
              className="p-1 rounded-full bg-gray-700 hover:bg-gray-600 transition"
              title="Copy share link"
            >
              <LinkIcon size={16} />
            </button>
            {copied && <span className="text-cyan-200 text-sm">Copied</span>}
          </div>

          <div className="space-y-4">
            <DetailItem label="Telescope" value={photo.telescope} />
            <DetailItem label="Camera" value={photo.camera} />
            <DetailItem label="Filters" value={photo.filters} />
            <DetailItem label="Exposure time" value={photo.exposure} />
            <DetailItem label="Frame count" value={photo.frames} />
            <DetailItem label="Total integration time" value={photo.totalExposure} />
            <DetailItem label="Processing" value={photo.processing} />
            {photo.description && photo.description !== "-" && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Description</h3>
                <p className="text-gray-200">{photo.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isFullscreen && (
        <ImageViewer src={originalUrl(photo)} alt={photo.object} onClose={closeViewer} />
      )}
    </>
  );
}

type DetailItemProps = {
  label: string;
  value: string | number | null | undefined;
};

function DetailItem({ label, value }: DetailItemProps) {
  // Missing values, "-" placeholders and a zero frame count are not worth a row.
  if (!value || value === "-") return null;
  return (
    <div className="border-b border-white/10 pb-3">
      <span className="text-cyan-200 text-sm block">{label}</span>
      <span className="text-lg">{value}</span>
    </div>
  );
}

export default PhotoDetail;
