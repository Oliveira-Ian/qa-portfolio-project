import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  emptyAddressFormValues,
  emptyChecklistItem,
  emptyWorkOrderTypeFormValues,
} from '@oliveira/schemas';
import { prisma } from '../../apps/api/src/config/prisma.js';
import { storage } from '../../apps/api/src/config/storage.js';
import { checklistTemplateService } from '../../apps/api/src/modules/fsm/checklist/checklist-template.module.js';
import { customerService } from '../../apps/api/src/modules/fsm/customer/customer.module.js';
import { workOrderProofService } from '../../apps/api/src/modules/fsm/work-order/work-order-proof.service.js';
import {
  workOrderService,
  type WorkOrderCaller,
} from '../../apps/api/src/modules/fsm/work-order/work-order.service.js';
import { workOrderTypeService } from '../../apps/api/src/modules/fsm/work-order-type/work-order-type.module.js';
import { asCompany, createAdminClient, createBareAppClient } from './helpers';

/**
 * A checklist, a photo and a signature are company data (docs/adr/0012), and so
 * is the file behind them: it is only reached through its row.
 */

const admin = createAdminClient();
const bare = createBareAppClient(2);

const companyA = { id: '01b00000-0000-7000-8000-0000000000a6', legalName: 'Proof A' };
const companyB = { id: '01b00000-0000-7000-8000-0000000000b6', legalName: 'Proof B' };

const manager: WorkOrderCaller = {
  accountId: 1,
  name: 'Manager',
  membershipId: null,
  can: {
    view: true,
    create: true,
    edit: true,
    assign: true,
    changeStatus: true,
    execute: false,
  },
};
const otherTechnician: WorkOrderCaller = {
  ...manager,
  membershipId: '01b00000-0000-7000-8000-00000000fffe',
  can: {
    view: false,
    create: false,
    edit: false,
    assign: false,
    changeStatus: false,
    execute: true,
  },
};

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const photo = { stage: 'BEFORE' as const, caption: 'Nameplate', checklistItemId: '' };

async function seedWorkOrder(companyId: string) {
  return asCompany(companyId, async () => {
    const customer = await customerService.create({
      name: 'Customer',
      documentType: null,
      document: null,
      tradeName: null,
      stateRegistration: null,
      municipalRegistration: null,
      email: null,
      phone: null,
      mobile: null,
      birthdate: null,
      active: true,
      notes: null,
      addresses: [{ ...emptyAddressFormValues(true), type: 'SERVICE' as const, label: '' }],
      contacts: [],
    });
    const template = await checklistTemplateService.create({
      name: 'Preventive',
      description: '',
      active: true,
      items: [{ ...emptyChecklistItem, label: 'Filters' }],
    });
    const type = await workOrderTypeService.create({
      ...emptyWorkOrderTypeFormValues,
      name: 'Visit',
      checklistTemplateId: template.id,
      requiresSignature: true,
    });
    const { id } = await workOrderService.create(
      {
        customerId: customer.id,
        equipmentId: '',
        serviceAddressId: '',
        contactId: '',
        typeId: type.id,
        branchId: '',
        title: 'Job',
        description: '',
        externalReference: '',
        estimatedMinutes: '',
        priority: 'NORMAL',
        assigneeMembershipId: '',
        scheduledAt: '',
        dueAt: '',
      },
      180,
      manager,
    );
    // Straight to the state proof is recorded in; the way there is the status rules' business.
    await admin.workOrder.update({ where: { id }, data: { status: 'IN_PROGRESS' } });

    return { id, templateId: template.id };
  });
}

let ofA = { id: '', templateId: '' };
let ofB = { id: '', templateId: '' };

beforeAll(async () => {
  await admin.company.createMany({ data: [companyA, companyB] });
  ofA = await seedWorkOrder(companyA.id);
  ofB = await seedWorkOrder(companyB.id);
});

afterAll(async () => {
  const files = await admin.photo.findMany({ select: { storageKey: true } });
  const signatures = await admin.workOrderSignature.findMany({ select: { storageKey: true } });

  await storage.remove(
    [...files, ...signatures].flatMap(({ storageKey }) => (storageKey ? [storageKey] : [])),
  );
  await Promise.all([admin.$disconnect(), bare.$disconnect(), prisma.$disconnect()]);
});

