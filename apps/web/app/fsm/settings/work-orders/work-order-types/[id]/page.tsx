import type { Metadata } from 'next';
import { NoPermission } from '@/components/platform/no-permission';
import { can } from '@/lib/permissions';
import { WorkOrderTypeRecord } from '../_components/work-order-type-record';
import { workOrderTypeAccess } from '../_data-access/work-order-type-access';

interface WorkOrderTypePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: WorkOrderTypePageProps): Promise<Metadata> {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return {};
  }

  return { title: (await workOrderTypeAccess.get((await params).id)).name };
}

export default async function WorkOrderTypePage({ params }: WorkOrderTypePageProps) {
  if (!(await can('FSM', 'work-order-type:manage'))) {
    return <NoPermission product="FSM" screen="nav.fsm.workOrderTypes" />;
  }

  const [type, canViewWorkOrders] = await Promise.all([
    workOrderTypeAccess.get((await params).id),
    can('FSM', 'work-order:view'),
  ]);

  return <WorkOrderTypeRecord type={type} canViewWorkOrders={canViewWorkOrders} />;
}
