import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import { receiptLogo } from './receipt-logo';
import { bookingZone, slotDuration } from './schedule';

export type ReceiptDetails = {
  reference: string;
  start: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
};

export function receiptFilename(reference: string) {
  return `Veltrix-Reserva-${reference}.pdf`;
}

const navy = rgb(.045, .12, .23);
const ink = rgb(.08, .16, .27);
const secondary = rgb(.28, .37, .48);
const line = rgb(.84, .89, .94);
const white = rgb(1, 1, 1);
const margin = 46;
const width = 595.28;
const height = 841.89;

const dateFormat = new Intl.DateTimeFormat('es-CL', { timeZone: bookingZone, dateStyle: 'full' });
const timeFormat = new Intl.DateTimeFormat('es-CL', {
  timeZone: bookingZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function compatibleText(value: string, supported: Set<number>) {
  return Array.from(value.normalize('NFC'), char => {
    const point = char.codePointAt(0)!;
    if (point < 32 || (point >= 127 && point <= 159)) return ' ';
    return supported.has(point) ? char : '?';
  }).join('');
}

function wrap(value: string, font: PDFFont, size: number, maxWidth: number) {
  const lines: string[] = [];
  let current = '';
  for (const word of value.trim().split(/\s+/)) {
    const next = current ? current + ' ' + word : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    current = '';
    for (const char of word) {
      if (font.widthOfTextAtSize(current + char, size) > maxWidth) {
        lines.push(current);
        current = '';
      }
      current += char;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function createBookingReceipt(details: ReceiptDetails) {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  pdf.setTitle(`Comprobante de reserva - Veltrix ${details.reference}`);
  pdf.setAuthor('YB Veltrix Solutions');
  pdf.setSubject('Comprobante de reunión');
  pdf.setCreationDate(new Date(details.createdAt));
  pdf.setModificationDate(new Date(details.createdAt));

  const regular = pdf.embedStandardFont(StandardFonts.Helvetica);
  const bold = pdf.embedStandardFont(StandardFonts.HelveticaBold);
  const supported = new Set(regular.getCharacterSet());
  const logo = await pdf.embedJpg(receiptLogo);
  const page = pdf.addPage([width, height]);
  const number = details.reference;
  const start = new Date(details.start);
  const end = new Date(start.getTime() + slotDuration);
  const contentWidth = width - margin * 2;

  page.drawRectangle({ x: 0, y: height - 114, width, height: 114, color: navy });
  const logoHeight = 55;
  page.drawImage(logo, { x: margin, y: height - 83, width: logo.width / logo.height * logoHeight, height: logoHeight });
  page.drawText('RESERVA CONFIRMADA', { x: width - 181, y: height - 61, size: 10, font: bold, color: white });

  page.drawText('Comprobante de reserva', { x: margin, y: 686, size: 28, font: bold, color: ink });
  page.drawText(`Referencia ${number}`, { x: margin, y: 662, size: 11, font: regular, color: secondary });

  page.drawRectangle({ x: margin, y: 554, width: contentWidth, height: 86, color: rgb(.94, .97, 1), borderColor: line, borderWidth: 1 });
  page.drawText('FECHA Y HORA', { x: margin + 16, y: 614, size: 9, font: bold, color: secondary });
  const day = dateFormat.format(start);
  page.drawText(day[0].toLocaleUpperCase('es-CL') + day.slice(1), { x: margin + 16, y: 591, size: 14, font: bold, color: ink });
  page.drawText(`${timeFormat.format(start)} - ${timeFormat.format(end)}  |  30 minutos  |  Santiago, Chile`,
    { x: margin + 16, y: 571, size: 10.5, font: regular, color: secondary });

  let y = 522;
  const section = (title: string) => {
    page.drawText(title, { x: margin, y, size: 13, font: bold, color: ink });
    y -= 19;
  };
  const field = (label: string, value: string) => {
    page.drawText(label, { x: margin, y, size: 9, font: bold, color: secondary });
    const rows = wrap(compatibleText(value, supported), regular, 10.5, contentWidth - 105);
    for (const item of rows) {
      page.drawText(item, { x: margin + 105, y, size: 10.5, font: regular, color: ink });
      y -= 13;
    }
    y -= 8;
  };

  section('Datos de contacto');
  field('Nombre', details.name);
  field('Correo electrónico', details.email);
  field('Teléfono', details.phone);
  y -= 10;
  section('Información de la reunión');
  const [reason, ...notes] = details.topic.split('\n');
  field('Motivo', reason);
  if (notes.length) field('Detalles', notes.join(' '));
  field('Emisión', dateFormat.format(new Date(details.createdAt)));

  page.drawLine({ start: { x: margin, y: 67 }, end: { x: width - margin, y: 67 }, thickness: .8, color: line });
  page.drawText('YB Veltrix Solutions', { x: margin, y: 47, size: 9, font: bold, color: ink });
  const link = 'veltrix.bpyerko.workers.dev';
  page.drawText(link, { x: width - margin - regular.widthOfTextAtSize(link, 9), y: 47, size: 9, font: regular, color: secondary });

  return pdf.saveAsBase64();
}
