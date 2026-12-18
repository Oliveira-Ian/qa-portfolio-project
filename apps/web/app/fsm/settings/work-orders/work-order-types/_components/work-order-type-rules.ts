/** What a type can demand of its work orders, in the order the form and the record show it. */
export const WORK_ORDER_TYPE_RULES = [
  {
    name: 'requiresEquipment',
    titleKey: 'fsmUi.workOrderType.requiresEquipment',
    bodyKey: 'fsmUi.workOrderType.requiresEquipmentBody',
  },
  {
    name: 'countsAsPreventive',
    titleKey: 'fsmUi.workOrderType.countsAsPreventive',
    bodyKey: 'fsmUi.workOrderType.countsAsPreventiveBody',
  },
  {
    name: 'requiresPhoto',
    titleKey: 'fsmProof.workOrderType.requiresPhoto',
    bodyKey: 'fsmProof.workOrderType.requiresPhotoBody',
  },
  {
    name: 'requiresSignature',
    titleKey: 'fsmProof.workOrderType.requiresSignature',
    bodyKey: 'fsmProof.workOrderType.requiresSignatureBody',
  },
] as const;