describe('proof of service', () => {
  it("copies the type's checklist and keeps the copy when the template changes", async () => {
    await asCompany(companyA.id, async () => {
      await checklistTemplateService.update(ofA.templateId, {
        name: 'Preventive',
        description: '',
        active: true,
        items: [{ ...emptyChecklistItem, label: 'Something else' }],
      });

      const { checklist } = await workOrderService.getById(ofA.id, manager);
      expect(checklist?.items.map((item) => item.label)).toEqual(['Filters']);
    });
  });

  it('completes only with the answers and the signature', async () => {
    await asCompany(companyA.id, async () => {
      const complete = () =>
        workOrderService.changeStatus(
          ofA.id,
          { to: 'COMPLETED', resolution: 'Done' },
          { ...manager, membershipId: null },
        );
      const { checklist } = await workOrderService.getById(ofA.id, manager);

      await expect(complete()).rejects.toThrow(/required checklist items/i);
      await workOrderProofService.answer(
        ofA.id,
        checklist!.items[0]!.id,
        { value: 'OK', note: '' },
        manager,
      );
      await expect(complete()).rejects.toThrow(/signature/i);
    });
  });

  it("neither reads nor writes another company's checklist, photos and signature", async () => {
    const before = await asCompany(companyB.id, () =>
      workOrderProofService.addPhoto(ofB.id, photo, PNG, manager),
    );
    await asCompany(companyB.id, () =>
      workOrderProofService.sign(
        ofB.id,
        {
          signerName: 'Ana',
          signerDocument: '',
          image: `data:image/png;base64,${PNG.toString('base64')}`,
          missingReason: '',
        },
        manager,
      ),
    );

    await asCompany(companyA.id, async () => {
      const photoId = before.photos[0]!.id;
      const itemId = before.checklist!.items[0]!.id;

      for (const attempt of [
        () => checklistTemplateService.getById(ofB.templateId),
        () => workOrderProofService.photoFile(ofB.id, photoId, manager),
        // Through a work order of its own, the photo is still not there.
        () => workOrderProofService.photoFile(ofA.id, photoId, manager),
        () => workOrderProofService.setCaption(ofB.id, photoId, 'Mine now', manager),
        () => workOrderProofService.removePhoto(ofB.id, photoId, manager),
        () => workOrderProofService.signatureFile(ofB.id, manager),
        () => workOrderProofService.addPhoto(ofB.id, photo, PNG, manager),
        () => workOrderProofService.answer(ofA.id, itemId, { value: 'NOT_OK', note: '' }, manager),
        () => workOrderProofService.setChecklist(ofB.id, '', manager),
      ]) {
        await expect(attempt()).rejects.toThrow(/not found/i);
      }
    });

    expect(await admin.photo.count({ where: { workOrderId: ofB.id } })).toBe(1);
  });

  it("refuses another company's checklist on a type", async () => {
    await expect(
      asCompany(companyA.id, () =>
        workOrderTypeService.create({
          ...emptyWorkOrderTypeFormValues,
          name: 'Borrowed',
          checklistTemplateId: ofB.templateId,
        }),
      ),
    ).rejects.toThrow(/checklist not found/i);
  });

  it("hides a photo from a technician who is not the work order's", async () => {
    await asCompany(companyB.id, async () => {
      const { photos } = await workOrderService.getById(ofB.id, manager);

      await expect(
        workOrderProofService.photoFile(ofB.id, photos[0]!.id, otherTechnician),
      ).rejects.toThrow(/not found/i);
    });
  });

  it('leaves no file behind when the upload is refused', async () => {
    const orphan = await asCompany(companyA.id, async () => {
      await expect(
        workOrderProofService.addPhoto(ofA.id, photo, Buffer.from('<html>'), manager),
      ).rejects.toThrow(/jpeg or png/i);

      return admin.photo.count({ where: { workOrderId: ofA.id } });
    });

    expect(orphan).toBe(0);
  });

  it('hides every row from the database role without a company', async () => {
    expect(await bare.checklistTemplate.count()).toBe(0);
    expect(await bare.checklistTemplateItem.count()).toBe(0);
    expect(await bare.workOrderChecklistItem.count()).toBe(0);
    expect(await bare.photo.count()).toBe(0);
    expect(await bare.workOrderSignature.count()).toBe(0);
  });
});
