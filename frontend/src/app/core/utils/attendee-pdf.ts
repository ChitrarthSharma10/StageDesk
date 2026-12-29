import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import type { RegistrationResponse } from '../models/api.models';
import { attendeeTable, type AttendeeMeta } from './attendee-list';

export function buildAttendeePdf(rows: readonly RegistrationResponse[], meta: AttendeeMeta): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4', unit: 'pt' });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 32;
  const title = 'StageDesk – Attendee List';
  const allEvents = meta.eventName === null;
  const { headers, body, totals } = attendeeTable(rows, allEvents);
  doc.setProperties({ title });
  doc.setFontSize(10);
  const filters: string[] = doc.splitTextToSize(
    `Event: ${meta.eventName ?? 'All events'}    |    Status: ${meta.status || 'All'}    |    Search: ${meta.search || 'All'}`,
    width - 2 * margin,
  );
  const top = 76 + filters.length * 12;
  const widths = allEvents ? [36, 130, 181, 103, 125, 96] : [36, 185, 251, 103, 96];
  autoTable(doc, {
    head: [headers],
    body,
    margin: { top, bottom: 50, left: margin, right: margin },
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: { fontSize: 9, cellPadding: 6, overflow: 'linebreak' },
    headStyles: { fillColor: [15, 95, 122] },
    alternateRowStyles: { fillColor: [242, 248, 249] },
    columnStyles: Object.fromEntries(widths.map((cellWidth, i) => [i, { cellWidth }])),
    didParseCell({ section, row, cell }) {
      if (section === 'body' && rows[row.index].registrationStatus === 'CANCELLED') {
        cell.styles.textColor = [100, 106, 118];
        cell.styles.fontStyle = 'italic';
      }
    },
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(15, 95, 122);
    doc.text(title, margin, 40);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(55, 65, 81);
    doc.text('Generated: ' + meta.generatedAt, width - margin, 40, { align: 'right' });
    doc.text(filters, margin, 62);
    doc.setDrawColor(196, 214, 221).line(margin, height - 40, width - margin, height - 40);
    doc.text(
      `Active: ${totals.active}     Cancelled: ${totals.cancelled}     Total: ${totals.total}`,
      margin,
      height - 23,
    );
    doc.text(`Page ${page} of ${pages}`, width - margin, height - 23, { align: 'right' });
  }
  return doc;
}
