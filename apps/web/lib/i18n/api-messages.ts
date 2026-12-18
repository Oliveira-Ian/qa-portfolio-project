import type { MessageKey, TranslateVars, Translator } from './translate';

/**
 * `apps/api`, `packages/schemas` and the Server Actions speak in English
 * contract strings (docs/api/http_responses.md): tests and clients assert them
 * verbatim, so they never change. The UI shows them in the user's language by
 * looking each one up here — a message nobody mapped is shown as it came, never
 * swallowed.
 */
const EXACT: Record<string, MessageKey> = {
  // Transport
  'Could not reach the server. Check that the API is running and try again.':
    'api.generic.networkError',
  'The server sent a response this app could not read.': 'api.generic.malformedResponse',
  'Server error': 'api.generic.serverError',
  Unauthorized: 'api.generic.unauthorized',
  Forbidden: 'api.generic.forbidden',
  'Route not found': 'api.generic.routeNotFound',
  'Invalid data': 'api.generic.invalidData',

  // Validation (packages/schemas and the API's own checks)
  'Name is required': 'api.validation.nameRequired',
  'At least one type is required': 'api.validation.typeRequired',
  'Invalid email': 'api.validation.invalidEmail',
  'Valid email is required': 'api.validation.emailRequired',
  'Password is required': 'api.validation.passwordRequired',
  'Full name is required': 'api.validation.fullNameRequired',
  'Birth date is required': 'api.validation.birthDateRequired',
  'Document is required': 'api.validation.documentRequired',
  'Document type is required': 'api.validation.documentTypeRequired',
  'Invalid document format': 'api.validation.invalidDocumentFormat',
  'At least one id is required': 'api.validation.idRequired',
  'Person is required': 'api.validation.personRequired',
  'Provide at least one field to update': 'api.validation.updateFieldRequired',
  'At least one column is required': 'api.validation.columnRequired',
  'Invalid grid key': 'api.validation.invalidGridKey',
  'Unknown product': 'api.validation.unknownProduct',
  'Invalid birth date': 'api.validation.invalidBirthDate',
  'One or more permissions do not exist': 'api.validation.unknownPermission',
  'Code is required': 'api.validation.codeRequired',

  // Auth
  'Please fill in email and password': 'api.auth.missingFields',
  'Invalid email format': 'api.auth.invalidEmailFormat',
  'Invalid email or password': 'api.auth.invalidCredentials',
  'Login successful': 'api.auth.loginSuccess',
  'Please fill in all required fields': 'api.auth.registerMissingFields',
  'Email already exists': 'api.auth.emailTaken',
  'User created successfully': 'api.auth.registerSuccess',
  'Registration successful': 'api.auth.registered',
  'This person already has an account': 'api.auth.personHasAccount',
  'If an account with this e-mail exists and does not belong to a company yet, it was added to yours.':
    'api.auth.memberAdded',

  // Company, members and seats
  'This member is inactive': 'api.access.memberInactive',
  'This account belongs to more than one company': 'api.access.multipleCompanies',
  'Member not found': 'api.notFound.member',
  'Account not found': 'api.notFound.account',
  'Company not found': 'api.notFound.company',
  'Person not found': 'api.notFound.person',
  'One or more people were not found': 'api.notFound.people',
  'Profile not found': 'api.notFound.profile',
  'Branch not found': 'api.notFound.branch',
  'The demo account cannot be changed': 'api.guard.demoLocked',
  'The company must keep at least one administrator': 'api.guard.lastCompanyAdmin',
  'At least one member must keep the ability to manage profiles': 'api.guard.lastProfileManager',
  'Cannot remove the last active super admin': 'api.guard.lastSuperAdmin',
  'A super admin cannot remove their own access': 'api.guard.ownSuperAdmin',
  'This profile is protected and cannot be deleted': 'api.guard.protectedProfile',
  'A person with this document already exists': 'api.guard.documentTaken',
  'A profile with this name already exists': 'api.guard.profileNameTaken',
  'A branch with this code already exists': 'api.guard.branchCodeTaken',
  'This branch is in use. Deactivate it instead.': 'api.guard.branchInUse',
  'An address in use by equipment or work orders cannot be removed': 'api.guard.addressInUse',
  'Contact name is required': 'api.validation.contactNameRequired',

  // Oliveira FSM's records
  'Customer not found': 'api.notFound.customer',
  'Equipment not found': 'api.notFound.equipment',
  'Product or service not found': 'api.notFound.catalogItem',
  'Work order type not found': 'api.notFound.workOrderType',
  'This customer has equipment or work orders. Deactivate it instead.': 'api.guard.customerInUse',
  'This equipment has work orders. Deactivate it instead.': 'api.guard.equipmentInUse',
  'An equipment with this tag already exists': 'api.guard.equipmentTagTaken',
  "The address must be one of the customer's addresses": 'api.guard.equipmentAddress',
  'A product or service with this code already exists': 'api.guard.catalogItemCodeTaken',
  'This product or service is in use. Deactivate it instead.': 'api.guard.catalogItemInUse',
  'A work order type with this name already exists': 'api.guard.workOrderTypeNameTaken',
  'This work order type is in use. Deactivate it instead.': 'api.guard.workOrderTypeInUse',
  'Customer is required': 'api.validation.customerRequired',
  'Unit is required': 'api.validation.unitRequired',
  'Invalid price': 'api.validation.invalidPrice',
  'Invalid date': 'api.validation.invalidDate',
  'Invalid duration': 'api.validation.invalidDuration',
  'Invalid interval': 'api.validation.invalidInterval',
  'Invalid time': 'api.validation.invalidTime',
  'Work order not found': 'api.notFound.workOrder',
  'Item not found': 'api.notFound.workOrderItem',
  'A completed or cancelled work order cannot be changed': 'api.guard.workOrderFinal',
  'The customer cannot change once the work has started': 'api.guard.workOrderCustomerLocked',
  "The equipment must be one of the customer's": 'api.guard.workOrderEquipment',
  "The contact must be one of the customer's contacts": 'api.guard.workOrderContact',
  'This type of work order needs the equipment': 'api.guard.workOrderNeedsEquipment',
  'The technician must have the FSM and permission to execute work orders':
    'api.guard.workOrderTechnician',
  'Materials and services are recorded while the work is in progress':
    'api.guard.workOrderItemsLocked',
  'Type is required': 'api.validation.workOrderTypeRequired',
  'Title is required': 'api.validation.titleRequired',
  'The due date cannot be before the scheduled date': 'api.validation.dueBeforeSchedule',
  'A reason is required': 'api.validation.reasonRequired',
  'Describe the work done to complete the work order': 'api.validation.resolutionRequired',
  'Write the note': 'api.validation.noteRequired',
  'Choose a product or service': 'api.validation.itemRequired',
  'Invalid quantity': 'api.validation.invalidQuantity',
  'The warranty cannot end before the installation': 'api.validation.warrantyBeforeInstall',

  // Checklists, photos and signature
  'Write the item': 'api.validation.checklistItemRequired',
  'Add at least one item': 'api.validation.checklistItemsRequired',
  'Too many items': 'api.validation.checklistItemsLimit',
  'Write at least two options, one per line': 'api.validation.checklistOptions',
  'The maximum cannot be below the minimum': 'api.validation.checklistRange',
  'Invalid number': 'api.validation.invalidNumber',
  'Invalid answer': 'api.validation.invalidAnswer',
  'Write the name of who signs': 'api.validation.signerRequired',
  'The signature is missing': 'api.validation.signatureRequired',
  'The signature is too large': 'api.validation.signatureTooLarge',
  'Invalid signature': 'api.validation.invalidSignature',
  'Send a JPEG or PNG image': 'api.validation.invalidPhoto',
  'Checklist not found': 'api.notFound.checklist',
  'Photo not found': 'api.notFound.photo',
  'Signature not found': 'api.notFound.signature',
  'File not found': 'api.notFound.file',
  'A checklist with this name already exists': 'api.guard.checklistNameTaken',
  'This checklist is used by a work order type. Deactivate it instead.': 'api.guard.checklistInUse',
  'The checklist already has answers and cannot be replaced': 'api.guard.checklistAnswered',
  'Checklist, photos and signature are recorded while the work is in progress':
    'api.guard.proofLocked',
  'This work order has reached its photo limit': 'api.guard.workOrderPhotoLimit',
  'This equipment has reached its photo limit': 'api.guard.equipmentPhotoLimit',
  'Answer the required checklist items before completing': 'api.guard.completeAnswers',
  'Attach the photos the checklist asks for before completing': 'api.guard.completeItemPhotos',
  'Attach at least one photo before completing': 'api.guard.completePhoto',
  "Collect the customer's signature before completing": 'api.guard.completeSignature',
  'Photo removed': 'api.done.photoRemoved',

  // Confirmations a Server Action sends back
  'Person created successfully': 'api.done.personCreated',
  'Person updated successfully': 'api.done.personUpdated',
  'Person deleted': 'api.done.personDeleted',
  'Profile deleted': 'api.done.profileDeleted',
};

