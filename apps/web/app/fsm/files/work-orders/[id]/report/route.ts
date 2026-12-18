import { formatWorkOrderNumber } from '@oliveira/schemas';
import { getTranslator } from '@/lib/i18n/server';
import { getWorkOrder } from '../../../../operations/work-orders/work-orders/_data-access/work-order-access';
import { renderServiceReport } from '../../../../operations/work-orders/work-orders/_data-access/service-report';

interface ReportContext {
  params: Promise<{ id: string }>;
}

/** The service report as a PDF, once the work has started — for whoever may see the work order. */
export async function GET(_request: Request, { params }: ReportContext) {
  const workOrder = await getWorkOrder((await params).id);

  if (!workOrder.startedAt) {
    return new Response(null, { status: 404 });
  }

  const t = await getTranslator();
  const number = formatWorkOrderNumber(workOrder.number).replace(/\W+/g, '');

  return new Response(new Uint8Array(await renderServiceReport(workOrder)), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${t('fsmProof.report.fileName')}-${number}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
