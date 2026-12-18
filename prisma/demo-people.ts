import type { PrismaClient } from '../apps/api/src/generated/prisma/client.js';
import { cnpj, cpf, id } from './demo-values.js';

/**
 * The people the demo company keeps in the ERP — its employees, suppliers and
 * the customers it only sells to. The FSM's customers are other records: each
 * product lists its own (docs/adr/0013, addendum of 2026-12-18).
 */
interface ErpPerson {
  name: string;
  tradeName?: string;
  types: ('CLIENT' | 'SUPPLIER' | 'EMPLOYEE')[];
  /** CPF or CNPJ, formatted; an employee may have none. */
  document?: string;
  email: string;
  phone?: string;
  mobile?: string;
  birthdate?: string;
  active?: boolean;
  notes?: string;
  address: { street: string; number: string; district: string; city: string; zipCode: string };
}

const ERP_PEOPLE: ErpPerson[] = [
  {
    name: 'Frio Peças Distribuidora Ltda.',
    tradeName: 'Frio Peças',
    types: ['SUPPLIER'],
    document: cnpj('211222330001'),
    email: 'vendas@friopecas.example',
    phone: '(11) 2201-4400',
    notes: 'Refrigeration parts; delivers on the same day in São Paulo.',
    address: {
      street: 'Rua Florêncio de Abreu',
      number: '420',
      district: 'Centro',
      city: 'São Paulo',
      zipCode: '01030-000',
    },
  },
  {
    name: 'Elétrica Central Comércio S.A.',
    tradeName: 'Elétrica Central',
    types: ['SUPPLIER'],
    document: cnpj('322333440001'),
    email: 'comercial@eletricacentral.example',
    phone: '(11) 3227-9100',
    address: {
      street: 'Rua Santa Ifigênia',
      number: '188',
      district: 'Santa Ifigênia',
      city: 'São Paulo',
      zipCode: '01207-000',
    },
  },
  {
    name: 'Transportadora Rota Sul Ltda.',
    tradeName: 'Rota Sul',
    types: ['SUPPLIER', 'CLIENT'],
    document: cnpj('433444550001'),
    email: 'operacao@rotasul.example',
    phone: '(19) 3272-5050',
    address: {
      street: 'Rod. Anhanguera',
      number: '98',
      district: 'Jardim Eulina',
      city: 'Campinas',
      zipCode: '13063-000',
    },
  },
  {
    name: 'Construtora Horizonte Ltda.',
    tradeName: 'Horizonte',
    types: ['CLIENT'],
    document: cnpj('544555660001'),
    email: 'compras@horizonte.example',
    phone: '(11) 3168-7000',
    address: {
      street: 'Rua Funchal',
      number: '375',
      district: 'Vila Olímpia',
      city: 'São Paulo',
      zipCode: '04551-060',
    },
  },
  {
    name: 'Livraria Letra Viva Ltda.',
    tradeName: 'Letra Viva',
    types: ['CLIENT'],
    document: cnpj('655666770001'),
    email: 'contato@letraviva.example',
    phone: '(11) 3083-1200',
    active: false,
    address: {
      street: 'Rua Fradique Coutinho',
      number: '915',
      district: 'Vila Madalena',
      city: 'São Paulo',
      zipCode: '05416-011',
    },
  },
  {
    name: 'Patrícia Moreira',
    types: ['CLIENT'],
    document: cpf('345678912'),
    email: 'patricia.moreira@email.example',
    mobile: '(11) 98455-1020',
    birthdate: '1986-04-17',
    address: {
      street: 'Rua Apiacás',
      number: '640',
      district: 'Perdizes',
      city: 'São Paulo',
      zipCode: '05017-020',
    },
  },
  {
    name: 'Camila Rocha',
    types: ['EMPLOYEE'],
    email: 'camila.rocha@oliveirademo.example',
    mobile: '(11) 97310-6644',
    birthdate: '1992-09-03',
    notes: 'Finance.',
    address: {
      street: 'Rua Tutoia',
      number: '77',
      district: 'Paraíso',
      city: 'São Paulo',
      zipCode: '04007-000',
    },
  },
  {
    name: 'Diego Barbosa',
    types: ['EMPLOYEE'],
    email: 'diego.barbosa@oliveirademo.example',
    mobile: '(19) 99120-8833',
    birthdate: '1989-01-26',
    notes: 'Purchasing, Campinas branch.',
    address: {
      street: 'Rua Emílio Ribas',
      number: '512',
      district: 'Cambuí',
      city: 'Campinas',
      zipCode: '13025-141',
    },
  },
];

/** Creates the ones that are not there yet, so it can also complete a demo seeded before them. */
export async function seedErpPeople(prisma: PrismaClient, companyId: string): Promise<number> {
  let created = 0;

  for (const [index, { address, birthdate, ...person }] of ERP_PEOPLE.entries()) {
    const personId = id(11, index + 1);

    if ((await prisma.person.count({ where: { id: personId } })) > 0) {
      continue;
    }

    await prisma.person.create({
      data: {
        ...person,
        id: personId,
        companyId,
        birthdate: birthdate ? new Date(`${birthdate}T00:00:00.000Z`) : null,
        documentType: person.document ? (person.document.length === 14 ? 'CPF' : 'CNPJ') : null,
      },
    });
    await prisma.address.create({
      data: {
        ...address,
        id: id(12, index + 1),
        companyId,
        personId,
        type: person.document?.length === 18 ? 'COMMERCIAL' : 'RESIDENTIAL',
        isPrimary: true,
        state: 'SP',
      },
    });
    created += 1;
  }

  return created;
}
