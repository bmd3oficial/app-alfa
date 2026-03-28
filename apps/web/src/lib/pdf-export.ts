export type PdfColumn = { header: string; key: string };

export function exportToPDF(options: {
  title: string;
  columns: PdfColumn[];
  rows: Array<Record<string, unknown>>;
  filename?: string; // usado somente como sugestão visual
}): void {
  const { title, columns, rows } = options;

  const style = `
    <style>
      * { box-sizing: border-box; }
      body { font-family: Arial, Helvetica, sans-serif; margin: 16px; color: #111827; }
      h1 { font-size: 18px; margin: 0 0 12px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #e5e7eb; padding: 6px 8px; font-size: 12px; }
      th { background: #f3f4f6; text-align: left; }
      @media print {
        @page { size: A4 landscape; margin: 12mm; }
      }
    </style>
  `;

  const thead = `
    <thead>
      <tr>
        ${columns.map((c) => `<th>${escapeHtml(c.header)}</th>`).join("")}
      </tr>
    </thead>
  `;

  const tbody = `
    <tbody>
      ${rows
        .map((row) => {
          return `
            <tr>
              ${columns
                .map((c) => `<td>${escapeHtml(String(row[c.key] ?? ""))}</td>`)
                .join("")}
            </tr>
          `;
        })
        .join("")}
    </tbody>
  `;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        ${style}
        <title>${escapeHtml(title)}</title>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <table>
          ${thead}
          ${tbody}
        </table>
        <script>
          window.onload = function () { setTimeout(function(){ window.print(); }, 50); };
        </script>
      </body>
    </html>
  `;

  const printWindow = window.open("", "_blank");
  if (!printWindow) return;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}


