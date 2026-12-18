import { describe, expect, it } from 'vitest';
import {
  REFERENCE_WORK_ORDER_TYPES,
  catalogItemWriteSchema,
  customerFormSchema,
  customerLinkSchema,
  customerPersonWriteSchema,
  emptyCatalogItemFormValues,
  emptyEquipmentFormValues,
  emptyWorkOrderTypeFormValues,
  equipmentWriteSchema,
  fsmDeleteManySchema,
  workOrderTypeWriteSchema,
} from '@oliveira/schemas';
import { customerInput, issuesOf } from './fixtures.js';

describe('customer', () => {
  const check = (patch: Parameters<typeof customerInput>[0]) =>
    issuesOf(customerFormSchema.safeParse(customerInput(patch)));

  it('needs only a name: the document is optional in the FSM', () => {
    expect(check({})).toEqual([]);
    expect(check({ name: ' ' })).toEqual(['name: Name is required']);
  });

  it.each([
    ['CPF', '123.456.789-09'],
    ['CNPJ', '11.222.333/0001-81'],
  ] as const)('accepts a complete %s', (documentType, document) => {
    expect(check({ documentType, document })).toEqual([]);
  });

  it('refuses a document of the wrong size, or without its type', () => {
    expect(check({ documentType: 'CNPJ', document: '123.456.789-09' })).toEqual([
      'document: Invalid document format',
    ]);
    expect(check({ document: '123.456.789-09' })).toEqual([
      'documentType: Document type is required',
    ]);
  });

  it('refuses an invalid e-mail', () => {
    expect(check({ email: 'contact@' })).toHaveLength(1);
  });

  it('limits the service instructions to 1000 characters', () => {
    expect(check({ serviceInstructions: 'a'.repeat(1000) })).toEqual([]);
    expect(check({ serviceInstructions: 'a'.repeat(1001) })).toHaveLength(1);
  });

  it('has its document checked by the API too, not only by the form', () => {
    expect(
      issuesOf(
        customerPersonWriteSchema.safeParse({ name: 'X', documentType: 'CPF', document: '123' }),
      ),
    ).toEqual(['document: Invalid document format']);
  });

  it('is linked from the ERP only by a document and its type', () => {
    const isValid = (documentType: string | null, document: string) =>
      customerLinkSchema.safeParse({ documentType, document }).success;

    expect(isValid('CPF', '123.456.789-09')).toBe(true);
    expect(isValid(null, '123.456.789-09')).toBe(false);
    expect(isValid('CPF', ' ')).toBe(false);
  });
});

describe('equipment', () => {
  const check = (patch: Partial<typeof emptyEquipmentFormValues>) =>
    issuesOf(
      equipmentWriteSchema.safeParse({
        ...emptyEquipmentFormValues,
        customerId: 'customer-1',
        name: 'Chiller',
        ...patch,
      }),
    );

  it('needs a customer and a name', () => {
    expect(check({})).toEqual([]);
    expect(check({ customerId: '', name: '' })).toEqual([
      'customerId: Customer is required',
      'name: Name is required',
    ]);
  });

  it('refuses a warranty that ends before the installation', () => {
    expect(check({ installedAt: '2026-02-01', warrantyUntil: '2026-01-31' })).toEqual([
      'warrantyUntil: The warranty cannot end before the installation',
    ]);
    expect(check({ installedAt: '2026-02-01', warrantyUntil: '2026-02-01' })).toEqual([]);
  });

  it.each([
    ['', true],
    ['1', true],
    ['3650', true],
    ['0', false],
    ['3651', false],
    ['30.5', false],
  ])('a preventive interval of "%s" days: valid is %s', (maintenanceIntervalDays, isValid) => {
    expect(check({ maintenanceIntervalDays })).toEqual(
      isValid ? [] : ['maintenanceIntervalDays: Invalid interval'],
    );
  });

  it('refuses an unknown status or criticality', () => {
    expect(check({ status: 'BROKEN' as never })).toHaveLength(1);
    expect(check({ criticality: 'EXTREME' as never })).toHaveLength(1);
  });
});

describe('products and services', () => {
  const check = (patch: Partial<typeof emptyCatalogItemFormValues>) =>
    issuesOf(
      catalogItemWriteSchema.safeParse({ ...emptyCatalogItemFormValues, name: 'Filter', ...patch }),
    );

  it('needs a name and a unit', () => {
    expect(check({})).toEqual([]);
    expect(check({ name: '', unit: '' })).toEqual([
      'name: Name is required',
      'unit: Unit is required',
    ]);
  });

  it.each(['', '0', '10', '1234.5', '1234.56'])('accepts a price of "%s"', (price) => {
    expect(check({ price })).toEqual([]);
  });

  it.each(['-1', '1,50', '1.234', '12345678901'])('refuses a price of "%s"', (price) => {
    expect(check({ price })).toEqual(['price: Invalid price']);
  });
});

describe('work order types', () => {
  const check = (patch: Partial<typeof emptyWorkOrderTypeFormValues>) =>
    issuesOf(
      workOrderTypeWriteSchema.safeParse({
        ...emptyWorkOrderTypeFormValues,
        name: 'Inspection',
        ...patch,
      }),
    );

  it('needs only a name', () => {
    expect(check({})).toEqual([]);
    expect(check({ name: '' })).toEqual(['name: Name is required']);
  });

  it('limits the SLA to a year and the duration to a week', () => {
    expect(check({ slaHours: '8760', estimatedMinutes: '10080' })).toEqual([]);
    expect(check({ slaHours: '8761', estimatedMinutes: '10081' })).toEqual([
      'estimatedMinutes: Invalid duration',
      'slaHours: Invalid time',
    ]);
  });

  it('gives a new company exactly one preventive type, and it requires equipment', () => {
    const preventive = REFERENCE_WORK_ORDER_TYPES.filter((type) => 'countsAsPreventive' in type);

    expect(preventive).toHaveLength(1);
    expect(preventive[0]).toMatchObject({ requiresEquipment: true, countsAsPreventive: true });
  });
});

describe('bulk delete', () => {
  it('needs at least one id', () => {
    expect(issuesOf(fsmDeleteManySchema.safeParse({ ids: [] }))).toEqual([
      'ids: At least one id is required',
    ]);
  });
});
