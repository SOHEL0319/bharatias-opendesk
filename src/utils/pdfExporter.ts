export interface PdfKpiItem {
  label: string;
  value: string;
  tone?: 'indigo' | 'emerald' | 'slate';
}

export interface PdfMetaItem {
  label: string;
  value: string;
}

export type PdfSection =
  | {
      kind: 'paragraph';
      heading?: string;
      paragraphs: string[];
    }
  | {
      kind: 'bullets';
      heading?: string;
      items: Array<{ lead?: string; text: string }>;
    }
  | {
      kind: 'table';
      heading?: string;
      columns: string[];
      rows: string[][];
      columnWidths?: number[];
    }
  | {
      kind: 'callout';
      title: string;
      body: string;
      tone?: 'indigo' | 'emerald' | 'amber' | 'rose';
    }
  | {
      kind: 'notes_box';
      heading?: string;
      subtitle?: string;
      lineCount?: number;
    };

export interface PdfDocumentSpec {
  filename: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  meta?: PdfMetaItem[];
  kpis?: PdfKpiItem[];
  sections: PdfSection[];
}

const A4_PX_W = 1240;
const A4_PX_H = 1754;
const MARGIN_X = 88;
const CONTENT_W = A4_PX_W - MARGIN_X * 2;
const TOP_START_Y = 86;
const BOTTOM_LIMIT_Y = A4_PX_H - 104;

const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function ensurePdfFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\.(html?|txt|json|bharatias|png)$/i, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_');
  const base = cleaned || 'BharatIAS_Document';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function asciiToBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) {
    out[i] = text.charCodeAt(i) & 0xff;
  }
  return out;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  return merged;
}

/**
 * Packages an ordered array of HTMLCanvasElement pages into a valid binary PDF 1.4 Blob.
 * Preserves each canvas's exact orientation (portrait A4 or landscape certificate).
 */
