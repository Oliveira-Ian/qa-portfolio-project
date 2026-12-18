'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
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
import type { ActionResult } from '@/lib/actions';
import { translateApiMessage } from '@/lib/i18n/api-messages';
import { useT } from '@/lib/i18n/provider';

type SaveResult = ActionResult & { id?: string };

interface PendingOffer<TValues> {
  values: TValues;
  message: string;
}

/**
 * The company has one registry and each product its own view of it
 * (docs/adr/0013), so a document can be taken by someone this product doesn't
 * list. When a create is refused for that reason, this offers the existing
 * record instead: `link` brings it in as it is, and the edit page opens for
 * whatever is left to add. Wrap the form's create action with `offering` and
 * render `dialog`.
 */
export function useExistingRecordOffer<TValues>(
  link: (values: TValues) => Promise<SaveResult>,
  editHref: (id: string) => string,
) {
  const t = useT();
  const router = useRouter();
  const [offer, setOffer] = useState<PendingOffer<TValues> | null>(null);
  const [isLinking, startLinking] = useTransition();

  function offering(create: (values: TValues) => Promise<SaveResult>) {
    return async (values: TValues): Promise<SaveResult> => {
      const result = await create(values);

      if (result.isRegisteredElsewhere) {
        setOffer({ values, message: result.message ?? '' });
      }

      return result;
    };
  }

  function handleUseExisting() {
    if (!offer) {
      return;
    }

    startLinking(async () => {
      const result = await link(offer.values);
      setOffer(null);

      if (!result.success || !result.id) {
        toast.error(translateApiMessage(result.message ?? '', t));
        return;
      }

      toast.success(t('common.existingRecord.done'));
      router.push(editHref(result.id));
      router.refresh();
    });
  }

  const dialog = (
    <AlertDialog open={offer !== null} onOpenChange={(open) => !open && setOffer(null)}>
      <AlertDialogContent data-testid="existing-record-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('common.existingRecord.title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {translateApiMessage(offer?.message ?? '', t)}. {t('common.existingRecord.body')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="ghost" data-testid="existing-record-cancel">
            {t('common.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isLinking}
            onClick={handleUseExisting}
            data-testid="existing-record-confirm"
          >
            {t('common.existingRecord.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { offering, dialog };
}
