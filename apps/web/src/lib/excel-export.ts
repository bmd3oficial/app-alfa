import * as XLSX from 'xlsx';

interface ExportColumn {
  header: string;
  key: string;
}

interface ExportOptions {
  title: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  filename?: string;
}

/**
 * Export data to Excel file
 * @param options Export configuration
 */
export function exportToExcel({ title, columns, rows, filename }: ExportOptions) {
  try {
    // Create worksheet data
    const wsData: any[][] = [];

    // Add title row (optional, can be styled later)
    // wsData.push([title]);
    // wsData.push([]); // Empty row

    // Add header row
    const headers = columns.map(col => col.header);
    wsData.push(headers);

    // Add data rows
    rows.forEach(row => {
      const rowData = columns.map(col => {
        const value = row[col.key];
        // Handle null/undefined values
        if (value === null || value === undefined) {
          return '';
        }
        return value;
      });
      wsData.push(rowData);
    });

    // Create worksheet
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Set column widths (auto-size based on content)
    const colWidths = columns.map((col, idx) => {
      // Find max width for this column
      let maxWidth = col.header.length;
      rows.forEach(row => {
        const value = String(row[col.key] || '');
        if (value.length > maxWidth) {
          maxWidth = value.length;
        }
      });
      return { wch: Math.min(maxWidth + 2, 50) }; // Add padding, max 50 chars
    });
    ws['!cols'] = colWidths;

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, title);

    // Generate filename
    const exportFilename = filename || `${title.toLowerCase().replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;

    // Write file
    XLSX.writeFile(wb, exportFilename);

    return true;
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw error;
  }
}
