/**
 * Minimal, zero-dependency valid PDF-1.4 summary sheet generator.
 * Used as a fallback when a paper entry does not carry an uploaded binary PDF
 * or direct external PDF URL, so users always receive a real downloadable .pdf file.
 */

function escapePdfText(value: string): string {
  // Replace non-ASCII glyphs with safe ASCII equivalents for Helvetica Type1 encoding.
  const ascii = value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "*")
    .replace(/[^\x20-\x7E]/g, " ");
  return ascii.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxChars) {
        current += ` ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export function generateSummaryPdfBuffer(paper: {
  title: string;
  authors: string;
  category: string;
  year: number;
  venue: string;
  summary: string;
  tags: string[];
  arxivId?: string;
  sourceUrl?: string;
  pdfUrl?: string;
}): Buffer {
  const ops: string[] = [];
  let y = 780;

  const drawLine = (text: string, font: "F1" | "F2", size: number, gap: number, color = "0.1 0.14 0.2") => {
    if (y < 60) return;
    ops.push(`${color} rg`);
    ops.push(`BT /${font} ${size} Tf 54 ${y} Td (${escapePdfText(text)}) Tj ET`);
    y -= gap;
  };

  drawLine("NEYTR ACADEMY  |  RESEARCH PAPER BRIEF", "F2", 10, 26, "0.07 0.47 0.24");
  for (const line of wrapText(paper.title, 58)) {
    drawLine(line, "F2", 18, 24, "0.09 0.15 0.21");
  }
  y -= 4;

  drawLine(`Category: ${paper.category}   |   Year: ${paper.year}   |   Venue: ${paper.venue || "Preprint"}`, "F1", 10, 16, "0.32 0.39 0.46");
  for (const line of wrapText(`Authors: ${paper.authors}`, 84)) {
    drawLine(line, "F1", 10, 15, "0.2 0.27 0.34");
  }
  if (paper.tags.length > 0) {
    drawLine(`Tags: ${paper.tags.join(", ")}`, "F1", 9, 14, "0.32 0.39 0.46");
  }
  y -= 8;

  ops.push("0.82 0.87 0.9 RG 0.8 w 54 " + y + " m 558 " + y + " l S");
  y -= 24;

  drawLine("ABSTRACT / SUMMARY", "F2", 11, 20, "0.07 0.47 0.24");
  for (const line of wrapText(paper.summary, 86)) {
    drawLine(line, "F1", 11, 16, "0.12 0.17 0.23");
  }

  if (paper.arxivId || paper.sourceUrl || paper.pdfUrl) {
    y -= 14;
    drawLine("REFERENCES & LINKS", "F2", 11, 18, "0.07 0.47 0.24");
    if (paper.arxivId) drawLine(`arXiv ID: ${paper.arxivId}`, "F1", 10, 15);
    if (paper.sourceUrl) drawLine(`Source: ${paper.sourceUrl}`, "F1", 9, 14, "0.07 0.47 0.24");
    if (paper.pdfUrl) drawLine(`PDF: ${paper.pdfUrl}`, "F1", 9, 14, "0.07 0.47 0.24");
  }

  const stream = ops.join("\n");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${Buffer.byteLength(stream, "ascii")} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let body = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, "ascii"));
    body += obj;
  }
  const xrefStart = Buffer.byteLength(body, "ascii");
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    body += `${String(offsets[i] ?? 0).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(body, "ascii");
}
