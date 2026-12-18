import { Document, Font, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  formatAddress,
  formatWorkOrderNumber,
  isNonConforming,
  type CompanyProfileDto,
  type PhotoDto,
  type WorkOrderDto,
} from '@oliveira/schemas';
import { formatDateTimeMedium } from '@/lib/format';
import { formatAnswer, formatRange } from '@/lib/fsm-checklist';
import type { Translator } from '@/lib/i18n/translate';
import { maskDocument, maskPhone } from '@/lib/masks';

export interface ReportImage {
  data: Buffer;
  format: 'jpg' | 'png';
}

interface ServiceReportProps {
  workOrder: WorkOrderDto;
  company: CompanyProfileDto;
  signature: ReportImage | null;
  photos: { photo: PhotoDto; image: ReportImage }[];
  generatedAt: string;
  t: Translator;
  locale: string;
}

/* A PDF has no CSS variables: the FSM's ink, greys, teal and red, written out. */
const INK = '#12151B';
const MUTED = '#5B6472';
const LINE = '#DDE1E7';
const ACCENT = '#0F766E';
const CRITICAL = '#B42318';

const PHOTOS_PER_ROW = 2;

// react-pdf hyphenates by English rules; whole words wrap instead.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 52,
    paddingHorizontal: 40,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    color: INK,
  },
  // Not on the page: there, react-pdf 4 drops the footer's page number.
  body: { fontSize: 9.5, lineHeight: 1.4 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 24,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: ACCENT,
  },
  company: { fontSize: 14, fontFamily: 'Helvetica-Bold', lineHeight: 1.25 },
  muted: { color: MUTED },
  bold: { fontFamily: 'Helvetica-Bold' },
  title: { marginTop: 16, fontSize: 15, fontFamily: 'Helvetica-Bold', lineHeight: 1.25 },
  partial: { marginTop: 4, color: CRITICAL, fontFamily: 'Helvetica-Bold' },
  section: { marginTop: 16 },
  heading: {
    marginBottom: 6,
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    color: ACCENT,
  },
  columns: { flexDirection: 'row', gap: 24 },
  column: { flex: 1 },
  field: { flexDirection: 'row', marginBottom: 2 },
  label: { width: 104, color: MUTED },
  value: { flex: 1 },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: LINE,
  },
  number: { width: 16, color: MUTED },
  answer: { width: 170, fontFamily: 'Helvetica-Bold' },
  quantity: { width: 70, textAlign: 'right' },
  unit: { width: 50 },
  photos: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  photo: { width: 252 },
  picture: { width: 252, height: 178, objectFit: 'contain', backgroundColor: '#F4F5F7' },
  signature: { width: 216, height: 72, objectFit: 'contain' },
  signatureLine: { width: 216, borderTopWidth: 0.75, borderTopColor: INK, paddingTop: 3 },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: MUTED,
  },
});

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return value ? (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  ) : null;
}

/**
 * What the customer receives: who did what, where and when, the checklist, the
 * photos and who accepted it. Prices and the team's internal notes stay out.
 */
