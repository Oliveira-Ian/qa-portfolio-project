'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  signatureWriteSchema,
  type SignatureWriteInput,
  type WorkOrderDto,
} from '@oliveira/schemas';
import { reportInvalidFields } from '@/components/forms/report-invalid-fields';
import { FsmCard } from '@/components/fsm/record-layout';
import { SignaturePad } from '@/components/fsm/signature-pad';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatShortDateTime } from '@/lib/fsm-format';
import { useLocale, useT } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/navigation/routes';

interface WorkOrderSignatureProps {
  workOrder: WorkOrderDto;
  canRecord: boolean;
  isPending: boolean;
  /** Resolves to whether it was kept. */
  onSign: (signature: SignatureWriteInput) => Promise<boolean>;
}

/** The customer's acceptance, in the Execution tab: the signature, or why there is none. */
export function WorkOrderSignature({
  workOrder,
  canRecord,
  isPending,
  onSign,
}: WorkOrderSignatureProps) {
  const t = useT();
  const locale = useLocale();
  const { signature } = workOrder;
  const [isReplacing, setIsReplacing] = useState(false);
  const isCollecting = canRecord && (!signature || isReplacing);
  const isWaiting = workOrder.status === 'OPEN' || workOrder.status === 'SCHEDULED';

  return (
    <FsmCard
      title={t('fsmProof.signature.title')}
      description={t('fsmProof.signature.body')}
      action={
        signature && canRecord && !isReplacing ? (
          <Button
            type="button"
            variant="edit"
            size="sm"
            onClick={() => setIsReplacing(true)}
            data-testid="signature-replace"
          >
            {t('fsmProof.signature.redo')}
          </Button>
        ) : undefined
      }
      testId="work-order-signature"
    >
      {isCollecting ? (
        <SignatureForm
          signerName={workOrder.contact?.name ?? ''}
          isPending={isPending}
          onSign={async (values) => {
            if (await onSign(values)) {
              setIsReplacing(false);
            }
          }}
          {...(signature ? { onCancel: () => setIsReplacing(false) } : {})}
        />
      ) : signature?.missingReason ? (
        <div data-testid="signature-missing">
          <p className="m-0 text-sm">
            <b className="font-semibold">{t('fsmProof.signature.missing')}:</b>{' '}
            {signature.missingReason}
          </p>
          <p className="m-0 text-[12.5px] text-text-3">
            {t('fsmProof.signature.recordedAt', {
              date: formatShortDateTime(signature.signedAt, locale),
              name: signature.collectedBy,
            })}
          </p>
        </div>
      ) : signature ? (
        <div className="flex flex-wrap items-center gap-5" data-testid="signature-signed">
          <div className="relative aspect-[3/1] w-72 rounded-[10px] border border-border bg-white">
            <Image
              src={ROUTES.fsm.files.signature(workOrder.id, signature.signedAt)}
              alt={t('fsmProof.signature.image', { name: signature.signerName ?? '' })}
              fill
              unoptimized
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold">{signature.signerName}</p>
            {signature.signerDocument ? (
              <p className="m-0 text-[13px] text-text-2">{signature.signerDocument}</p>
            ) : null}
            <p className="m-0 text-[12.5px] text-text-3">
              {t('fsmProof.signature.signedAt', {
                date: formatShortDateTime(signature.signedAt, locale),
                name: signature.collectedBy,
              })}
            </p>
          </div>
        </div>
      ) : (
        <p className="m-0 rounded-[10px] border border-dashed border-border-button px-4 py-4 text-center text-[13.5px] text-text-3">
          {t(isWaiting ? 'fsmProof.signature.notStarted' : 'fsmProof.signature.none')}
        </p>
      )}
    </FsmCard>
  );
}

function SignatureForm({
  signerName,
  isPending,
  onSign,
  onCancel,
}: {
  /** Suggested: the contact on site. */
  signerName: string;
  isPending: boolean;
  onSign: (values: SignatureWriteInput) => Promise<void>;
  onCancel?: () => void;
}) {
  const t = useT();
  const [isMissing, setIsMissing] = useState(false);
  const form = useForm<SignatureWriteInput>({
    resolver: zodResolver(signatureWriteSchema),
    defaultValues: { signerName, signerDocument: '', image: '', missingReason: '' },
  });

  function handleMode(missing: boolean) {
    setIsMissing(missing);
    form.reset({ signerName, signerDocument: '', image: '', missingReason: '' });
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSign, (errors) => {
          if (isMissing) {
            // Without a reason the schema asks for the signature, which this mode does not show.
            form.clearErrors();
            form.setError(
              'missingReason',
              { type: 'required', message: 'A reason is required' },
              { shouldFocus: true },
            );
          }
          reportInvalidFields(isMissing ? 1 : Object.keys(errors).length, t);
        })}
        className="flex flex-col gap-4"
        data-testid="signature-form"
      >
        {isMissing ? (
          <FormField
            control={form.control}
            name="missingReason"
            render={({ field }) => (
              <FormItem required>
                <FormLabel>{t('fsmProof.signature.reason')}</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={2} data-testid="signature-reason" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
              <FormField
                control={form.control}
                name="signerName"
                render={({ field }) => (
                  <FormItem required>
                    <FormLabel>{t('fsmProof.signature.signer')}</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="off" data-testid="signature-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="signerDocument"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fsmProof.signature.document')}</FormLabel>
                    <FormControl>
                      <Input {...field} autoComplete="off" data-testid="signature-document" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="image"
              render={({ field, fieldState }) => (
                <FormItem required>
                  <FormLabel id="signature-pad-label">{t('fsmProof.signature.pad')}</FormLabel>
                  <SignaturePad
                    labelledBy="signature-pad-label"
                    describedBy="signature-pad-hint"
                    invalid={fieldState.invalid}
                    onChange={(image) => {
                      field.onChange(image);
                      if (image) {
                        form.clearErrors('image');
                      }
                    }}
                  />
                  <p id="signature-pad-hint" className="m-0 text-[12.5px] text-text-3">
                    {t('fsmProof.signature.padHint')}
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleMode(!isMissing)}
            data-testid="signature-mode"
          >
            {t(isMissing ? 'fsmProof.signature.back' : 'fsmProof.signature.nobody')}
          </Button>
          <div className="flex gap-2">
            {onCancel ? (
              <Button type="button" variant="ghost" onClick={onCancel}>
                {t('common.cancel')}
              </Button>
            ) : null}
            <Button
              type="submit"
              variant="confirm"
              disabled={isPending}
              data-testid="signature-save"
            >
              {t(isMissing ? 'fsmProof.signature.saveReason' : 'fsmProof.signature.save')}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
