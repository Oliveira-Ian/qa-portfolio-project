'use client';

import { useRef } from 'react';
import { Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils';

/** The drawing's own size; on the screen it is stretched to the box, same proportion. */
const WIDTH = 900;
const HEIGHT = 300;

interface SignaturePadProps {
  /** The drawing as a PNG data URL after each stroke, `''` when cleared. */
  onChange: (image: string) => void;
  labelledBy: string;
  describedBy?: string;
  invalid?: boolean;
}

/** A box to sign in with a finger, a pen or the mouse. */
export function SignaturePad({ onChange, labelledBy, describedBy, invalid }: SignaturePadProps) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  function pointOf(event: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const box = event.currentTarget.getBoundingClientRect();

    return [
      ((event.clientX - box.left) / box.width) * WIDTH,
      ((event.clientY - box.top) / box.height) * HEIGHT,
    ];
  }

  function handleStart(event: React.PointerEvent<HTMLCanvasElement>) {
    const context = event.currentTarget.getContext('2d');

    if (!context || event.button !== 0) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    isDrawing.current = true;
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#12151b';
    context.beginPath();
    context.moveTo(...pointOf(event));
  }

  function handleMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const context = event.currentTarget.getContext('2d');

    if (!isDrawing.current || !context) {
      return;
    }

    context.lineTo(...pointOf(event));
    context.stroke();
  }

  function handleEnd(event: React.PointerEvent<HTMLCanvasElement>) {
    if (isDrawing.current) {
      isDrawing.current = false;
      onChange(event.currentTarget.toDataURL('image/png'));
    }
  }

  function handleClear() {
    canvas.current?.getContext('2d')?.clearRect(0, 0, WIDTH, HEIGHT);
    onChange('');
  }

  return (
    <div className="relative">
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onPointerDown={handleStart}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
        className={cn(
          'block aspect-[3/1] w-full cursor-crosshair touch-none rounded-[10px] border border-dashed border-border-button bg-white',
          invalid && 'border-destructive',
        )}
        data-testid="signature-pad"
      />
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={handleClear}
        className="absolute top-2 right-2"
        data-testid="signature-clear"
      >
        <Eraser aria-hidden="true" />
        {t('fsmProof.signature.clear')}
      </Button>
    </div>
  );
}
