import type { EventRecord } from '../domain/types';
import { dateLabel } from '../domain/engine';
import { drawMiniPlan } from '../components/MiniPlan';

export async function invitationImage(event: EventRecord): Promise<Blob> {
  if (!event.submissionReference)
    throw Error('Submit the brief before downloading its invitation.');
  await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 1500))]);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1700;
  const context = canvas.getContext('2d');
  if (!context) throw Error('This browser cannot create the invitation image.');
  const g: CanvasRenderingContext2D = context;
  g.fillStyle = '#dce2d9';
  g.fillRect(0, 0, 1200, 1700);
  g.fillStyle = '#f4f1e8';
  g.fillRect(70, 70, 1060, 1490);
  g.strokeStyle = '#9aa57e';
  g.lineWidth = 2;
  g.strokeRect(70, 70, 1060, 1490);
  const logo = new Image();
  logo.src = new URL('./images/albertos-logo.png', document.baseURI).href;
  try {
    await Promise.race([logo.decode(), new Promise((resolve) => setTimeout(resolve, 1500))]);
    g.drawImage(logo, 535, 105, 130, 130);
  } catch {
    /* The event details remain available if the logo cannot load. */
  }
  g.fillStyle = '#232520';
  g.textAlign = 'center';
  g.font = '500 20px "DM Sans",sans-serif';
  g.fillText(event.type.toUpperCase(), 600, 285);
  function text(value: string, y: number, font: string, maxWidth = 980, lineHeight = 58) {
    g.font = font;
    const words = value.split(/\s+/),
      rows: string[] = [];
    let row = '';
    for (const word of words) {
      const candidate = row ? `${row} ${word}` : word;
      if (row && g.measureText(candidate).width > maxWidth) {
        rows.push(row);
        row = word;
      } else row = candidate;
    }
    if (row) rows.push(row);
    for (const line of rows.slice(0, 3)) {
      g.fillText(line, 600, y, maxWidth);
      y += lineHeight;
    }
    return y;
  }
  let y = text(event.name, 360, '400 68px "Cormorant Garamond",Georgia,serif');
  y = text(
    `${dateLabel(event.date)} · ${event.guests} guests`,
    y + 10,
    '400 26px "DM Sans",sans-serif',
    980,
    38,
  );
  const colours = event.palette ?? [];
  colours.forEach((colour, index) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(600 + (index - (colours.length - 1) / 2) * 42, y + 12, 14, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#737e61';
    g.stroke();
  });
  g.fillStyle = '#232520';
  y = text(event.motif, y + 72, '400 30px "Cormorant Garamond",Georgia,serif', 980, 36);
  const plan = document.createElement('canvas');
  plan.width = 960;
  plan.height = 640;
  drawMiniPlan(plan, event);
  g.drawImage(plan, 120, Math.max(590, y + 20), 960, 640);
  g.strokeStyle = '#9aa57e';
  g.beginPath();
  g.moveTo(70, 1350);
  g.lineTo(600, 1490);
  g.lineTo(1130, 1350);
  g.stroke();
  g.fillStyle = '#c9a46a';
  g.beginPath();
  g.arc(600, 1460, 43, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#232520';
  g.font = '400 48px "Cormorant Garamond",Georgia,serif';
  g.fillText('A', 600, 1475);
  g.font = '500 20px "DM Sans",sans-serif';
  g.fillText(event.submissionReference, 600, 1605);
  g.font = '400 18px "DM Sans",sans-serif';
  g.fillText('Event request · Subject to venue confirmation.', 600, 1645);
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error('The invitation image cannot save. Try again.')),
      'image/png',
    ),
  );
}
export async function downloadInvitation(event: EventRecord) {
  const blob = await invitationImage(event),
    url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  link.download = `HANDA-${event.submissionReference}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
