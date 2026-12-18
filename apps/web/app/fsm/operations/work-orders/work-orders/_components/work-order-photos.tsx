'use client';

import { PHOTO_STAGES, type PhotoDto, type PhotoStage, type WorkOrderDto } from '@oliveira/schemas';
import { PhotoGrid } from '@/components/fsm/photo-grid';
import { PhotoUploadButton } from '@/components/fsm/photo-upload-button';
import { FsmCard } from '@/components/fsm/record-layout';
import type { ActionResult } from '@/lib/actions';
import { useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';

interface WorkOrderPhotosProps {
  workOrder: WorkOrderDto;
  canRecord: boolean;
  isPending: boolean;
  onAdd: (stage: PhotoStage, data: FormData) => Promise<ActionResult>;
  onCaption: (photo: PhotoDto, caption: string) => void;
  onRemove: (photo: PhotoDto) => void;
}

/** The Photos tab: before, during and after — the checklist's photos among them. */
export function WorkOrderPhotos({
  workOrder,
  canRecord,
  isPending,
  onAdd,
  onCaption,
  onRemove,
}: WorkOrderPhotosProps) {
  const t = useT();
  const isWaiting = workOrder.status === 'OPEN' || workOrder.status === 'SCHEDULED';

  return (
    <div className="flex min-w-0 flex-col gap-5" data-testid="work-order-photos">
      {PHOTO_STAGES.map((stage) => {
        const photos = workOrder.photos.filter((photo) => photo.stage === stage);
        const title = t(`fsmProof.photos.stage.${stage}`);

        return (
          <FsmCard
            key={stage}
            title={title}
            description={t('fsmProof.photos.body', { count: photos.length })}
            action={
              canRecord ? (
                <PhotoUploadButton
                  place={title}
                  onUpload={(data) => onAdd(stage, data)}
                  testId={`photos-add-${stage.toLowerCase()}`}
                />
              ) : undefined
            }
            testId={`photos-${stage.toLowerCase()}`}
          >
            {photos.length > 0 ? (
              <PhotoGrid
                photos={photos}
                srcOf={(photo) => ROUTES.fsm.files.workOrderPhoto(workOrder.id, photo.id)}
                disabled={isPending}
                {...(canRecord ? { onCaption, onRemove } : {})}
              />
            ) : (
              <p className="m-0 rounded-[10px] border border-dashed border-border-button px-4 py-4 text-center text-[13.5px] text-text-3">
                {t(isWaiting ? 'fsmProof.photos.notStarted' : 'fsmProof.photos.emptyStage')}
              </p>
            )}
          </FsmCard>
        );
      })}
    </div>
  );
}
