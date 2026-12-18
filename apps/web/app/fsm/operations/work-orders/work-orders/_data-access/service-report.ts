import 'server-only';

import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import type { WorkOrderDto } from '@oliveira/schemas';
import { apiFile, unwrap } from '@/lib/api/client';
import { requestCompanyProfile } from '@/lib/api/company';
import { workOrderPath, workOrderPhotoPath } from '@/lib/api/fsm';
import { getLocale, getTranslator } from '@/lib/i18n/server';
import { requireSession } from '@/lib/session';
import { ServiceReport, type ReportImage } from '../_components/service-report';

async function readImage(path: string, token: string): Promise<ReportImage | null> {
  const file = await apiFile(path, token);

  return (
    file && {
      data: Buffer.from(await file.arrayBuffer()),
      format: file.headers.get('content-type') === 'image/png' ? 'png' : 'jpg',
    }
  );
}

/** The service report of a work order as a PDF, in the reader's language. */
export async function renderServiceReport(workOrder: WorkOrderDto): Promise<Buffer> {
  const { token } = await requireSession();
  const [company, locale, t, signature, photos] = await Promise.all([
    requestCompanyProfile(token).then(unwrap),
    getLocale(),
    getTranslator(),
    workOrder.signature && !workOrder.signature.missingReason
      ? readImage(`${workOrderPath(workOrder.id)}/signature/content`, token)
      : null,
    Promise.all(
      workOrder.photos.map(async (photo) => ({
        photo,
        image: await readImage(`${workOrderPhotoPath(workOrder.id, photo.id)}/content`, token),
      })),
    ),
  ]);

  return renderToBuffer(
    // `ServiceReport` renders a <Document>, which is what renderToBuffer takes.
    createElement(ServiceReport, {
      workOrder,
      company,
      signature,
      photos: photos.flatMap(({ photo, image }) => (image ? [{ photo, image }] : [])),
      generatedAt: new Date().toISOString(),
      t,
      locale,
    }) as unknown as Parameters<typeof renderToBuffer>[0],
  );
}
