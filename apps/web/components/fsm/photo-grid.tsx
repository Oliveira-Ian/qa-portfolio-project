'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Trash2 } from 'lucide-react';
import type { PhotoDto } from '@oliveira/schemas';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { formatShortDateTime } from '@/lib/fsm-format';
import { useLocale, useT } from '@/lib/i18n/provider';

interface PhotoGridProps {
  photos: PhotoDto[];
  srcOf: (photo: PhotoDto) => string;
  /** Without them, the photos are read-only. */
  onCaption?: (photo: PhotoDto, caption: string) => void;
  onRemove?: (photo: PhotoDto) => void;
  disabled?: boolean;
}

/** Photos as thumbnails with their caption; one opens large, with who took it and when. */
export function PhotoGrid({ photos, srcOf, onCaption, onRemove, disabled }: PhotoGridProps) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState<PhotoDto | null>(null);
  const [removing, setRemoving] = useState<PhotoDto | null>(null);
  const nameOf = (photo: PhotoDto) => photo.caption ?? t('fsmProof.photos.untitled');

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 2xl:grid-cols-4">
        {photos.map((photo) => (
          <li
            key={photo.id}
            className="flex min-w-0 flex-col overflow-hidden rounded-[10px] border border-border bg-surface"
            data-testid="photo"
          >
            <button
              type="button"
              onClick={() => setOpen(photo)}
              aria-label={t('fsmProof.photos.open', { caption: nameOf(photo) })}
              className="relative aspect-[4/3] w-full bg-surface-2 outline-none focus-visible:ring-focus"
            >
              {/* Already small, and behind the session: nothing for the optimizer to do. */}
              <Image src={srcOf(photo)} alt="" fill unoptimized className="object-cover" />
            </button>
            <div className="flex items-center gap-1 p-1.5">
              {onCaption ? (
                <Input
                  defaultValue={photo.caption ?? ''}
                  maxLength={200}
                  disabled={disabled}
                  aria-label={t('fsmProof.photos.caption')}
                  placeholder={t('fsmProof.photos.captionPlaceholder')}
                  className="h-8 min-w-0 border-transparent bg-transparent px-2 text-[13px] shadow-none"
                  onBlur={(event) => {
                    const caption = event.target.value.trim();
                    if (caption !== (photo.caption ?? '')) {
                      onCaption(photo, caption);
                    }
                  }}
                  data-testid="photo-caption"
                />
              ) : (
                <span className="min-w-0 flex-1 truncate px-2 py-1 text-[13px] text-text-2">
                  {photo.caption ?? '—'}
                </span>
              )}
              {onRemove ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled}
                  aria-label={`${t('fsmProof.photos.remove')}: ${nameOf(photo)}`}
                  onClick={() => setRemoving(photo)}
                  data-testid="photo-remove"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(isOpen) => (isOpen ? null : setOpen(null))}>
        {open ? (
          <DialogContent className="sm:max-w-[min(1100px,calc(100%-4rem))]">
            <DialogHeader>
              <DialogTitle>{open.caption ?? t('fsmProof.photos.title')}</DialogTitle>
              <DialogDescription>
                {open.createdBy} · {formatShortDateTime(open.createdAt, locale)}
              </DialogDescription>
            </DialogHeader>
            <div className="relative h-[70vh] w-full">
              <Image
                src={srcOf(open)}
                alt={nameOf(open)}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          </DialogContent>
        ) : null}
      </Dialog>

      <AlertDialog
        open={removing !== null}
        onOpenChange={(isOpen) => (isOpen ? null : setRemoving(null))}
      >
        <AlertDialogContent data-testid="photo-remove-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('fsmProof.photos.removeTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('fsmProof.photos.removeBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="ghost">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (removing) {
                  onRemove?.(removing);
                }
                setRemoving(null);
              }}
              data-testid="photo-remove-confirm"
            >
              {t('fsmProof.photos.remove')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
