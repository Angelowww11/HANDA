import {
  materialList,
  itemById,
  hasChairs,
  chairDescription,
  placementSeats,
  withTableNumbers,
} from '../domain/catalog';
import { roomZones } from '../domain/geometry';
import { paintFurniture } from '../components/furniture-art';
import type { EventRecord, Quote } from '../domain/types';
export async function downloadQuote(e: EventRecord, q: Quote, title = 'Sample quotation') {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  let page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let y = 790;
  function line(text: string, size = 11) {
    const words = text.replace(/[^\x20-\x7E]/g, ' ').split(/\s+/);
    const rows: string[] = [];
    let row = '';
    for (const word of words) {
      const candidate = row ? row + ' ' + word : word;
      if (row && font.widthOfTextAtSize(candidate, size) > 507) {
        rows.push(row);
        row = word;
      } else row = candidate;
    }
    rows.push(row);
    for (const content of rows) {
      if (y < 55) {
        page = pdf.addPage([595, 842]);
        y = 790;
      }
      page.drawText(content, { x: 44, y, size, font, color: rgb(0.15, 0.15, 0.13) });
      y -= size + 5;
    }
    y -= 8;
  }
  line("HANDA | ALBERTO'S BANQUET HALL", 17);
  line('PROTOTYPE - SAMPLE ONLY - NOT A BINDING AGREEMENT', 10);
  line(title, 20);
  const brief = q.brief ?? e;
  line(brief.name, 15);
  line(`${brief.date} | ${brief.guests} guests | ${brief.venue}`);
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
  const snapshot =
    q.snapshot ??
    [e.baseline, e.agreement].find(
      (a) => a?.quote.version === q.version && a.design.version === q.designVersion,
    )?.design;
  if (snapshot) {
    const numbered = withTableNumbers(snapshot.placements);
    page = pdf.addPage([595, 842]);
    y = 790;
    line('Measured design sheet', 20);
    line('Accepted scope reference | Design V' + snapshot.version + ' | Quote V' + q.version);
    line('Room ' + snapshot.width + ' m x ' + snapshot.height + ' m | top view');
    const canvas = document.createElement('canvas'),
      unit = Math.min(1300 / snapshot.width, 900 / snapshot.height);
    canvas.width = Math.ceil(snapshot.width * unit);
    canvas.height = Math.ceil(snapshot.height * unit);
    const g = canvas.getContext('2d');
    if (g) {
      g.fillStyle = '#fbfaf0';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.scale(unit, unit);
      for (const z of roomZones(snapshot.width, snapshot.height, snapshot.zones)) {
        g.fillStyle = '#dedfce';
        g.fillRect(z.x, z.y, z.width, z.height);
      }
      for (const p of numbered) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate((p.rotation * Math.PI) / 180);
        paintFurniture(g, p);
        g.restore();
      }
      const drawing = await pdf.embedPng(canvas.toDataURL('image/png'));
      const scale = Math.min(505 / canvas.width, 280 / canvas.height),
        h = canvas.height * scale;
      page.drawImage(drawing, { x: 44, y: y - h, width: canvas.width * scale, height: h });
      y -= h + 25;
    }
    line('Material quantities', 15);
    for (const [name, n] of materialList(snapshot.placements)) line(n + ' x ' + name, 10);
    line('Placement schedule (metres from upper left)', 14);
    for (const p of numbered)
      line(
        (p.tableNumber !== undefined ? 'Table ' + p.tableNumber + ' | ' : '') +
          itemById(p.itemId).name +
          ' | ' +
          (p.customColor ? 'Custom ' + p.customColor : (p.finish ?? 'Standard')) +
          (hasChairs(p.itemId) ? ' / ' + placementSeats(p) + ' x ' + chairDescription(p) : '') +
          ' | X ' +
          p.x.toFixed(2) +
          ' / Y ' +
          p.y.toFixed(2) +
          ' | ' +
          p.rotation +
          ' deg',
        10,
      );
  } else line('This earlier quotation has no saved design sheet.');
  line('Changes need owner approval and customer acceptance of the same version.', 10);
  line('Accepted credits and charges adjust the remaining balance. Receipts stay separate.', 10);
  const bytes = await pdf.save();
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `HANDA-${e.id}-v${q.version}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
