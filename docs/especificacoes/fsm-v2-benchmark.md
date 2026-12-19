# Oliveira FSM V2 — benchmark: Auvo and Field Control

Read on 2026-12-18 from public pages and help centres only; no account was opened in either product.
Roadmap: [fsm-v2.md](fsm-v2.md).

| Mark | Evidence |
|---|---|
| **D** | Documented in the help centre, in an article that was read |
| **T** | A help centre article exists, but only its title was read |
| **A** | Announced on a commercial page |
| **?** | Not found in what was read. It does not mean the product lacks it |

A commercial page shows what is promised, not how it works. Treat **A** as an idea, not as proof.

## Matrix

Value and effort are for Oliveira FSM (S, M, L). "Stage" points to the [roadmap](fsm-v2.md#stages).

| Routine | Auvo | Field Control | Oliveira FSM | Value / effort | Stage |
|---|---|---|---|---|---|
| Checklist that blocks completion, measurements, photos, signature, PDF | A [a14] | A [f1] | **Implemented** | — | V1 |
| Documents on the equipment | D: manuals, terms, contracts [a1] | A: manuals [f1] | Evolve: photos only | High / M | 1 |
| Documents and photo of the customer | ? | T: customer logo [f2] | Missing | High / S | 1 |
| Technical fields per category | A: type, capacity [a2] | D: custom fields per type [f3] | Evolve: free text | High / M | 1 |
| Environments | A: environment served [a2] | D: sector, then environment [f4] | Partial: free text | High / M | 1 |
| QR code and label | D [a1] | D, in bulk [f5] | Missing | Medium / S | 1 |
| Several equipment on a work order | ? | D: links on the activity [f4] | Evolve: one only | High / L | 2 |
| Contracts | A: covered equipment, frequency, response time, monthly value [a3] | A: no detail [f1] | Missing | High / L | 3 |
| Recurrence that opens work orders | A: by time, hour meter or usage [a4] | D: opened 30 days ahead, forecast of 90 [f6] | Partial: date only | High / L | 4 |
| PMOC | D: customer, equipment, questionnaire, tasks [a5] | D: six steps, with draft and copy [f7] | Missing; needs technical validation before real use | High / L | 5 |
| Visual schedule | A: hour by hour, map [a6] | D: day, week, month [f8] | Partial: today's list | High / L | 6 |
| Skills with an expiry date | A: blocks the assignment [a7] | ? | Missing | Medium / M | 6 |
| Response and resolution times | A: per contract [a8] | A: paid module [f9] | Partial: hours per type | High / M | 3 and 7 |
| Requests that become work orders | A [a9] | D: accept and delegate [f10] | Missing | High / M | 7 |
| Indicators; cost per equipment | A: MTTR, MTBF [a4] [a10] | A: several reports [f1] | Evolve: counts | High / M | 7 |
| Quotes | A [a11] | D: items, discount in value or percentage [f11]; T: becomes a work order | Missing | High / L | 8 |
| Stock | A; T: history of movements [a12] | A: paid module [f9] | Missing | Medium / L | 8 |
| Report link, customer portal, satisfaction survey | A [a9] [a11] | D [f10] [f12] | Outside the V2 | High / L | Future |
| Routes, location, mileage, vehicles, expenses | A [a6] | A [f1] | Not recommended now | Low without an app | Future |
| Offline phone app | A [a15] | A [f13] | Not recommended now | High / very large | Future |

## How they handle the main routines

### Recurrence

Field Control documents the clearest model [f6]: a recurrence has a customer, a work order type and a
person; repeats daily, weekly or monthly; **simulates** the next 90 days; and **opens** each work order 30
days ahead. One occurrence can be opened by hand or have its date and person changed. An option moves
weekends to the next weekday. The article does not mention equipment, holidays or what happens to
occurrences when the recurrence changes.

Auvo announces the same result with more triggers [a4], but no article read explains the configuration.

### PMOC

| | Auvo [a5] | Field Control [f7] |
|---|---|---|
| Starts from | Customer, linked equipment and a questionnaire enabled for PMOC | Six steps: identification, environments, equipment, schedule, recommendations, attachments |
| Activities | Questionnaire linked by category, to all equipment at once, or one by one | Standard activities that can be imported |
| Result | Creates the tasks | Draft until finished; a finished one can be copied |
| Not documented | Where the frequency is set | — |

Auvo's regulation page says RE 9/2003 was revoked [a13], while its product page still says its templates
follow it [a2]. Outdated templates are a real risk: see [fsm-v2-pmoc.md](fsm-v2-pmoc.md#regulation).

### Equipment and structure

Field Control has sector and environment under each customer location, and links an activity to any of them
[f4]. Auvo OPS announces site, location and equipment [a4]. Neither describes equipment inside equipment.

## What to learn from them

- **Field Control:** separate the forecast from the work order; draft and copy of a PMOC; custom fields per
  equipment type.
- **Auvo:** apply a checklist by category, to all, or one by one; response and resolution as two separate
  times; a skill that expires.

## Where Oliveira FSM can be better

- Contract, plan and PMOC connected by data, so a work order shows why it exists and what covers it.
- PMOC with versions: who wrote, reviewed and approved each one, and a PDF that does not change.
- Sources of each template visible and dated, with no promise of compliance.
- Technical fields by category, so that the same product serves several lines of business.

## What not to copy

- **Paid modules for basic routines.** Response times, stock and equipment are add-ons in Field Control [f9].
- **AI, sensors, financial module.** Large promises with no demonstrated need here.
- **Sector as a separate record that must exist first** [f4]. One field is enough.
- **Templates that present a frequency as the law.** The regulation leaves it blank.

## Not verified

- Auvo's API documentation (access refused) and either product's prices.
- Screenshots in the help centres, where some required fields and the PMOC frequency may be shown.
- How Auvo reopens or duplicates a work order.

## Sources

**Auvo:**
[a1] [equipment](https://ajuda.auvo.com.br/knowledge/como-cadastrar-meus-equipamentos) ·
[a2] [PMOC product page](https://www.auvo.com/software-pmoc) ·
[a3] [air conditioning](https://www.auvo.com/software-climatizacao-refrigeracao) ·
[a4] [OPS: assets](https://www.auvo.com/auvo-ops/assets-e-maintenance) ·
[a5] [creating a PMOC](https://ajuda.auvo.com.br/knowledge/como-criar-um-pmoc) ·
[a6] [field teams](https://www.auvo.com/gestao-de-equipes-externas) ·
[a7] [OPS: workforce](https://www.auvo.com/auvo-ops/workforce) ·
[a8] [OPS: service operations](https://www.auvo.com/auvo-ops/service-operations) ·
[a9] [requests](https://www.auvo.com/sistema-de-chamados) ·
[a10] [OPS](https://www.auvo.com/auvo-ops) ·
[a11] [financial module](https://www.auvo.com/modulo-financeiro) ·
[a12] [help index](https://ajuda.auvo.com.br/knowledge/auvo-web) ·
[a13] [PMOC guide](https://www.auvo.com/pmoc) ·
[a14] [digital work order](https://www.auvo.com/ordem-servico-digital) ·
[a15] [field app](https://www.auvo.com/app-de-campo) ·
also [Service](https://www.auvo.com/auvo-service)

**Field Control:**
[f1] [features](https://fieldcontrol.com.br/funcionalidades.html) ·
[f2] [customers and locations](https://ajuda.fieldcontrol.com.br/pt-br/collections/48-clientes-and-localizacoes) ·
[f3] [equipment](https://ajuda.fieldcontrol.com.br/pt-br/articles/137) ·
[f4] [sectors and environments](https://ajuda.fieldcontrol.com.br/pt-br/articles/132) ·
[f5] [QR codes](https://ajuda.fieldcontrol.com.br/pt-br/articles/138) ·
[f6] [recurrences](https://ajuda.fieldcontrol.com.br/pt-br/articles/180-recorrencias) ·
[f7] [PMOC](https://ajuda.fieldcontrol.com.br/pt-br/articles/136-como-cadastrar-um-novo-pmoc) ·
[f8] [calendar](https://ajuda.fieldcontrol.com.br/pt-br/articles/206) ·
[f9] [modules](https://fieldcontrol.com.br/modulos.html) ·
[f10] [customer area](https://ajuda.fieldcontrol.com.br/pt-br/articles/166-area-do-cliente-para-o-gestor) ·
[f11] [quotes](https://ajuda.fieldcontrol.com.br/pt-br/articles/134-orcamentos) ·
[f12] [satisfaction](https://ajuda.fieldcontrol.com.br/pt-br/articles/208) ·
[f13] its two apps on the App Store (id1224737324, id1445764147)
