import type { EventRecord, Quote } from '../domain/types';
export async function downloadQuote(e: EventRecord, q: Quote, title = 'Sample quotation') {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  let page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let y = 790;
  function line(text: string, size = 11) {
    if (y < 55) {
      page = pdf.addPage([595, 842]);
      y = 790;
    }
    const safe = text.replace(/[^\x20-\x7E]/g, ' ');
    page.drawText(safe, { x: 44, y, size, font, color: rgb(0.15, 0.15, 0.13) });
    y -= size + 13;
  }
  line("HANDA | ALBERTO'S BANQUET HALL", 17);
  line('PROTOTYPE - SAMPLE ONLY - NOT A BINDING AGREEMENT', 10);
  line(title, 20);
  line(e.name, 15);
  line(`${e.date} | ${e.guests} guests | ${e.venue}`);
  line(`Quote version ${q.version} | Design version ${q.designVersion}`);
  y -= 15;
  q.lines.forEach((l) =>
    line(
      `${l.label}: ${l.quantity} x PHP ${l.unitPrice.toLocaleString()} = PHP ${(l.quantity * l.unitPrice).toLocaleString()}`,
    ),
  );
  y -= 15;
  line(`TOTAL: PHP ${q.total.toLocaleString()}`, 16);
  line('Food, unlisted suppliers and unlisted services are excluded.');
  line('Sample prices require owner validation before real use.');
  line('Demo approvals are not electronic signatures.');
  const bytes = await pdf.save();
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HANDA-${e.id}-v${q.version}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
