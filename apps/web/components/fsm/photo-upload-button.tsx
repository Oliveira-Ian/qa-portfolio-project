'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { ActionResult } from '@/lib/actions';
import { translateApiMessage } from '@/lib/i18n/api-messages';
import { useT } from '@/lib/i18n/provider';
import { shrinkPhoto } from '@/lib/shrink-photo';

interface PhotoUploadButtonProps {
  /** Sends one photo, in the form's `file` field. */
  onUpload: (data: FormData) => Promise<ActionResult>;
  /** Where the photos go, for who cannot see the button's surroundings. */
  place: string;
  disabled?: boolean;
  testId: string;
}

/**
 * Picks photos — on a phone, from the camera or the gallery — shrinks them and
 * sends them one by one, stopping at the first the API refuses.
 */
export function PhotoUploadButton({ onUpload, place, disabled, testId }: PhotoUploadButtonProps) {
  const t = useT();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  async function handleFiles(files: File[]) {
    let added = 0;

    for (const [index, file] of files.entries()) {
      setProgress({ current: index + 1, total: files.length });

      let photo: Blob;

      try {
        photo = await shrinkPhoto(file);
      } catch {
        toast.error(`${t('fsmProof.photos.unreadable')}: ${file.name}`);
        continue;
      }

      const data = new FormData();
      data.set('file', photo, 'photo.jpg');

      const result = await onUpload(data).catch(() => ({
        success: false,
        message: 'Server error',
      }));

      if (!result.success) {
        toast.error(translateApiMessage(result.message ?? '', t));
        break;
      }

      added += 1;
    }

    setProgress(null);

    if (added > 0) {
      toast.success(t('fsmProof.photos.added', { count: added }));
      router.refresh();
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        data-testid={`${testId}-input`}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // So that picking the same file again is a change too.
          event.target.value = '';
          void handleFiles(files);
        }}
      />
      <Button
        type="button"
        variant="create"
        size="sm"
        disabled={disabled || progress !== null}
        aria-label={progress ? undefined : t('fsmProof.photos.addTo', { place })}
        onClick={() => input.current?.click()}
        data-testid={testId}
      >
        {progress ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <Camera aria-hidden="true" />
        )}
        {progress ? t('fsmProof.photos.adding', progress) : t('fsmProof.photos.add')}
      </Button>
    </>
  );
}
