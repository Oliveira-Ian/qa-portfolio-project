'use client';

import Link from 'next/link';
import { ClipboardList, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n/provider';
import { serializeListQuery, EMPTY_LIST_QUERY } from '@/lib/list-query';
import { ROUTES } from '@/lib/navigation/routes';

/** Edit, on a record's header: amber, like on every list. */
export function EditRecordButton({ href, testId }: { href: string; testId: string }) {
  const t = useT();

  return (
    <Button variant="edit" asChild data-testid={testId}>
      <Link href={href}>
        <Pencil aria-hidden="true" />
        {t('fsmUi.record.edit')}
      </Link>
    </Button>
  );
}

/** The work orders of this record: the list, with its own filter already chosen. */
export function SeeWorkOrdersButton({
  filter,
  value,
  testId,
}: {
  filter: 'type' | 'branch';
  value: string;
  testId: string;
}) {
  const t = useT();
  const query = serializeListQuery({
    ...EMPTY_LIST_QUERY,
    filters: [{ id: filter, value: [value] }],
  });

  return (
    <Button variant="outline" asChild data-testid={testId}>
      <Link href={`${ROUTES.fsm.workOrders.list}?${query}`}>
        <ClipboardList aria-hidden="true" />
        {t('fsmUi.record.seeWorkOrders')}
      </Link>
    </Button>
  );
}
