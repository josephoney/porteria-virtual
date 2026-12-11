import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { RiImageLine, RiUploadCloud2Line } from '@remixicon/react';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { LabelWithHelp } from './help-hint';

const MAX_LOGO_BYTES = 500 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function LogoUpload({
  id,
  label,
  previewUrl,
  hasLogo,
  onSelect,
  disabled = false,
  error,
  hint = 'PNG, JPG o WEBP. Máximo 500 KB.',
}: {
  id: string;
  label: string;
  previewUrl: string | null;
  hasLogo: boolean;
  onSelect: (file: File) => void;
  disabled?: boolean;
  error?: string | null;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function acceptFile(file: File) {
    setValidationError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setFileName(null);
      setValidationError('El logo debe ser PNG, JPG o WEBP.');
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      setFileName(null);
      setValidationError('El logo no puede superar los 500 KB.');
      return;
    }

    setFileName(file.name);
    onSelect(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) acceptFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (disabled) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  }

  const message = validationError ?? error ?? null;

  return (
    <div className="space-y-2">
      <LabelWithHelp htmlFor={id} label={label} help={hint} />
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex items-start gap-4 rounded-xl border border-dashed bg-muted/40 p-3 transition-colors',
          isDragging ? 'border-primary bg-primary/5' : 'border-border',
          disabled && 'opacity-70',
        )}
      >
        <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card">
          {previewUrl ? (
            <img src={previewUrl} alt={label} className="size-full object-contain" />
          ) : (
            <RiImageLine aria-hidden className="text-muted-foreground/70" size={28} />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2 pt-1">
          <div>
            <p className="text-sm font-medium">{hasLogo ? 'Logo cargado' : 'Sin logo'}</p>
            <p className="text-xs text-muted-foreground">Arrastra una imagen o elige un archivo.</p>
          </div>

          <input
            ref={inputRef}
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleChange}
            disabled={disabled}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              <RiUploadCloud2Line aria-hidden size={16} />
              {disabled ? 'Subiendo…' : hasLogo ? 'Cambiar logo' : 'Elegir logo'}
            </Button>
            {fileName && <span className="truncate text-xs text-muted-foreground">{fileName}</span>}
          </div>

          {message && <p className="text-xs text-destructive">{message}</p>}
        </div>
      </div>
    </div>
  );
}