interface MessagePattern {
  pattern: RegExp;
  key: MessageKey;
  /** Turns the regexp match into the variables the catalogue sentence takes. */
  vars: (match: RegExpMatchArray) => TranslateVars;
}

/** The product is a proper noun ("Oliveira ERP"): it goes in as it came, never translated. */
const productVars = (match: RegExpMatchArray): TranslateVars => ({ product: match[1] ?? '' });
const countVars = (match: RegExpMatchArray): TranslateVars => ({ count: Number(match[1]) });

const PATTERNS: readonly MessagePattern[] = [
  {
    pattern: /^This document is already registered in (.+)$/,
    key: 'api.guard.documentRegisteredElsewhere',
    vars: productVars,
  },
  { pattern: /^No access to (.+)$/, key: 'api.access.noAccess', vars: productVars },
  {
    pattern: /^This account has no access to (.+)$/,
    key: 'api.access.accountNoAccess',
    vars: productVars,
  },
  {
    pattern: /^Your company has no active contract for (.+)$/,
    key: 'api.access.noContract',
    vars: productVars,
  },
  {
    pattern: /^No licenses left for (.+?)\. Contact Oliveira to raise the limit\.$/,
    key: 'api.access.noLicenses',
    vars: productVars,
  },
  { pattern: /^(\d+) people deleted$/, key: 'api.done.peopleDeleted', vars: countVars },
  { pattern: /^(\d+) profiles deleted$/, key: 'api.done.profilesDeleted', vars: countVars },
  {
    pattern: /^A work order cannot go from \w+ to \w+$/,
    key: 'api.guard.workOrderTransition',
    vars: () => ({}),
  },
  { pattern: /^Checklist deleted$/, key: 'api.done.checklistsDeleted', vars: () => ({ count: 1 }) },
  { pattern: /^(\d+) checklists deleted$/, key: 'api.done.checklistsDeleted', vars: countVars },
  { pattern: /^Branch deleted$/, key: 'api.done.branchesDeleted', vars: () => ({ count: 1 }) },
  { pattern: /^(\d+) branches deleted$/, key: 'api.done.branchesDeleted', vars: countVars },
  { pattern: /^Customer deleted$/, key: 'api.done.customersDeleted', vars: () => ({ count: 1 }) },
  { pattern: /^(\d+) customers deleted$/, key: 'api.done.customersDeleted', vars: countVars },
  { pattern: /^Equipment deleted$/, key: 'api.done.equipmentDeleted', vars: () => ({ count: 1 }) },
  { pattern: /^(\d+) equipment deleted$/, key: 'api.done.equipmentDeleted', vars: countVars },
  {
    pattern: /^Product or service deleted$/,
    key: 'api.done.catalogItemsDeleted',
    vars: () => ({ count: 1 }),
  },
  {
    pattern: /^(\d+) products and services deleted$/,
    key: 'api.done.catalogItemsDeleted',
    vars: countVars,
  },
  {
    pattern: /^Work order type deleted$/,
    key: 'api.done.workOrderTypesDeleted',
    vars: () => ({ count: 1 }),
  },
  {
    pattern: /^(\d+) work order types deleted$/,
    key: 'api.done.workOrderTypesDeleted',
    vars: countVars,
  },
  {
    pattern: /^Use at most (\d+) characters$/,
    key: 'api.validation.tooLong',
    vars: (match) => ({ max: Number(match[1]) }),
  },
];

/** The message in the user's language, or the original when it isn't one the app knows. */
export function translateApiMessage(message: string, t: Translator): string {
  const exact = Object.hasOwn(EXACT, message) ? EXACT[message] : undefined;

  if (exact) {
    return t(exact);
  }

  for (const { pattern, key, vars } of PATTERNS) {
    const match = message.match(pattern);

    if (match) {
      return t(key, vars(match));
    }
  }

  return message;
}