export function buildPdfBlobFromCanvases(canvases: HTMLCanvasElement[]): Blob {
  const pageCount = canvases.length;
  if (pageCount === 0) {
    throw new Error('Cannot generate PDF with 0 pages.');
  }

  // Object allocation:
  // 1 = Catalog, 2 = Pages
  // For each page idx (0..n-1):
  //   pageObj = 3 + idx * 3
  //   contentObj = 4 + idx * 3
  //   imageObj = 5 + idx * 3
  const objects: Array<{ id: number; parts: Uint8Array[] }> = [];
  const pageObjIds: number[] = [];

  for (let i = 0; i < pageCount; i += 1) {
    const pageId = 3 + i * 3;
    const contentId = 4 + i * 3;
    const imageId = 5 + i * 3;
    pageObjIds.push(pageId);

    const canvas = canvases[i];
    const isLandscape = canvas.width > canvas.height;
    const ptW = isLandscape ? 841.89 : 595.28;
    const ptH = Number(((ptW * canvas.height) / Math.max(1, canvas.width)).toFixed(2));
    const jpegBytes = dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.92));

    const contentStream = `q\n${ptW.toFixed(2)} 0 0 ${ptH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = asciiToBytes(contentStream);

    objects.push({
      id: pageId,
      parts: [
        asciiToBytes(
          `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(
            2,
          )}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
        ),
      ],
    });

    objects.push({
      id: contentId,
      parts: [
        asciiToBytes(`${contentId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`),
        contentBytes,
        asciiToBytes(`\nendstream\nendobj\n`),
      ],
    });

    objects.push({
      id: imageId,
      parts: [
        asciiToBytes(
          `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
        ),
        jpegBytes,
        asciiToBytes(`\nendstream\nendobj\n`),
      ],
    });
  }

  const catalogBytes = asciiToBytes(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  const pagesBytes = asciiToBytes(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`,
  );

  const orderedObjects: Array<{ id: number; parts: Uint8Array[] }> = [
    { id: 1, parts: [catalogBytes] },
    { id: 2, parts: [pagesBytes] },
    ...objects.sort((a, b) => a.id - b.id),
  ];

  const header = asciiToBytes('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
  const fileChunks: Uint8Array[] = [header];
  const offsets: number[] = [0];
  let cursor = header.length;

  for (const obj of orderedObjects) {
    offsets.push(cursor);
    for (const part of obj.parts) {
      fileChunks.push(part);
      cursor += part.length;
    }
  }

  const xrefOffset = cursor;
  const xrefLines = [
    `xref\n0 ${orderedObjects.length + 1}\n`,
    '0000000000 65535 f \n',
    ...offsets.slice(1).map((off) => `${String(off).padStart(10, '0')} 00000 n \n`),
  ];
  const trailer = `trailer\n<< /Size ${orderedObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  fileChunks.push(asciiToBytes(xrefLines.join('')));
  fileChunks.push(asciiToBytes(trailer));

  const pdfBytes = concatUint8Arrays(fileChunks);
  const copyBuffer = new Uint8Array(pdfBytes).buffer;
  return new Blob([copyBuffer], { type: 'application/pdf' });
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadCanvasAsPdf(canvas: HTMLCanvasElement, filename: string): void {
  const blob = buildPdfBlobFromCanvases([canvas]);
  triggerBlobDownload(ensurePdfFilename(filename), blob);
}

function loadBrandLogoImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 350);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const clean = text.replace(/\r\n/g, '\n');
  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') {
        lines.push('');
      }
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle single oversized token cleanly
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export async function exportDocumentPdf(spec: PdfDocumentSpec): Promise<void> {
  const pages: HTMLCanvasElement[] = [];
  const logoImg = await loadBrandLogoImage('/ias-opendesk-logo.png');

  const createBlankPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = A4_PX_W;
    canvas.height = A4_PX_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable for PDF generation.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, A4_PX_W, A4_PX_H);

    // Top Royal Indigo Brand Bar
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(0, 0, A4_PX_W, 10);

    return { canvas, ctx };
  };

  let current = createBlankPage();
  pages.push(current.canvas);
  let y = TOP_START_Y;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > BOTTOM_LIMIT_Y) {
      current = createBlankPage();
      pages.push(current.canvas);
      y = TOP_START_Y;

      // Subtle continuation header on page 2+
      const { ctx } = current;
      ctx.font = `700 18px ${FONT_MONO}`;
      ctx.fillStyle = '#4F46E5';
      ctx.fillText('BHARATIAS OPENDESK', MARGIN_X, y);
      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'right';
      const contTitle = spec.title.length > 56 ? `${spec.title.slice(0, 53).trim()}...` : spec.title;
      ctx.fillText(contTitle, A4_PX_W - MARGIN_X, y);
      ctx.textAlign = 'left';
      y += 18;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y);
      ctx.lineTo(A4_PX_W - MARGIN_X, y);
      ctx.stroke();
      y += 32;
    }
  };

  // --- First Page Executive Header ---
  {
    const { ctx } = current;
    const headerStartY = y - 16;
    const logoSize = 52;
    const logoRightGap = 16;

    if (logoImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        MARGIN_X + logoSize / 2,
        headerStartY + logoSize / 2,
        logoSize / 2,
        0,
        Math.PI * 2,
      );
      ctx.clip();
      ctx.drawImage(logoImg, MARGIN_X, headerStartY, logoSize, logoSize);
      ctx.restore();
    }

    const textOffsetX = logoImg ? MARGIN_X + logoSize + logoRightGap : MARGIN_X;
    const brandTextMaxW = CONTENT_W - (textOffsetX - MARGIN_X);
    const eyebrowText = spec.eyebrow || 'BHARATIAS OPENDESK · ACADEMIC BRIEF';
    const eyebrowFont = `800 18px ${FONT_MONO}`;
    const eyebrowLines = wrapTextLines(ctx, eyebrowText, brandTextMaxW, eyebrowFont);

    let brandY = headerStartY + 20;
    ctx.font = eyebrowFont;
    ctx.fillStyle = '#4F46E5';
    for (const eLine of eyebrowLines) {
      ctx.fillText(eLine, textOffsetX, brandY);
      brandY += 24;
    }

    brandY += 2;
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillStyle = '#64748B';
    ctx.fillText('M.R.S. — Minds Reimagining Society', textOffsetX, brandY);

    y = Math.max(headerStartY + logoSize, brandY) + 38;

    // Document Title
    const titleFont = `800 36px ${FONT_SANS}`;
    const titleLines = wrapTextLines(ctx, spec.title, CONTENT_W, titleFont);
    ctx.font = titleFont;
    ctx.fillStyle = '#0F172A';
    for (const line of titleLines) {
      ensureSpace(50);
      current.ctx.font = titleFont;
      current.ctx.fillStyle = '#0F172A';
      current.ctx.fillText(line, MARGIN_X, y);
      y += 48;
    }

    if (spec.subtitle) {
      y += 2;
      const subFont = `500 21px ${FONT_SANS}`;
      const subLines = wrapTextLines(ctx, spec.subtitle, CONTENT_W, subFont);
      ctx.font = subFont;
      ctx.fillStyle = '#475569';
      for (const line of subLines) {
        ensureSpace(32);
        current.ctx.font = subFont;
        current.ctx.fillStyle = '#475569';
        current.ctx.fillText(line, MARGIN_X, y);
        y += 30;
      }
    }

    // Zero-Overlap Responsive Metadata Card (2-col for short items, full-width wrapped for long/URLs)
    if (spec.meta && spec.meta.length > 0) {
      y += 10;
      const padX = 22;
      const padTop = 20;
      const padBottom = 18;
      const colGap = 28;
      const fullW = CONTENT_W - padX * 2;
      const halfColW = (fullW - colGap) / 2;
      const labelFont = `700 17px ${FONT_SANS}`;
      const valueFont = `600 18px ${FONT_SANS}`;
      const metaLineH = 26;
      const rowGap = 12;

      type PlannedMetaCell = {
        labelStr: string;
        labelW: number;
        valueLines: string[];
        valueStartsBelowLabel: boolean;
        xOffset: number;
      };
      type PlannedMetaRow = {
        cells: PlannedMetaCell[];
        height: number;
      };

      const isLongMetaItem = (m: PdfMetaItem): boolean => {
        const labelStr = `${m.label}: `;
        ctx.font = labelFont;
        const lw = ctx.measureText(labelStr).width;
        ctx.font = valueFont;
        const vw = ctx.measureText(m.value).width;
        return (
          /url|link/i.test(m.label) ||
          /^https?:\/\//i.test(m.value.trim()) ||
          lw + vw > halfColW - 8
        );
      };

      const planCell = (m: PdfMetaItem, maxCellW: number, xOffset: number): PlannedMetaCell => {
        const labelStr = `${m.label}: `;
        ctx.font = labelFont;
        const labelW = ctx.measureText(labelStr).width;
        const inlineAvailW = maxCellW - labelW;
        const isUrlVal = /^https?:\/\//i.test(m.value.trim()) || /url|link/i.test(m.label);
        ctx.font = valueFont;
        const singleLineW = ctx.measureText(m.value).width;

        const valueStartsBelowLabel =
          inlineAvailW < 140 || (isUrlVal && singleLineW > inlineAvailW);
        const wrapMaxW = valueStartsBelowLabel ? maxCellW : inlineAvailW;
        const valueLines = wrapTextLines(ctx, m.value, wrapMaxW, valueFont);
        return { labelStr, labelW, valueLines, valueStartsBelowLabel, xOffset };
      };

      const plannedRows: PlannedMetaRow[] = [];
      let i = 0;
      while (i < spec.meta.length) {
        const item = spec.meta[i];
        const nextItem = spec.meta[i + 1];
        if (!isLongMetaItem(item) && nextItem && !isLongMetaItem(nextItem)) {
          const leftCell = planCell(item, halfColW, padX);
          const rightCell = planCell(nextItem, halfColW, padX + halfColW + colGap);
          const leftLinesTotal =
            leftCell.valueLines.length + (leftCell.valueStartsBelowLabel ? 1 : 0);
          const rightLinesTotal =
            rightCell.valueLines.length + (rightCell.valueStartsBelowLabel ? 1 : 0);
          const maxLines = Math.max(1, leftLinesTotal, rightLinesTotal);
          plannedRows.push({
            cells: [leftCell, rightCell],
            height: maxLines * metaLineH + rowGap,
          });
          i += 2;
        } else {
          const fullCell = planCell(item, fullW, padX);
          const totalLines =
            fullCell.valueLines.length + (fullCell.valueStartsBelowLabel ? 1 : 0);
          plannedRows.push({
            cells: [fullCell],
            height: Math.max(1, totalLines) * metaLineH + rowGap,
          });
          i += 1;
        }
      }

      const contentRowsH = plannedRows.reduce((sum, r) => sum + r.height, 0);
      const boxH = padTop + Math.max(0, contentRowsH - rowGap) + padBottom;
      ensureSpace(boxH + 22);

      const boxCtx = current.ctx;
      drawRoundedRectPath(boxCtx, MARGIN_X, y, CONTENT_W, boxH, 12);
      boxCtx.fillStyle = '#F8FAFC';
      boxCtx.fill();
      boxCtx.strokeStyle = '#E2E8F0';
      boxCtx.lineWidth = 1.5;
      boxCtx.stroke();

      let rowBaselineY = y + padTop + 18;
      for (const row of plannedRows) {
        for (const cell of row.cells) {
          const mx = MARGIN_X + cell.xOffset;
          boxCtx.font = labelFont;
          boxCtx.fillStyle = '#475569';
          boxCtx.fillText(cell.labelStr, mx, rowBaselineY);

          boxCtx.font = valueFont;
          boxCtx.fillStyle = '#0F172A';
          if (cell.valueStartsBelowLabel) {
            let vy = rowBaselineY + metaLineH;
            for (const vLine of cell.valueLines) {
              boxCtx.fillText(vLine, mx, vy);
              vy += metaLineH;
            }
          } else {
            cell.valueLines.forEach((vLine, lineIdx) => {
              const vx = lineIdx === 0 ? mx + cell.labelW : mx;
              boxCtx.fillText(vLine, vx, rowBaselineY + lineIdx * metaLineH);
            });
          }
        }
        rowBaselineY += row.height;
      }

      y += boxH + 24;
    } else {
      y += 12;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X, y);
      ctx.lineTo(A4_PX_W - MARGIN_X, y);
      ctx.stroke();
      y += 28;
    }

    // Optional KPI Cards Strip
    if (spec.kpis && spec.kpis.length > 0) {
      const kpis = spec.kpis.slice(0, 4);
      const gap = 14;
      const cardW = (CONTENT_W - gap * (kpis.length - 1)) / kpis.length;
      const cardH = 92;
      ensureSpace(cardH + 16);

      kpis.forEach((kpi, idx) => {
        const kx = MARGIN_X + idx * (cardW + gap);
        drawRoundedRectPath(current.ctx, kx, y, cardW, cardH, 12);
        current.ctx.fillStyle = '#F8FAFC';
        current.ctx.fill();
        current.ctx.strokeStyle = '#E2E8F0';
        current.ctx.lineWidth = 1.5;
        current.ctx.stroke();

        current.ctx.font = `700 14px ${FONT_MONO}`;
        current.ctx.fillStyle = '#64748B';
        current.ctx.fillText(kpi.label.toUpperCase(), kx + 18, y + 32);

        current.ctx.font = `800 26px ${FONT_SANS}`;
        current.ctx.fillStyle =
          kpi.tone === 'indigo' ? '#4F46E5' : kpi.tone === 'emerald' ? '#059669' : '#0F172A';
        current.ctx.fillText(kpi.value, kx + 18, y + 68);
      });
      y += cardH + 24;
    }
  }

  const drawSectionHeading = (title: string) => {
    ensureSpace(64);
    const { ctx } = current;
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(MARGIN_X, y - 20, 5, 24);
    ctx.font = `800 23px ${FONT_SANS}`;
    ctx.fillStyle = '#0F172A';
    ctx.fillText(title, MARGIN_X + 18, y);
    y += 34;
  };

  // --- Body Sections (22px body with ~1.55x line-height for phone & print legibility) ---
  for (const section of spec.sections) {
    if (section.kind === 'paragraph') {
      if (section.heading) drawSectionHeading(section.heading);
      const bodyFont = `400 22px ${FONT_SANS}`;
      const lineStep = 34; // 1.545x line-height
      for (const para of section.paragraphs) {
        const lines = wrapTextLines(current.ctx, para, CONTENT_W, bodyFont);
        for (const line of lines) {
          ensureSpace(lineStep + 6);
          current.ctx.font = bodyFont;
          current.ctx.fillStyle = '#1E293B';
          current.ctx.fillText(line, MARGIN_X, y);
          y += lineStep;
        }
        y += 12;
      }
      y += 12;
      continue;
    }

    if (section.kind === 'bullets') {
      if (section.heading) drawSectionHeading(section.heading);
      const bodyFont = `400 22px ${FONT_SANS}`;
      const leadFont = `700 22px ${FONT_SANS}`;
      const lineStep = 34; // 1.545x line-height
      for (const item of section.items) {
        const fullText = item.lead ? `${item.lead}: ${item.text}` : item.text;
        const lines = wrapTextLines(current.ctx, fullText, CONTENT_W - 44, bodyFont);
        ensureSpace(Math.min(lines.length, 2) * lineStep + 12);

        lines.forEach((line, lIdx) => {
          ensureSpace(lineStep + 4);
          if (lIdx === 0) {
            current.ctx.font = leadFont;
            current.ctx.fillStyle = '#4F46E5';
            current.ctx.fillText('•', MARGIN_X + 4, y);
          }
          if (lIdx === 0 && item.lead && line.startsWith(`${item.lead}:`)) {
            const leadPart = `${item.lead}: `;
            const restPart = line.slice(leadPart.length);
            current.ctx.font = leadFont;
            current.ctx.fillStyle = '#0F172A';
            current.ctx.fillText(leadPart, MARGIN_X + 28, y);
            const lw = current.ctx.measureText(leadPart).width;
            current.ctx.font = bodyFont;
            current.ctx.fillStyle = '#334155';
            current.ctx.fillText(restPart, MARGIN_X + 28 + lw, y);
          } else {
            current.ctx.font = bodyFont;
            current.ctx.fillStyle = '#334155';
            current.ctx.fillText(line, MARGIN_X + 28, y);
          }
          y += lineStep;
        });
        y += 10;
      }
      y += 14;
      continue;
    }

    if (section.kind === 'callout') {
      const palette =
        section.tone === 'emerald'
          ? { bg: '#ECFDF5', bar: '#059669', title: '#065F46' }
          : section.tone === 'amber'
            ? { bg: '#FFFBEB', bar: '#D97706', title: '#92400E' }
            : section.tone === 'rose'
              ? { bg: '#FFF1F2', bar: '#E11D48', title: '#9F1239' }
              : { bg: '#EEF2FF', bar: '#4F46E5', title: '#3730A3' };

      const calloutFont = `400 21px ${FONT_SANS}`;
      const lineStep = 32; // ~1.52x line-height
      const lines = wrapTextLines(current.ctx, section.body, CONTENT_W - 48, calloutFont);
      const boxH = 66 + lines.length * lineStep;
      const maxUsablePageH = BOTTOM_LIMIT_Y - (TOP_START_Y + 56);

      if (boxH <= maxUsablePageH) {
        ensureSpace(boxH + 20);
        const { ctx } = current;
        drawRoundedRectPath(ctx, MARGIN_X, y, CONTENT_W, boxH, 12);
        ctx.fillStyle = palette.bg;
        ctx.fill();
        ctx.fillStyle = palette.bar;
        ctx.fillRect(MARGIN_X, y, 6, boxH);

        ctx.font = `800 20px ${FONT_SANS}`;
        ctx.fillStyle = palette.title;
        ctx.fillText(section.title, MARGIN_X + 24, y + 36);

        let cy = y + 68;
        ctx.font = calloutFont;
        ctx.fillStyle = '#0F172A';
        for (const line of lines) {
          ctx.fillText(line, MARGIN_X + 24, cy);
          cy += lineStep;
        }
        y += boxH + 22;
      } else {
        // Chunk tall callouts cleanly across pages so nothing clips past the footer
        let lineCursor = 0;
        let partIndex = 0;
        while (lineCursor < lines.length) {
          ensureSpace(150);
          const availH = BOTTOM_LIMIT_Y - y - 24;
          const headerPad = partIndex === 0 ? 68 : 48;
          const maxChunkLines = Math.max(2, Math.floor((availH - headerPad) / lineStep));
          const chunk = lines.slice(lineCursor, lineCursor + maxChunkLines);
          const chunkH = headerPad + chunk.length * lineStep + 14;

          const { ctx } = current;
          drawRoundedRectPath(ctx, MARGIN_X, y, CONTENT_W, chunkH, 12);
          ctx.fillStyle = palette.bg;
          ctx.fill();
          ctx.fillStyle = palette.bar;
          ctx.fillRect(MARGIN_X, y, 6, chunkH);

          let cy = y + 36;
          if (partIndex === 0) {
            ctx.font = `800 20px ${FONT_SANS}`;
            ctx.fillStyle = palette.title;
            ctx.fillText(section.title, MARGIN_X + 24, cy);
            cy += 32;
          } else {
            ctx.font = `700 17px ${FONT_MONO}`;
            ctx.fillStyle = palette.title;
            ctx.fillText(`${section.title} (cont.)`, MARGIN_X + 24, cy);
            cy += 24;
          }

          ctx.font = calloutFont;
          ctx.fillStyle = '#0F172A';
          for (const line of chunk) {
            ctx.fillText(line, MARGIN_X + 24, cy);
            cy += lineStep;
          }
          y += chunkH + 18;
          lineCursor += chunk.length;
          partIndex += 1;
        }
      }
      continue;
    }

    if (section.kind === 'notes_box') {
      const linesCount = Math.max(3, Math.min(8, section.lineCount ?? 5));
      const rowStep = 44;
      const boxH = (section.subtitle ? 58 : 30) + linesCount * rowStep + 18;
      ensureSpace(boxH + 54);
      drawSectionHeading(section.heading || 'My Offline Notes');

      const { ctx } = current;
      drawRoundedRectPath(ctx, MARGIN_X, y, CONTENT_W, boxH, 12);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      let lineY = y + 26;
      if (section.subtitle) {
        ctx.font = `500 17px ${FONT_SANS}`;
        ctx.fillStyle = '#64748B';
        ctx.fillText(section.subtitle, MARGIN_X + 22, lineY);
        lineY += 32;
      }

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.25;
      for (let ln = 0; ln < linesCount; ln += 1) {
        const ruleY = lineY + ln * rowStep + 18;
        ctx.beginPath();
        ctx.moveTo(MARGIN_X + 22, ruleY);
        ctx.lineTo(MARGIN_X + CONTENT_W - 22, ruleY);
        ctx.stroke();
      }

      y += boxH + 22;
      continue;
    }

    if (section.kind === 'table') {
      if (section.heading) drawSectionHeading(section.heading);
      const colCount = Math.max(1, section.columns.length);
      const rawWeights =
        section.columnWidths && section.columnWidths.length === colCount
          ? section.columnWidths
          : new Array<number>(colCount).fill(1);
      const sumW = rawWeights.reduce((acc, v) => acc + v, 0);
      const colPxWidths = rawWeights.map((w) => (CONTENT_W * w) / Math.max(0.01, sumW));

      const drawTableHeader = () => {
        ensureSpace(46);
        const { ctx } = current;
        ctx.fillStyle = '#EEF2FF';
        ctx.fillRect(MARGIN_X, y, CONTENT_W, 42);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.strokeRect(MARGIN_X, y, CONTENT_W, 42);

        let cx = MARGIN_X;
        ctx.font = `800 16px ${FONT_SANS}`;
        ctx.fillStyle = '#3730A3';
        section.columns.forEach((col, cIdx) => {
          ctx.fillText(col, cx + 12, y + 27);
          cx += colPxWidths[cIdx];
        });
        y += 42;
      };

      drawTableHeader();

      section.rows.forEach((row, rIdx) => {
        const cellLines = row.map((cell, cIdx) =>
          wrapTextLines(current.ctx, cell ?? '', colPxWidths[cIdx] - 24, `400 17px ${FONT_SANS}`),
        );
        const maxLines = Math.max(1, ...cellLines.map((cl) => cl.length));
        const rowH = 18 + maxLines * 24;

        if (y + rowH > BOTTOM_LIMIT_Y) {
          ensureSpace(rowH + 46);
          drawTableHeader();
        }

        const { ctx } = current;
        ctx.fillStyle = rIdx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.strokeRect(MARGIN_X, y, CONTENT_W, rowH);

        let cx = MARGIN_X;
        cellLines.forEach((lines, cIdx) => {
          let ly = y + 26;
          ctx.font = cIdx === 0 ? `600 17px ${FONT_SANS}` : `400 17px ${FONT_SANS}`;
          ctx.fillStyle = '#0F172A';
          for (const line of lines) {
            ctx.fillText(line, cx + 12, ly);
            ly += 24;
          }
          cx += colPxWidths[cIdx];
        });

        y += rowH;
      });
      y += 22;
    }
  }

  // --- Draw Page Footers ---
  const totalPages = pages.length;
  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const footerY = A4_PX_H - 48;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, footerY - 22);
    ctx.lineTo(A4_PX_W - MARGIN_X, footerY - 22);
    ctx.stroke();

    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'left';
    ctx.fillText('BharatIAS OpenDesk · M.R.S. — Minds Reimagining Society', MARGIN_X, footerY);

    ctx.textAlign = 'right';
    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillText(`Page ${idx + 1} of ${totalPages}`, A4_PX_W - MARGIN_X, footerY);
    ctx.textAlign = 'left';
  });

  const pdfBlob = buildPdfBlobFromCanvases(pages);
  triggerBlobDownload(ensurePdfFilename(spec.filename), pdfBlob);
}
