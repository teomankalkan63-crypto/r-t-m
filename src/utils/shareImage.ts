import type { ReviewIncludedHabit } from '../types';

export interface ReportCardInput {
  title: string;
  dateLabel: string;
  completionRate: number;
  totalCompleted?: number;
  totalScheduled?: number;
  quote?: string;
  headline?: string;
  minimal?: boolean;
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
  maxLines = 2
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
        current = rest.length > 52 ? `${rest.slice(0, 49)}…` : rest;
        break;
      }
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Generates a clean, minimal notebook-styled PNG share card completely client-side.
 * Completed/selected items sit front-and-center in the main body with zero clutter.
 */
export async function renderReportCardPng(input: ReportCardInput): Promise<RenderedReportCard> {
  const width = 1080;
  const habitsToShow = (input.includedHabits ?? []).slice(0, 14);
  const hasQuote = !input.minimal && Boolean(input.quote && input.quote.trim().length > 0);
  const pad = 56;
  const innerPad = 60;

  const headerHeight = 128;
  const heroHeight = 200;
  const itemsHeight = habitsToShow.length > 0 ? 58 + habitsToShow.length * 88 : 0;
  const quoteHeight = hasQuote ? 110 : 0;
  const footerHeight = 40;
  const height = Math.max(480, Math.min(2000, pad * 2 + headerHeight + heroHeight + itemsHeight + quoteHeight + footerHeight));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }

  const rate = Math.max(0, Math.min(100, Math.round(input.completionRate)));
  const accent = rate >= 100 ? '#D97706' : '#1B4332';

  // Warm paper background
  ctx.fillStyle = '#F6F2EA';
  ctx.fillRect(0, 0, width, height);

  // Inner sheet
  ctx.fillStyle = '#FFFDFA';
  ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);
  ctx.strokeStyle = '#DCD5C7';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Top accent line
  ctx.fillStyle = accent;
  ctx.fillRect(pad, pad, width - pad * 2, 8);

  const left = pad + innerPad;
  const right = width - left;
  const innerWidth = right - left;
  let y = pad + 80;

  // Compact header: title + date
  ctx.fillStyle = '#1F1D1A';
  ctx.font = '600 40px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText('Ritim', left, y);

  ctx.fillStyle = '#665F54';
  ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(input.dateLabel, right, y - 4);
  ctx.textAlign = 'left';

  y += 28;
  ctx.strokeStyle = '#EAE4D8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(right, y);
  ctx.stroke();

  // Clean Hero: compact ring + title + completion count
  const ringR = 68;
  const ringCx = left + ringR + 4;
  const ringCy = y + 36 + ringR;

  ctx.strokeStyle = '#E9E3D8';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * rate) / 100);
  ctx.stroke();
  ctx.lineCap = 'butt';

  ctx.fillStyle = '#1F1D1A';
  ctx.font = '600 36px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`%${rate}`, ringCx, ringCy + 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const heroTextX = ringCx + ringR + 44;
  const heroTextW = right - heroTextX;
  const titleText = input.minimal ? input.title : input.headline || input.title;
  ctx.fillStyle = '#1F1D1A';
  ctx.font = '600 38px Georgia, "Times New Roman", serif';
  const titleLines = wrapText(ctx, titleText, heroTextW, 2);
  let ty = titleLines.length > 1 ? ringCy - 20 : ringCy - 4;
  for (const line of titleLines) {
    ctx.fillText(line, heroTextX, ty);
    ty += 46;
  }

  if (
    typeof input.totalCompleted === 'number' &&
    typeof input.totalScheduled === 'number' &&
    input.totalScheduled > 0
  ) {
    const suffix = input.labels?.recordsCompleted || '';
    ctx.fillStyle = rate >= 100 ? '#B45309' : '#1B4332';
    ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      suffix ? `${input.totalCompleted} / ${input.totalScheduled} ${suffix}` : `${input.totalCompleted} / ${input.totalScheduled}`,
      heroTextX,
      ty + 10
    );
  }

  y = ringCy + ringR + 44;

  // MAIN AREA: Completed / Checked habits front and center
  if (habitsToShow.length > 0) {
    ctx.strokeStyle = '#EAE4D8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();

    y += 42;

    for (const h of habitsToShow) {
      const hRate = Math.max(0, Math.min(100, Math.round(h.ratio)));
      const rowBg = hRate >= 100 ? '#FEF8EC' : '#F8F6F1';
      const rowBorder = hRate >= 100 ? '#F3DCA6' : '#E7E1D5';

      // Clean rounded-feel row box
      ctx.fillStyle = rowBg;
      ctx.fillRect(left, y - 34, innerWidth, 72);
      ctx.strokeStyle = rowBorder;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, y - 34, innerWidth, 72);

      // Left completion dot / check accent
      ctx.fillStyle = hRate >= 100 ? '#D97706' : '#1B4332';
      ctx.fillRect(left, y - 34, 6, 72);

      // Title
      ctx.fillStyle = '#1F1D1A';
      ctx.font = '600 27px system-ui, -apple-system, sans-serif';
      const itemTitle = h.title.length > 30 ? `${h.title.slice(0, 28)}…` : h.title;
      ctx.fillText(itemTitle, left + 24, y + 6);

      // Amount / % right aligned
      ctx.fillStyle = hRate >= 100 ? '#B45309' : '#1B4332';
      ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(h.loggedText ? `${h.loggedText} · %${hRate}` : `%${hRate}`, right - 22, y + 6);
      ctx.textAlign = 'left';

      // Subtle progress bar along the bottom edge of the row
      ctx.fillStyle = '#E5DFD2';
      ctx.fillRect(left + 6, y + 32, innerWidth - 6, 6);
      ctx.fillStyle = hRate >= 100 ? '#D97706' : '#1B4332';
      ctx.fillRect(left + 6, y + 32, Math.round(((innerWidth - 6) * hRate) / 100), 6);

      y += 88;
    }
  }

  // Optional soft quote tucked subtly below the main items area (never in minimal celebration mode)
  if (hasQuote && input.quote) {
    y += 12;
    ctx.font = 'italic 26px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#5C564C';
    ctx.textAlign = 'center';
    const quoteLines = wrapText(ctx, `“${input.quote}”`, innerWidth - 40, 2);
    for (const line of quoteLines) {
      ctx.fillText(line, width / 2, y);
      y += 34;
    }
    ctx.textAlign = 'left';
  }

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
