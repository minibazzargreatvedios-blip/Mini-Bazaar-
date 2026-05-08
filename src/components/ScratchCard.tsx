import React, { useRef, useEffect, useState } from 'react';

interface ScratchCardProps {
  width: number;
  height: number;
  finishPercent?: number;
  onComplete?: () => void;
  children: React.ReactNode;
}

export const ScratchCard: React.FC<ScratchCardProps> = ({
  width,
  height,
  finishPercent = 50,
  onComplete,
  children,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDone, setIsDone] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isDone) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Clear and draw silver layer
    ctx.globalCompositeOperation = 'source-over';
    
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#C0C0C0');
    gradient.addColorStop(0.5, '#E0E0E0');
    gradient.addColorStop(1, '#A0A0A0');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Add texture
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < height; i += 3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i + (Math.random() * 6 - 3));
      ctx.stroke();
    }

    // Add prompt text
    ctx.fillStyle = '#555';
    ctx.font = 'bold 20px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH TO REVEAL', width / 2, height / 2);

    ctx.globalCompositeOperation = 'destination-out';
  }, [width, height, isDone]);

  const scratch = (x: number, y: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx || isDone) return;

    if (!isStarted) setIsStarted(true);

    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    checkProgress();
  };

  const checkProgress = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!ctx || isDone || !isStarted) return;

    const imageData = ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    let transparentPixels = 0;

    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 0) {
        transparentPixels++;
      }
    }

    const percent = (transparentPixels / (width * height)) * 100;
    if (percent >= finishPercent) {
      setIsDone(true);
      if (onComplete) onComplete();
    }
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    // Initial scratch on click/touch
    handleMove(e);
  };

  const handleMouseUp = () => setIsDrawing(false);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || isDone) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ('touches' in e) {
      if (e.touches.length === 0) return;
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    scratch(x, y);
  };

  return (
    <div className="relative select-none overflow-hidden rounded-xl bg-stone-200" style={{ width, height }}>
      <div 
        className={`absolute inset-0 flex items-center justify-center bg-white shadow-inner transition-opacity duration-300 ${isStarted ? 'opacity-100' : 'opacity-0'}`}
      >
        {children}
      </div>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className={`absolute inset-0 cursor-crosshair transition-opacity duration-700 ${isDone ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMove}
        onTouchStart={handleMouseDown}
        onTouchEnd={handleMouseUp}
        onTouchMove={handleMove}
        style={{ touchAction: 'none' }}
      />
    </div>
  );
};
