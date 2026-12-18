import type {
  AddressDto,
  CustomerFormValues,
  Person,
  WorkOrderDto,
  WorkOrderWriteInput,
} from '@oliveira/schemas';
import { emptyCustomerFormValues, emptyWorkOrderFormValues } from '@oliveira/schemas';
import type { WorkOrderCaller } from '../../../apps/api/src/modules/fsm/work-order/work-order.rules.js';

/** The smallest valid work order: everything else is optional. */
export const workOrderInput = (patch: Partial<WorkOrderWriteInput> = {}): WorkOrderWriteInput => ({
  ...emptyWorkOrderFormValues,
  customerId: 'customer-1',
  typeId: 'type-1',
  title: 'Chiller does not start',
  ...patch,
});

export const customerInput = (patch: Partial<CustomerFormValues> = {}): CustomerFormValues => ({
  ...emptyCustomerFormValues,
  name: 'Hospital Santa Clara',
  ...patch,
});

export const manager: WorkOrderCaller = {
  accountId: 1,
  name: 'Marina',
  membershipId: 'manager-1',
  can: { view: true, create: true, edit: true, assign: true, changeStatus: true, execute: false },
};

export const technician = (membershipId: string | null = 'tech-1'): WorkOrderCaller => ({
  accountId: 2,
  name: 'Rafael',
  membershipId,
  can: {
    view: false,
    create: false,
    edit: false,
    assign: false,
    changeStatus: false,
    execute: true,
  },
});

export const address: AddressDto = {
  id: 'address-1',
  type: 'SERVICE',
  label: 'Main site',
  isPrimary: true,
  zipCode: '01310-100',
  street: 'Av. Paulista',
  number: '1000',
  complement: null,
  district: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
  reference: null,
  serviceHours: '08:00–18:00',
};

export const person: Person = {
  id: 'person-1',
  name: 'Hospital Santa Clara Ltda.',
  tradeName: null,
  email: null,
  phone: null,
  mobile: null,
  birthdate: null,
  documentType: 'CNPJ',
  document: '11.222.333/0001-81',
  stateRegistration: null,
  municipalRegistration: null,
  types: [],
  active: true,
  city: 'São Paulo',
  state: 'SP',
  notes: null,
  addresses: [address],
  contacts: [],
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

export const workOrder = (patch: Partial<WorkOrderDto> = {}): WorkOrderDto => ({
  id: 'work-order-1',
  number: 1042,
  title: 'Quarterly maintenance',
  status: 'SCHEDULED',
  priority: 'HIGH',
  customer: { id: 'customer-1', name: 'Hospital Santa Clara' },
  equipment: { id: 'equipment-1', name: 'Chiller', tag: 'CH-01' },
  type: { id: 'type-1', name: 'Preventive maintenance' },
  branch: { id: 'branch-1', code: 'SP', name: 'São Paulo' },
  assignee: { membershipId: 'tech-1', name: 'Rafael' },
  // 01:30 UTC is still the evening before in São Paulo.
  scheduledAt: '2026-03-11T01:30:00.000Z',
  estimatedMinutes: 120,
  startedAt: null,
  dueAt: '2026-03-12T15:00:00.000Z',
  isOverdue: false,
  city: 'São Paulo',
  createdAt: '2026-03-01T12:00:00.000Z',
  completedAt: null,
  description: null,
  externalReference: 'PO-77',
  contact: null,
  serviceInstructions: null,
  customerPhone: null,
  customerDocument: null,
  equipmentDetails: null,
  serviceAddress: address,
  typeRules: {
    requiresEquipment: true,
    countsAsPreventive: true,
    requiresPhoto: false,
    requiresSignature: false,
  },
  checklist: null,
  photos: [],
  signature: null,
  cancelledAt: null,
  holdReason: null,
  cancellationReason: null,
  resolution: null,
  createdBy: 'Marina',
  items: [],
  events: [],
  ...patch,
});

interface ParseResult {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] } | undefined;
}

/** `field: message` of every issue; empty when the value is valid. */
export const issuesOf = (result: ParseResult): string[] =>
  (result.error?.issues ?? []).map((issue) => `${issue.path.join('.')}: ${issue.message}`);
