import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";

const MIN_SCALE = 1;
const MAX_SCALE = 8;

type View = { scale: number; x: number; y: number };
type Point = { x: number; y: number };

const INITIAL: View = { scale: 1, x: 0, y: 0 };

type Props = { src: string; alt: string; onClose: () => void };

/**
 * Fullscreen viewer. Wheel and pinch zoom toward the pointer, drag pans,
 * double-click toggles zoom, Escape or a click on the backdrop closes.
 */
function ImageViewer({ src, alt, onClose }: Props) {
  const [view, setView] = useState<View>(INITIAL);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const moved = useRef(false);

  // Point relative to the container centre, which is the transform origin.
  const toLocal = (clientX: number, clientY: number): Point => {
    const rect = containerRef.current!.getBoundingClientRect();
    return {
      x: clientX - rect.left - rect.width / 2,
      y: clientY - rect.top - rect.height / 2,
    };
  };

  const clampView = (next: View): View => {
    if (next.scale <= MIN_SCALE) return INITIAL;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return next;
    const maxX = (rect.width * (next.scale - 1)) / 2;
    const maxY = (rect.height * (next.scale - 1)) / 2;
    return {
      scale: next.scale,
      x: Math.max(-maxX, Math.min(maxX, next.x)),
      y: Math.max(-maxY, Math.min(maxY, next.y)),
    };
  };

  // Zoom by `factor`, keeping the image point under `at` in place.
  const zoomAt = useCallback((factor: number, at: Point = { x: 0, y: 0 }) => {
    setView((prev) => {
      const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * factor));
      const ratio = scale / prev.scale;
      return clampView({
        scale,
        x: at.x - (at.x - prev.x) * ratio,
        y: at.y - (at.y - prev.y) * ratio,
      });
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") zoomAt(1.25);
      else if (e.key === "-") zoomAt(0.8);
      else if (e.key === "0") setView(INITIAL);
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, zoomAt]);

  // React attaches wheel listeners as passive, so preventDefault needs a native one.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.002), toLocal(e.clientX, e.clientY));
    };
    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [zoomAt]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) moved.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const previous = pointers.current.get(e.pointerId);
    if (!previous) return;
    const current = { x: e.clientX, y: e.clientY };

    if (pointers.current.size === 1) {
      const dx = current.x - previous.x;
      const dy = current.y - previous.y;
      if (Math.abs(dx) + Math.abs(dy) > 0) {
        moved.current = true;
        setView((prev) => clampView({ ...prev, x: prev.x + dx, y: prev.y + dy }));
      }
    } else if (pointers.current.size === 2) {
      const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(current.x - other.x, current.y - other.y);
      moved.current = true;
      if (before > 0) {
        zoomAt(after / before, toLocal((current.x + other.x) / 2, (current.y + other.y) / 2));
      }
    }
    pointers.current.set(e.pointerId, current);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setIsDragging(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (e.target === containerRef.current && !moved.current) onClose();
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (view.scale > 1) setView(INITIAL);
    else zoomAt(3, toLocal(e.clientX, e.clientY));
  };

  const buttonClass = "text-white p-2 rounded-full hover:bg-white/20 transition-colors";

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex touch-none select-none items-center justify-center overflow-hidden bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleClick}
    >
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2 rounded-full bg-black/50 p-2 backdrop-blur-sm">
        <button className={buttonClass} onClick={() => zoomAt(0.8)} title="Zoom out (-)">
          <Minus size={22} />
        </button>
        <span className="mx-1 w-12 text-center text-sm text-white">
          {Math.round(view.scale * 100)}%
        </span>
        <button className={buttonClass} onClick={() => zoomAt(1.25)} title="Zoom in (+)">
          <Plus size={22} />
        </button>
        <button className={buttonClass} onClick={() => setView(INITIAL)} title="Reset zoom (0)">
          <RotateCcw size={22} />
        </button>
        <div className="mx-1 h-6 w-px bg-white/30"></div>
        <button
          className="text-white p-2 rounded-full hover:bg-red-500/50 transition-colors"
          onClick={onClose}
          title="Close (Esc)"
        >
          <X size={22} />
        </button>
      </div>

      <img
        src={src}
        alt={alt}
        draggable={false}
        className="max-h-full max-w-full object-contain"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transition: isDragging ? "none" : "transform 0.08s ease-out",
          cursor: view.scale > 1 ? (isDragging ? "grabbing" : "grab") : "zoom-in",
        }}
        onDoubleClick={handleDoubleClick}
      />
    </div>
  );
}

export default ImageViewer;
