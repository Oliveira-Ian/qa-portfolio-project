'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { MAX_EQUIPMENT_PHOTOS, type PhotoDto } from '@oliveira/schemas';
import { PhotoGrid } from '@/components/fsm/photo-grid';
import { PhotoUploadButton } from '@/components/fsm/photo-upload-button';
import { FsmCard } from '@/components/fsm/record-layout';
import type { ActionResult } from '@/lib/actions';
import { translateApiMessage } from '@/lib/i18n/api-messages';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';
import {
  addEquipmentPhotoAction,
  captionEquipmentPhotoAction,
  removeEquipmentPhotoAction,
} from '../_actions/equipment-actions';

interface EquipmentPhotosProps {
  equipmentId: string;
  photos: PhotoDto[];
  canEdit: boolean;
}

/** What the next technician should recognise: the nameplate, where it stands, how it looked. */
export function EquipmentPhotos({ equipmentId, photos, canEdit }: EquipmentPhotosProps) {
  const t = useT();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function run(work: () => Promise<ActionResult>, success: string) {
    startTransition(async () => {
      const result = await work();

      if (result.success) {
        toast.success(success);
        router.refresh();
      } else {
        toast.error(translateApiMessage(result.message ?? '', t));
      }
    });
  }

  return (
    <FsmCard
      title={t('fsmProof.photos.title')}
      description={t('fsmProof.photos.equipmentBody')}
      action={
        canEdit && photos.length < MAX_EQUIPMENT_PHOTOS ? (
          <PhotoUploadButton
            place={t('fsmProof.report.equipment')}
            onUpload={(data) => addEquipmentPhotoAction(equipmentId, data)}
            testId="equipment-photos-add"
          />
        ) : undefined
      }
      testId="equipment-photos"
    >
      {photos.length > 0 ? (
        <PhotoGrid
          photos={photos}
          srcOf={(photo) => ROUTES.fsm.files.equipmentPhoto(equipmentId, photo.id)}
          disabled={isPending}
          {...(canEdit
            ? {
                onCaption: (photo: PhotoDto, caption: string) =>
                  run(
                    () => captionEquipmentPhotoAction(equipmentId, photo.id, caption),
                    t('fsmProof.photos.captionSaved'),
                  ),
                onRemove: (photo: PhotoDto) =>
                  run(
                    () => removeEquipmentPhotoAction(equipmentId, photo.id),
                    t('fsmProof.photos.removed'),
                  ),
              }
            : {})}
        />
      ) : (
        <p className="m-0 text-[13.5px] text-text-3">{t('fsmProof.photos.equipmentEmpty')}</p>
      )}
    </FsmCard>
  );
}
