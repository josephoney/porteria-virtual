import { useEffect, useState, type ReactNode } from 'react';
import { RiQuestionLine } from '@remixicon/react';
import { cn } from '@/lib/utils';
import { Label } from './label';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

export type HelpHintMode = 'tooltip' | 'popover';
export type HelpHintSide = 'top' | 'right' | 'bottom' | 'left';

interface HelpHintProps {
  /** Texto que identifica el tema para lectores de pantalla. */
  label: string;
  children: ReactNode;
  mode?: HelpHintMode;
  side?: HelpHintSide;
  className?: string;
}

function useTouchDevice(): boolean {
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(hover: none)');
    const update = () => setTouch(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return touch;
}

/**
 * Ayuda contextual detrás de un interrogante.
 *
 * En escritorio usa tooltip con 500 ms de retardo; el foco de teclado abre de
 * inmediato. En táctil, o cuando la ayuda es larga, usa popover.
 */
export function HelpHint({
  label,
  children,
  mode = 'tooltip',
  side = 'top',
  className,
}: HelpHintProps) {
  const touch = useTouchDevice();
  const usePopover = mode === 'popover' || touch;

  const trigger = (
    <button
      type="button"
      aria-label={`Ayuda: ${label}`}
      className={cn(
        // Fondo y borde siempre visibles: sin ellos el interrogante no insinúa
        // que es interactivo hasta que el usuario pasa el cursor por encima.
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted/60 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
    >
      <RiQuestionLine className="size-3.5" />
    </button>
  );

  if (usePopover) {
    return (
      <Popover>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent side={side} aria-label={`Ayuda: ${label}`}>
          {children}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <TooltipProvider delayDuration={500}>
      <Tooltip>
        <TooltipTrigger asChild>{trigger}</TooltipTrigger>
        <TooltipContent
          side={side}
          className="max-w-xs text-xs leading-relaxed motion-reduce:animate-none"
        >
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Etiqueta de formulario con su ayuda contextual. */
export function LabelWithHelp({
  htmlFor,
  label,
  help,
  mode,
  side,
  className,
}: {
  htmlFor?: string;
  label: string;
  help: ReactNode;
  mode?: HelpHintMode;
  side?: HelpHintSide;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      <HelpHint label={label} mode={mode} side={side}>
        {help}
      </HelpHint>
    </div>
  );
}
