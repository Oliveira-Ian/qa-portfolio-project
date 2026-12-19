# Oliveira FSM V2 — PMOC

PMOC (*Plano de Manutenção, Operação e Controle*) is the maintenance plan Brazilian law requires for air
conditioning in buildings of public and collective use. This is the direction for stage 5 of the
[roadmap](fsm-v2.md#stage-5--pmoc).

> **Not legal or engineering advice.** Researched on 2026-12-18 from public sources. Before anyone uses the
> module for a real building, a qualified technical responsible and a lawyer must review it. In the
> portfolio it runs with invented data.

## Regulation

| Subject | What was found | Effect on the product |
|---|---|---|
| [Lei 13.589/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13589.htm) | Requires a PMOC in climatized buildings of public and collective use | The reason for the module |
| [Portaria 3.523/1998](https://bvsms.saude.gov.br/bvs/saudelegis/gm/1998/prt3523_28_08_1998.html) | Above 5 TR (60,000 BTU/h), requires a qualified technical responsible (art. 6). [Annex I](https://bvsms.saude.gov.br/bvs/saudelegis/gm/1998/anexo/anexo_prt3523_28_08_1998.pdf) has six sections | The structure of the document |
| Frequencies | The column is **blank** in Annex I | No frequency is ever shown as the law |
| RE 9/2003 | **Revoked** by [RDC 886/2024](https://anvisalegis.datalegis.net/action/ActionDatalegis.php?acao=abrirTextoAto&link=S&tipo=RDC&numeroAto=00000886&seqAto=000&valorAno=2024&orgao=RDC%2FDC%2FANVISA%2FMS&cod_modulo=310&cod_menu=9431), art. 3, XI | Its limits and frequencies are not used |
| NBR 17037 | The sector's reference for air quality ([ABRAVA](https://abrava.com.br/wp-content/uploads/2024/08/Comunicado-de-Alteracoes-na-legislacao-brasileira-sobre-qualidade-do-ar-interno-Confira.pdf)). Sources disagree on whether it is mandatory | Limits can be configured, with their source |
| NBR 13971 | The 2014 edition, confirmed in 2023, according to [a catalogue](https://buscanormas.com.br/norma/nbr-13971-sistemas-de-refrigeracao-condicionamento-de-ar-ventilacao-e-aquecimento-manutenc) | May be cited. Its tables are protected by copyright and are not copied |
| Who signs | An engineer with ART (CREA) or a technician with TRT (CFT); the councils dispute the limits | Both are accepted. The system does not decide who may sign |

**Limits of this research:** the RDC was read in reproductions, not in the official gazette. The paid ABNT
standards were not read.

**Annex I, six sections:** identification of the building; identification of the owner, tenant or agent;
identification of the technical responsible; list of climatized environments; maintenance and control plan;
recommendations to users for failures and emergencies.

## Architecture

| Maintenance plan (stage 4) | PMOC adds |
|---|---|
| Routines, frequency and equipment | Legal and technical responsible, with ART or TRT |
| Planned visits and work orders | Environment data: activity, occupants, area, thermal load |
| Execution, checklist, photos and measurements | Recommendations to users |
| Compliance with the schedule | Versions, approval and the issued document |

A PMOC is one record linked to one plan. It has its own menu, screens and permissions (`pmoc:*`), and **no
recurrence, schedule or work order code of its own**. A plan that is not a PMOC shows none of its fields.

## Templates

- A new PMOC starts from a template per type of equipment, made from the activities in Annex I, which is a
  public official text.
- The template is **copied into the company**, as work order types and profiles already are. From then on it
  can be changed, completed and saved as the company's own. Later changes to the original do not touch the
  copies.
- It can be applied by category, to several equipment at once, or one by one.
- **The frequency starts empty and is required.** The user sets it with the technical responsible. Each
  activity may record the source used.
- Every template is labelled a starting point that needs technical review.

## Versions

```
Draft → In technical review → Approved → Issued (PDF frozen) → Superseded
          └→ returned to draft, with a reason
```

- Each version records who created, changed, reviewed and approved it, when, and what changed from the
  previous one.
- Changing what was approved opens a new version. Nothing approved is edited or deleted.
- The plan keeps running on the approved version until the next one is approved.
- The technical responsible may be a user or someone outside. If outside, a user records the approval and
  attaches the signed document; both names are kept.

**The issued PDF** carries the version and date, the building, the legal and the technical responsible with
their registration, the ART or TRT number, the six sections and a hash. The file itself is stored, not
produced again. The hash shows whether a copy was changed; it does not prove who signed.

**Two documents, not one:** the plan (what will be done) and the execution report (what was done, from the
work orders, for a period).

### Acceptance and signature

| Option | What it is | What it needs |
|---|---|---|
| Drawn signature in the system | A record of acceptance: name, document, date and user | Exists in the V1 |
| PDF signed outside with a digital certificate and attached | Stronger evidence | Nothing paid in the product |

MP 2.200-2/2001, art. 10, § 2º admits means of proof other than ICP-Brasil when the parties accept them. How
far each one goes in a dispute is a question for a lawyer.

## Responsibilities

| Party | Answers for | How the product helps |
|---|---|---|
| **Platform** | Working as described, keeping data safe, not altering issued versions, not misleading | Immutable versions, isolation, plain wording, visible sources |
| **Owner, tenant or agent** | Having the PMOC and giving correct data | Identified legal responsible, notice of missing data |
| **Technical responsible** | Technical content, frequencies and approval | Required review, ART or TRT with its term |
| **Service company** | Executing and recording truthfully | Work orders with author, time, photos and measurements |

The division above is a product proposal. Only a contract reviewed by a lawyer makes it valid between the
parties.

## Safeguards

### Built into the product

- Never "compliant" or "in accordance with the law". The wording is "data complete", "review pending",
  "approved by … on …".
- No approval without an identified technical responsible and a frequency for every activity.
- The screen says that the registration with the council is **not verified** by the system.
- Measurements outside the range are flagged as "outside the configured limit", with the limit's source.
- The date the sources were last reviewed is shown where the templates are chosen.
- Missing data is listed, not hidden, and blocks issuing.

### Needs a professional before real use

| Subject | Who |
|---|---|
| Activities, frequencies, limits and the text of the document | Technical responsible |
| Terms of use, limitation of liability, division of responsibilities | Lawyer |
| Weight of each type of signature | Lawyer |
| Personal data and how long to keep it | Lawyer |

**A disclaimer or the customer's signature does not guarantee exemption.** In adhesion contracts, waiving in
advance a right that comes with the business is void (Civil Code, art. 424), and the Consumer Protection
Code restricts clauses that remove the supplier's liability (art. 51) when the relationship is one of
consumption. Between companies, a limitation may be valid, depending on the contract. See
[an overview](https://www.migalhas.com.br/depeso/427638/clausulas-de-limitacao-de-responsabilidade-nos-contratos-de-software).
The articles were read through secondary sources.

## Acceptance

In the [roadmap](fsm-v2.md#stage-5--pmoc). In addition, for the portfolio:

- The demonstration data is invented: building, people, registration numbers.
- The demonstration PDF says it is a demonstration.
