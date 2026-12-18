import { describe, expect, it } from 'vitest';
import {
  catalogItemToFormValues,
  customerFormSchema,
  customerFormValuesToPayload,
  customerToFormValues,
  equipmentToFormValues,
  equipmentWriteSchema,
  formatWorkOrderNumber,
  workOrderToFormValues,
  workOrderTypeToFormValues,
  workOrderWriteSchema,
  type CustomerDto,
  type EquipmentDto,
} from '@oliveira/schemas';
import { address, customerInput, person, workOrder } from './fixtures.js';

describe('work order', () => {
  it('fills the edit form, with dates in São Paulo time', () => {
    const values = workOrderToFormValues(workOrder());

    expect(values).toMatchObject({
      customerId: 'customer-1',
      equipmentId: 'equipment-1',
      serviceAddressId: 'address-1',
      assigneeMembershipId: 'tech-1',
      scheduledAt: '2026-03-10T22:30',
      dueAt: '2026-03-12T12:00',
      estimatedMinutes: '120',
      externalReference: 'PO-77',
      description: '',
      contactId: '',
    });
    expect(workOrderWriteSchema.safeParse(values).success).toBe(true);
  });

  it('leaves what is not set empty, never "null"', () => {
    expect(
      workOrderToFormValues(
        workOrder({
          equipment: null,
          branch: null,
          assignee: null,
          serviceAddress: null,
          scheduledAt: null,
          dueAt: null,
          estimatedMinutes: null,
          externalReference: null,
        }),
      ),
    ).toMatchObject({
      equipmentId: '',
      branchId: '',
      assigneeMembershipId: '',
      serviceAddressId: '',
      scheduledAt: '',
      dueAt: '',
      estimatedMinutes: '',
      externalReference: '',
    });
  });

  it('is shown as #number', () => {
    expect(formatWorkOrderNumber(1042)).toBe('#1042');
  });
});

describe('customer', () => {
  it('opens in the edit form and is valid as it came', () => {
    const values = customerToFormValues({
      person,
      serviceInstructions: null,
      defaultBranch: { id: 'branch-1', code: 'SP', name: 'São Paulo' },
    } as CustomerDto);

    expect(values).toMatchObject({
      name: person.name,
      document: '11.222.333/0001-81',
      serviceInstructions: '',
      defaultBranchId: 'branch-1',
    });
    expect(values.addresses).toHaveLength(1);
    expect(customerFormSchema.safeParse(values).success).toBe(true);
  });

  it('sends its document but never the types of the ERP', () => {
    const payload = customerFormValuesToPayload(
      customerInput({ documentType: 'CPF', document: '123.456.789-09', serviceInstructions: ' ' }),
    );

    expect(payload).toMatchObject({
      documentType: 'CPF',
      document: '123.456.789-09',
      serviceInstructions: null,
      defaultBranchId: null,
    });
    expect(payload).not.toHaveProperty('types');
  });
});

describe('equipment', () => {
  it('opens in the edit form and is valid as it came', () => {
    const values = equipmentToFormValues({
      customer: { id: 'customer-1', name: 'Hospital' },
      address,
      name: 'Chiller',
      tag: null,
      installedAt: '2026-01-01',
      status: 'ACTIVE',
      criticality: null,
      maintenanceIntervalDays: 90,
    } as EquipmentDto);

    expect(values).toMatchObject({
      customerId: 'customer-1',
      addressId: 'address-1',
      tag: '',
      criticality: '',
      maintenanceIntervalDays: '90',
    });
    expect(equipmentWriteSchema.safeParse(values).success).toBe(true);
  });
});

describe('catalog item and work order type', () => {
  const common = { createdAt: '', updatedAt: '', active: true, description: null };

  it('keeps the price as text, with its cents', () => {
    expect(
      catalogItemToFormValues({
        ...common,
        id: 'item-1',
        kind: 'PRODUCT',
        code: null,
        name: 'Filter',
        unit: 'UN',
        price: '1234.50',
        estimatedMinutes: null,
      }),
    ).toMatchObject({ code: '', price: '1234.50', estimatedMinutes: '' });
  });

  it('keeps the defaults and rules of the type', () => {
    expect(
      workOrderTypeToFormValues({
        ...common,
        id: 'type-1',
        name: 'Corrective',
        defaultPriority: 'HIGH',
        estimatedMinutes: 180,
        slaHours: 24,
        requiresEquipment: true,
        countsAsPreventive: false,
        checklistTemplate: { id: 'checklist-1', name: 'Corrective' },
        requiresPhoto: true,
        requiresSignature: false,
        workOrderCount: 3,
      }),
    ).toEqual({
      name: 'Corrective',
      description: '',
      defaultPriority: 'HIGH',
      estimatedMinutes: '180',
      slaHours: '24',
      requiresEquipment: true,
      countsAsPreventive: false,
      checklistTemplateId: 'checklist-1',
      requiresPhoto: true,
      requiresSignature: false,
      active: true,
    });
  });
});
