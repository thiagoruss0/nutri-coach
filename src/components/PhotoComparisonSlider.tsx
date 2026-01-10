import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PhotoComparisonSliderProps {
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  initialPosition?: number;
}

export const PhotoComparisonSlider: React.FC<PhotoComparisonSliderProps> = ({
  beforeImageUrl,
  afterImageUrl,
  beforeLabel = "Antes",
  afterLabel = "Depois",
  initialPosition = 50,
}) => {
  const [sliderPosition, setSliderPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    handleMove(e.clientX);
  }, [handleMove]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setIsDragging(true);
    handleMove(e.touches[0].clientX);
  }, [handleMove]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        handleMove(e.clientX);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        handleMove(e.touches[0].clientX);
      }
    };

    const handleEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleEnd);
      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleEnd);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, handleMove]);

  // Keyboard support
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      setSliderPosition(prev => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      setSliderPosition(prev => Math.min(100, prev + 5));
    }
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-[3/4] rounded-lg overflow-hidden cursor-ew-resize select-none bg-muted"
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="slider"
      aria-label="Comparador de fotos"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(sliderPosition)}
    >
      {/* Before Image (Background - always full width) */}
      <img
        src={beforeImageUrl}
        alt="Foto anterior"
        className="absolute inset-0 w-full h-full object-cover"
        draggable={false}
      />

      {/* After Image (Foreground - clipped by slider position) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${sliderPosition}%` }}
      >
        <img
          src={afterImageUrl}
          alt="Foto atual"
          className="absolute inset-0 h-full object-cover"
          style={{ 
            width: containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%',
            maxWidth: 'none'
          }}
          draggable={false}
        />
      </div>

      {/* Labels */}
      <div className="absolute top-3 left-3 z-10">
        <span className="px-2 py-1 text-xs font-medium bg-background/80 backdrop-blur-sm rounded-md text-foreground">
          {afterLabel}
        </span>
      </div>
      <div className="absolute top-3 right-3 z-10">
        <span className="px-2 py-1 text-xs font-medium bg-background/80 backdrop-blur-sm rounded-md text-foreground">
          {beforeLabel}
        </span>
      </div>

      {/* Slider Line */}
      <div
        className="absolute top-0 bottom-0 z-20 pointer-events-none"
        style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
      >
        {/* Vertical Line */}
        <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-white shadow-lg" />
        
        {/* Handle */}
        <div 
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center transition-transform ${
            isDragging ? 'scale-110' : 'hover:scale-105'
          }`}
        >
          <ChevronLeft className="w-4 h-4 text-muted-foreground -mr-1" />
          <ChevronRight className="w-4 h-4 text-muted-foreground -ml-1" />
        </div>
      </div>

      {/* Drag hint overlay (shows briefly on mount) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className={`flex items-center gap-2 px-4 py-2 bg-background/80 backdrop-blur-sm rounded-full text-sm text-muted-foreground transition-opacity duration-500 ${
          isDragging ? 'opacity-0' : 'opacity-0 animate-fade-in-hint'
        }`}>
          <ChevronLeft className="w-4 h-4" />
          <span>Arraste para comparar</span>
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>

      <style>{`
        @keyframes fadeInHint {
          0%, 100% { opacity: 0; }
          20%, 80% { opacity: 1; }
        }
        .animate-fade-in-hint {
          animation: fadeInHint 3s ease-in-out;
        }
      `}</style>
    </div>
  );
};
