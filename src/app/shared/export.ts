import type { I18n } from '../i18n/i18n.service';
import type { Person } from '../models';

export function pdfLabels(i18n: I18n): PdfLabels {
  return {
    born: i18n.t('export.born'),
    died: i18n.t('export.died'),
    deceased: i18n.t('export.deceased'),
    male: i18n.t('common.male'),
    female: i18n.t('common.female'),
    page: i18n.t('export.page'),
  };
}

export function fileStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Downloads a UTF-8 CSV (with BOM so Excel reads Arabic/Turkish/German correctly). */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): void {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export interface PdfLabels {
  born: string;
  died: string;
  deceased: string;
  male: string;
  female: string;
  page: string;
}

interface PdfRow {
  depth: number;
  name: string;
  details: string;
}

function flattenTree(roots: Person[], labels: PdfLabels): PdfRow[] {
  const rows: PdfRow[] = [];
  const walk = (persons: Person[], depth: number): void => {
    for (const p of persons) {
      const bits: string[] = [];
      if (p.born_date) bits.push(`${labels.born}: ${p.born_date}`);
      if (p.died_date) bits.push(`${labels.died}: ${p.died_date}`);
      if (!p.status || p.died_date) bits.push(labels.deceased);
      bits.push(p.gender === 'f' ? labels.female : labels.male);
      if (p.spouse_name) bits.push(p.spouse_name);
      rows.push({ depth, name: p.name, details: bits.join('  |  ') });
      if (p.children?.length) walk(p.children, depth + 1);
    }
  };
  walk(roots, 0);
  return rows;
}

/**
 * Renders a paginated PDF of the tree using browser canvas text so Arabic
 * shaping and RTL/other-language scripts render accurately.
 */
export async function downloadTreePdf(
  filename: string,
  title: string,
  subtitle: string,
  roots: Person[],
  dir: 'ltr' | 'rtl',
  labels: PdfLabels,
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const rows = flattenTree(roots, labels);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const scale = 2;
  const w = Math.round(pageW * 3.7795 * scale); // ~1587 px
  const h = Math.round(pageH * 3.7795 * scale); // ~2245 px
  const pad = 44;
  const lineH = 23;
  const indentStep = 22;
  const fontFamily = '"Noto Sans", Tahoma, Arial, sans-serif';

  let index = 0;
  let pageNo = 0;
  while (index < rows.length || pageNo === 0) {
    pageNo++;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) break;
    ctx.scale(scale, scale);
    const lw = w / scale;
    const lh = h / scale;
    const rightToLeft = dir === 'rtl';
    ctx.direction = dir;
    ctx.textAlign = rightToLeft ? 'right' : 'left';
    ctx.textBaseline = 'top';

    // Header
    let y = 48;
    ctx.fillStyle = '#1c1917';
    ctx.font = `bold 20px ${fontFamily}`;
    ctx.fillText(title, rightToLeft ? lw - pad : pad, y, lw - 2 * pad);
    y += 28;
    ctx.fillStyle = '#78716c';
    ctx.font = `12px ${fontFamily}`;
    ctx.fillText(subtitle, rightToLeft ? lw - pad : pad, y, lw - 2 * pad);
    y += 22;
    ctx.strokeStyle = '#e7e5e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(lw - pad, y);
    ctx.stroke();
    y += 18;

    // Footer
    ctx.fillStyle = '#a8a29e';
    ctx.font = `11px ${fontFamily}`;
    ctx.fillText(
      `${labels.page} ${pageNo}`,
      rightToLeft ? pad : lw - pad,
      lh - 34,
    );

    const maxY = lh - 60;
    while (index < rows.length && y + lineH * 1.5 < maxY) {
      const row = rows[index++];
      const indent = row.depth * indentStep;
      const x = rightToLeft ? lw - pad - indent : pad + indent;
      const nameX = rightToLeft ? x - 12 : x + 12;
      const maxTextW = lw - pad - indent - 24;

      // Small branch marker
      if (row.depth > 0) {
        ctx.strokeStyle = '#d6d3d1';
        ctx.beginPath();
        ctx.moveTo(rightToLeft ? x + 2 : x - 2, y + 4);
        ctx.lineTo(rightToLeft ? x - 6 : x + 6, y + 4);
        ctx.stroke();
      }
      ctx.fillStyle = row.depth === 0 ? '#0f766e' : '#1c1917';
      ctx.font = `${row.depth === 0 ? 'bold ' : ''}13px ${fontFamily}`;
      ctx.fillText(row.name, nameX, y, maxTextW);
      if (row.details) {
        y += 15;
        ctx.fillStyle = '#78716c';
        ctx.font = `10px ${fontFamily}`;
        ctx.fillText(row.details, nameX, y, maxTextW);
        y += 8;
      }
      y += lineH;
    }

    if (pageNo > 1) pdf.addPage();
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pageW, pageH);
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/** Flattens tree roots into CSV rows with lineage, dates and details. */
export function treeToCsvRows(
  roots: Person[],
): Array<Array<string | number | null | undefined>> {
  const rows: Array<Array<string | number | null | undefined>> = [];
  const walk = (persons: Person[], depth: number, ancestors: string[]): void => {
    for (const p of persons) {
      rows.push([
        depth + 1,
        ancestors.join(' / '),
        p.name,
        p.gender === 'f' ? 'f' : 'm',
        p.status ? '' : 'dead',
        p.born_date ?? '',
        p.died_date ?? '',
        p.spouse_name ?? '',
        p.notes ?? '',
      ]);
      walk(p.children ?? [], depth + 1, [...ancestors, p.name]);
    }
  };
  walk(roots, 0, []);
  return rows;
}
