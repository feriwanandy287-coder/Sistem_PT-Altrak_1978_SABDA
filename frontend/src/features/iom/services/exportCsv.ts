export type CsvCell = string | number | null | undefined;

export function downloadCsv(filename: string, rows: CsvCell[][]) {
  const csvContent = rows
    .map((row) => row.map((value) => `"${(value ?? "").toString().replace(/"/g, '""')}"`).join(","))
    .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}