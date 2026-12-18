'use client';

import type { ColumnDef } from '@tanstack/react-table';
import type { ChecklistTemplateDto, GridColumnPreferenceDto } from '@oliveira/schemas';
import {
  ActiveBadge,
  DateCell,
  NameCell,
  columnHeader,
  customizableColumns,
} from '@/components/data-table/column-kit';
import { filterableColumn } from '@/components/data-table/column-helpers';
import { EntityList } from '@/components/data-table/entity-list';
import type { ExportColumn } from '@/components/data-table/export-modal';
import { formatDateMedium } from '@/lib/format';
import { ROUTES } from '@/lib/navigation/routes';
import { deleteChecklistsAction, saveChecklistGridAction } from '../_actions/checklist-actions';
import { CHECKLIST_FILTERABLE_COLUMNS, CHECKLIST_FILTER_FIELDS } from './checklist-filters';

const PREFIX = 'checklist-list';
const header = (key: Parameters<typeof columnHeader>[0]) =>
  columnHeader<ChecklistTemplateDto>(key, PREFIX);
const typeNames = (row: ChecklistTemplateDto) => row.types.map((type) => type.name).join(', ');

const columns: ColumnDef<ChecklistTemplateDto>[] = [
  {
    accessorKey: 'name',
    header: header('fsm.columns.name'),
    cell: ({ getValue }) => <NameCell value={getValue<string>()} />,
    ...filterableColumn<ChecklistTemplateDto>('text', undefined, 'fsm.columns.name'),
  },
  {
    accessorKey: 'itemCount',
    header: header('fsmProof.checklists.columns.items'),
    cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()}</span>,
    enableSorting: false,
    enableColumnFilter: false,
  },
  {
    id: 'types',
    accessorFn: typeNames,
    header: header('fsmProof.checklists.columns.types'),
    cell: ({ getValue }) => (
      <span className="block max-w-[28rem] truncate text-text-2">{getValue<string>() || '—'}</span>
    ),
    enableSorting: false,
    enableColumnFilter: false,
  },
  {
    accessorKey: 'active',
    header: header('fsm.columns.status'),
    cell: ({ getValue }) => <ActiveBadge active={getValue<boolean>()} />,
    ...filterableColumn<ChecklistTemplateDto>('boolean', undefined, 'fsm.columns.status'),
  },
  {
    accessorKey: 'createdAt',
    header: header('fsm.columns.created'),
    cell: ({ getValue }) => <DateCell value={getValue<string>()} />,
    enableColumnFilter: false,
  },
];

const exportColumns: ExportColumn<ChecklistTemplateDto>[] = [
  { key: 'name', labelKey: 'fsm.columns.name', getValue: (row) => row.name },
  {
    key: 'itemCount',
    labelKey: 'fsmProof.checklists.columns.items',
    getValue: (row) => String(row.itemCount),
  },
  { key: 'types', labelKey: 'fsmProof.checklists.columns.types', getValue: typeNames },
  {
    key: 'active',
    labelKey: 'fsm.columns.status',
    getValue: (row, { t }) => t(row.active ? 'common.active' : 'common.inactive'),
  },
  {
    key: 'createdAt',
    labelKey: 'fsm.columns.created',
    getValue: (row, { locale }) => formatDateMedium(row.createdAt, locale),
  },
];

const CUSTOMIZABLE = customizableColumns(exportColumns, ['name', 'itemCount', 'types', 'active']);

interface ChecklistListProps {
  rows: ChecklistTemplateDto[];
  total: number;
  gridPreference: GridColumnPreferenceDto | null;
}

/** The company's checklists — one permission, `work-order-type:manage`, covers every action. */
export function ChecklistList({ rows, total, gridPreference }: ChecklistListProps) {
  return (
    <EntityList
      rows={rows}
      total={total}
      columns={columns}
      filterableColumns={CHECKLIST_FILTERABLE_COLUMNS}
      filterFields={CHECKLIST_FILTER_FIELDS}
      customizableColumns={CUSTOMIZABLE}
      exportColumns={exportColumns}
      gridPreference={gridPreference}
      saveGridPreferenceAction={saveChecklistGridAction}
      deleteAction={deleteChecklistsAction}
      messages="fsmProof.checklists.list"
      testIdPrefix={PREFIX}
      exportFileName="checklists"
      routes={ROUTES.fsm.checklists}
      can={{ create: true, edit: true, delete: true }}
      getRowLabel={(row) => row.name}
    />
  );
}
