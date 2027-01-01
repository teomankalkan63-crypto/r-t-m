import type { ReviewIncludedHabit } from '../types';

export interface ReportCardInput {
  title: string;
  dateLabel: string;
  completionRate: number;
  totalCompleted?: number;
  totalScheduled?: number;
  quote: string;
  headline?: string;
  includedHabits?: ReviewIncludedHabit[];
  labels?: {
    summaryHeading?: string;
    itemsHeading?: string;
    recordsCompleted?: string;
    footer?: string;
  };
}

export interface RenderedReportCard {
  dataUrl: string;
  blob: Blob;
  fileName: string;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest.length > 58 ? `${rest.slice(0, 55)}…` : rest;
        break;
      }
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Generates an editorial notebook-styled PNG report card completely client-side
 * showing exact completion ratio and (optionally) each item and how much was completed.
 */
export async function renderReportCardPng(input: ReportCardInput): Promise<RenderedReportCard> {
  const width = 1080;
  const habitsToShow = (input.includedHabits ?? []).slice(0, 14);
  const baseHeight = 820;
  const habitsHeight = habitsToShow.length > 0 ? 116 + habitsToShow.length * 70 : 0;
  const height = Math.min(2000, baseHeight + habitsHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }

  // Warm paper background
  ctx.fillStyle = '#F6F2EA';
  ctx.fillRect(0, 0, width, height);

  // Inner editorial sheet
  const pad = 64;
  ctx.fillStyle = '#FFFDFA';
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);
  ctx.strokeStyle = '#DCD5C7';
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Forest top accent bar (amber when 100%)
  const rate = Math.max(0, Math.min(100, Math.round(input.completionRate)));
  ctx.fillStyle = rate >= 100 ? '#D97706' : '#1B4332';
  ctx.fillRect(pad, pad, width - pad * 2, 10);

  const left = pad + 64;
  const innerWidth = width - left * 2;
  let y = pad + 88;

  // Brand wordmark
  ctx.fillStyle = '#1F1D1A';
  ctx.font = '600 44px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Ritim', left, y);

  // Period / date on right
  ctx.fillStyle = '#665F54';
  ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(input.dateLabel, width - left, y - 6);
  ctx.textAlign = 'left';

  y += 28;
  ctx.strokeStyle = '#E9E3D8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(width - left, y);
  ctx.stroke();

  y += 58;
  ctx.fillStyle = '#665F54';
  ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(input.title.toUpperCase(), left, y);

  // Progress ring + big completion %
  const ringCx = left + 128;
  const ringCy = y + 175;
  const ringR = 112;

  ctx.strokeStyle = '#E9E3D8';
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rate >= 100 ? '#D97706' : '#1B4332';
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * rate) / 100);
  ctx.stroke();
  ctx.lineCap = 'butt';

  ctx.fillStyle = '#1F1D1A';
  ctx.font = '600 66px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`%${rate}`, ringCx, ringCy);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Right of ring: headline & summary count
  const rightX = left + 300;
  const rightW = width - left - rightX;
  let ry = y + 115;

  const headingText = input.headline || input.labels?.summaryHeading || 'Tamamlanma özeti';
  ctx.fillStyle = '#1F1D1A';
  ctx.font = '500 38px Georgia, "Times New Roman", serif';
  const hlLines = wrapText(ctx, headingText, rightW, 3);
  for (const line of hlLines) {
    ctx.fillText(line, rightX, ry);
    ry += 48;
  }

  if (
    typeof input.totalCompleted === 'number' &&
    typeof input.totalScheduled === 'number' &&
    input.totalScheduled > 0
  ) {
    const suffix = input.labels?.recordsCompleted || 'kayıt tamamlandı';
    ctx.fillStyle = rate >= 100 ? '#B45309' : '#1B4332';
    ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${input.totalCompleted} / ${input.totalScheduled} ${suffix}`, rightX, ry + 12);
  }

  y = ringCy + ringR + 80;

  // Quote block with left rule
  ctx.font = 'italic 34px Georgia, "Times New Roman", serif';
  const quoteLines = wrapText(ctx, `“${input.quote}”`, innerWidth - 44, 4);
  const quoteHeight = Math.max(64, quoteLines.length * 48);

  ctx.fillStyle = rate >= 100 ? '#D97706' : '#1B4332';
  ctx.fillRect(left, y - 34, 6, quoteHeight);

  ctx.fillStyle = '#3B3630';
  let qy = y;
  for (const line of quoteLines) {
    ctx.fillText(line, left + 32, qy);
    qy += 48;
  }

  y = qy + 30;

  // Itemized completion breakdown
  if (habitsToShow.length > 0) {
    ctx.strokeStyle = '#E9E3D8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(width - left, y);
    ctx.stroke();

    y += 46;
    ctx.fillStyle = '#665F54';
    ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(input.labels?.itemsHeading || 'TAMAMLANANLAR', left, y);
    y += 42;

    for (const h of habitsToShow) {
      const hRate = Math.max(0, Math.min(100, Math.round(h.ratio)));
      ctx.fillStyle = '#1F1D1A';
      ctx.font = '500 26px system-ui, -apple-system, sans-serif';
      const title = h.title.length > 32 ? `${h.title.slice(0, 30)}…` : h.title;
      ctx.fillText(title, left, y);

      ctx.fillStyle = hRate >= 100 ? '#B45309' : '#4E483F';
      ctx.font = '600 23px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${h.loggedText} · %${hRate}`, width - left, y);
      ctx.textAlign = 'left';

      // Progress bar
      const barY = y + 14;
      ctx.fillStyle = '#E9E3D8';
      ctx.fillRect(left, barY, innerWidth, 10);
      ctx.fillStyle = hRate >= 100 ? '#D97706' : '#1B4332';
      ctx.fillRect(left, barY, Math.round((innerWidth * hRate) / 100), 10);

      y += 70;
    }
  }

  // Footer
  ctx.fillStyle = '#8C8477';
  ctx.font = '400 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    input.labels?.footer || 'Ritim — Kişisel Alışkanlık Ajandası',
    width / 2,
    height - pad - 34
  );

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('PNG creation failed.'));
    }, 'image/png');
  });

  const safeDate = input.dateLabel.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'rapor';
  return {
    dataUrl,
    blob,
    fileName: `ritim-${safeDate}.png`,
  };
}