export function ServiceReport({
  workOrder,
  company,
  signature,
  photos,
  generatedAt,
  t,
  locale,
}: ServiceReportProps) {
  const { customerDocument: document, equipment, equipmentDetails, checklist } = workOrder;
  const number = formatWorkOrderNumber(workOrder.number);
  const at = (iso: string | null) => (iso ? formatDateTimeMedium(iso, locale) : null);
  const phone = workOrder.contact?.mobile ?? workOrder.contact?.phone ?? workOrder.customerPhone;
  const photoRows = photos.flatMap((_, index) =>
    index % PHOTOS_PER_ROW === 0 ? [photos.slice(index, index + PHOTOS_PER_ROW)] : [],
  );
  const itemNumber = (id: string | null) =>
    (checklist?.items.findIndex((item) => item.id === id) ?? -1) + 1;

  return (
    <Document
      title={`${t('fsmProof.report.title')} ${number}`}
      author={company.tradeName ?? company.legalName}
      language={locale}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.body}>
          <View style={styles.header}>
            <View style={styles.column}>
              <Text style={styles.company}>{company.tradeName ?? company.legalName}</Text>
              {company.tradeName ? <Text style={styles.muted}>{company.legalName}</Text> : null}
              {company.document ? (
                <Text style={styles.muted}>CNPJ {maskDocument(company.document, 'CNPJ')}</Text>
              ) : null}
              <Text style={styles.muted}>{formatAddress(company)}</Text>
              <Text style={styles.muted}>
                {[company.phone ? maskPhone(company.phone) : null, company.email]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <View>
              <Text style={[styles.company, { textAlign: 'right' }]}>{number}</Text>
              <Text style={[styles.muted, { textAlign: 'right' }]}>
                {t('fsmProof.report.title')}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{workOrder.title}</Text>
          {workOrder.status === 'COMPLETED' ? null : (
            <Text style={styles.partial}>{t('fsmProof.report.partial')}</Text>
          )}

          <View style={[styles.section, styles.columns]}>
            <View style={styles.column}>
              <Text style={styles.heading}>{t('fsmProof.report.customer')}</Text>
              <Field label={t('fsmProof.report.name')} value={workOrder.customer.name} />
              <Field
                label={document?.type ?? ''}
                value={
                  document &&
                  (document.type === 'CPF' || document.type === 'CNPJ'
                    ? maskDocument(document.value, document.type)
                    : document.value)
                }
              />
              <Field label={t('fsmProof.report.contact')} value={workOrder.contact?.name} />
              <Field label={t('fsmProof.report.phone')} value={phone && maskPhone(phone)} />
              <Field
                label={t('fsmProof.report.address')}
                value={workOrder.serviceAddress && formatAddress(workOrder.serviceAddress)}
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.heading}>{t('fsmProof.report.service')}</Text>
              <Field label={t('fsmProof.report.type')} value={workOrder.type.name} />
              <Field label={t('fsmProof.report.technician')} value={workOrder.assignee?.name} />
              <Field label={t('fsmProof.report.branch')} value={workOrder.branch?.name} />
              <Field label={t('fsmProof.report.reference')} value={workOrder.externalReference} />
              <Field label={t('fsmProof.report.scheduled')} value={at(workOrder.scheduledAt)} />
              <Field label={t('fsmProof.report.started')} value={at(workOrder.startedAt)} />
              <Field label={t('fsmProof.report.completed')} value={at(workOrder.completedAt)} />
            </View>
          </View>

          {equipment ? (
            <View style={styles.section} wrap={false}>
              <Text style={styles.heading}>{t('fsmProof.report.equipment')}</Text>
              <View style={styles.columns}>
                <View style={styles.column}>
                  <Field label={t('fsmProof.report.name')} value={equipment.name} />
                  <Field label={t('fsmProof.report.tag')} value={equipment.tag} />
                </View>
                <View style={styles.column}>
                  <Field
                    label={t('fsmProof.report.model')}
                    value={[equipmentDetails?.manufacturer, equipmentDetails?.model]
                      .filter(Boolean)
                      .join(' ')}
                  />
                  <Field label={t('fsmProof.report.category')} value={equipmentDetails?.category} />
                </View>
              </View>
            </View>
          ) : null}

          {workOrder.description ? (
            <View style={styles.section}>
              <Text style={styles.heading}>{t('fsmProof.report.request')}</Text>
              <Text>{workOrder.description}</Text>
            </View>
          ) : null}

          {workOrder.resolution ? (
            <View style={styles.section}>
              <Text style={styles.heading}>{t('fsmProof.report.workDone')}</Text>
              <Text>{workOrder.resolution}</Text>
            </View>
          ) : null}

          {checklist ? (
            <View style={styles.section}>
              <Text style={styles.heading} minPresenceAhead={40}>
                {t('fsmProof.report.checklist')} · {checklist.name}
              </Text>
              {checklist.items.map((item, index) => {
                const range = formatRange(item, t, locale);
                const pictures = photos.filter(({ photo }) => photo.checklistItemId === item.id);

                return (
                  <View key={item.id} style={styles.row} wrap={false}>
                    <Text style={styles.number}>{index + 1}</Text>
                    <View style={styles.value}>
                      <Text>{item.label}</Text>
                      {range ? (
                        <Text style={styles.muted}>
                          {t('fsmProof.checklist.expected', { range })}
                        </Text>
                      ) : null}
                      {item.note ? <Text style={styles.muted}>{item.note}</Text> : null}
                    </View>
                    <Text style={[styles.answer, isNonConforming(item) ? { color: CRITICAL } : {}]}>
                      {formatAnswer(item, t, locale) ??
                        (pictures.length > 0
                          ? t('fsmProof.photos.body', { count: pictures.length })
                          : t('fsmProof.checklist.unanswered'))}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          {workOrder.items.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.heading} minPresenceAhead={40}>
                {t('fsmProof.report.materials')}
              </Text>
              {workOrder.items.map((item) => (
                <View key={item.id} style={styles.row} wrap={false}>
                  <Text style={styles.value}>{item.name}</Text>
                  <Text style={styles.quantity}>
                    {Number(item.quantity).toLocaleString(locale, { maximumFractionDigits: 3 })}
                  </Text>
                  <Text style={styles.unit}>{item.unit}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {photos.length > 0 ? (
            <View style={styles.section}>
              {photoRows.map((row, rowIndex) => (
                // The heading stays with the first row: never alone at the foot of a page.
                <View key={row[0]?.photo.id} wrap={false}>
                  {rowIndex === 0 ? (
                    <Text style={styles.heading}>{t('fsmProof.report.photos')}</Text>
                  ) : null}
                  <View style={styles.photos}>
                    {row.map(({ photo, image }) => {
                      const item = itemNumber(photo.checklistItemId);

                      return (
                        <View key={photo.id} style={styles.photo}>
                          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf's Image has no alt; the caption is below it */}
                          <Image src={image} style={styles.picture} />
                          <Text style={styles.bold}>
                            {[
                              item > 0
                                ? t('fsmProof.report.photoOf', { number: item })
                                : photo.stage && t(`fsmProof.photos.stage.${photo.stage}`),
                              photo.caption,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                          <Text style={styles.muted}>{at(photo.createdAt)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {workOrder.signature ? (
            <View style={styles.section} wrap={false}>
              <Text style={styles.heading}>{t('fsmProof.report.acceptance')}</Text>
              {workOrder.signature.missingReason ? (
                <Text>
                  {t('fsmProof.report.notSigned', { reason: workOrder.signature.missingReason })}
                </Text>
              ) : (
                <View>
                  {signature ? (
                    // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf's Image has no alt; the name is below it
                    <Image src={signature} style={styles.signature} />
                  ) : null}
                  <View style={styles.signatureLine}>
                    <Text style={styles.bold}>{workOrder.signature.signerName}</Text>
                    {workOrder.signature.signerDocument ? (
                      <Text>{workOrder.signature.signerDocument}</Text>
                    ) : null}
                    <Text style={styles.muted}>{at(workOrder.signature.signedAt)}</Text>
                  </View>
                </View>
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {number} · {t('fsmProof.report.generated', { date: at(generatedAt) ?? '' })}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              t('fsmProof.report.page', { page: pageNumber, total: totalPages })
            }
          />
        </View>
      </Page>
    </Document>
  );
}
