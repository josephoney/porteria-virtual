import { useEffect, useState } from 'react';
import { get, scanPhotoObjectUrl } from '../../lib/apiClient';
import { Dialog, DialogContent } from '../ui/dialog';

interface ScanPhotoRow {
  id: string;
  kind: 'person' | 'vehicle';
}

interface LoadedPhoto extends ScanPhotoRow {
  url: string;
}

const KIND_LABEL: Record<ScanPhotoRow['kind'], string> = {
  person: 'Persona',
  vehicle: 'Vehículo',
};

/**
 * Evidencia fotográfica del detalle de la bitácora. Las imágenes se piden con
 * el token de la sesión y se muestran desde un object URL: no hay URL pública.
 */
export function ScanEvidence({
  scanId,
  showTitle = true,
}: {
  scanId: string | null;
  /** La pestaña de evidencia ya rotula la sección. */
  showTitle?: boolean;
}) {
  const [photos, setPhotos] = useState<LoadedPhoto[]>([]);
  const [open, setOpen] = useState<LoadedPhoto | null>(null);

  useEffect(() => {
    if (!scanId) {
      setPhotos([]);
      return;
    }

    let active = true;
    const urls: string[] = [];

    void (async () => {
      try {
        const payload = await get<{ items: ScanPhotoRow[] }>(
          `/api/access/scans/${scanId}/photos`,
        );
        if (!active) return;

        const loaded: LoadedPhoto[] = [];
        for (const photo of payload.data.items) {
          const url = await scanPhotoObjectUrl(photo.id);
          if (!url) continue;
          urls.push(url);
          loaded.push({ ...photo, url });
        }
        if (active) setPhotos(loaded);
      } catch {
        if (active) setPhotos([]);
      }
    })();

    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [scanId]);

  if (!scanId || photos.length === 0) return null;

  return (
    <section className="space-y-2">
      {showTitle ? (
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Evidencia
        </h3>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setOpen(photo)}
            className="overflow-hidden rounded-2xl border border-border text-left transition hover:border-foreground/40"
          >
            <img
              src={photo.url}
              alt={KIND_LABEL[photo.kind]}
              className="h-24 w-32 object-cover"
            />
            <span className="block px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {KIND_LABEL[photo.kind]}
            </span>
          </button>
        ))}
      </div>

      <Dialog open={Boolean(open)} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="sm:max-w-3xl">
          {open ? (
            <img
              src={open.url}
              alt={KIND_LABEL[open.kind]}
              className="max-h-[70vh] w-full object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
