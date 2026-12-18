import { describe, expect, it } from 'vitest';
import { registeredElsewhereMessage } from '@oliveira/schemas';
import { translateApiMessage } from '../../../apps/web/lib/i18n/api-messages.js';
import { getMessages } from '../../../apps/web/lib/i18n/messages/index.js';
import { createTranslator } from '../../../apps/web/lib/i18n/translate.js';

const pt = createTranslator('pt-BR', getMessages('pt-BR'));

/** What the API and the schemas refuse in the FSM. One nobody mapped shows in English in the Portuguese UI. */
const REFUSALS = [
  'Customer is required',
  'Type is required',
  'Title is required',
  'Name is required',
  'Unit is required',
  'Invalid date',
  'Invalid price',
  'Invalid quantity',
  'Invalid duration',
  'Invalid interval',
  'Invalid time',
  'A reason is required',
  'Describe the work done to complete the work order',
  'Write the note',
  'Choose a product or service',
  'The due date cannot be before the scheduled date',
  'The warranty cannot end before the installation',
  'Work order not found',
  'Customer not found',
  'Equipment not found',
  'A completed or cancelled work order cannot be changed',
  'The customer cannot change once the work has started',
  'A work order cannot go from OPEN to COMPLETED',
  'This type of work order needs the equipment',
  "The contact must be one of the customer's contacts",
  'Materials and services are recorded while the work is in progress',
  'An address in use by equipment or work orders cannot be removed',
  'This customer has equipment or work orders. Deactivate it instead.',
  registeredElsewhereMessage('ERP'),
];

describe('the refusals of the FSM in Portuguese', () => {
  it.each(REFUSALS)('%s', (message) => {
    expect(translateApiMessage(message, pt)).not.toBe(message);
  });

  it('names the product that already has the document', () => {
    expect(translateApiMessage(registeredElsewhereMessage('ERP'), pt)).toContain('Oliveira ERP');
  });
});
