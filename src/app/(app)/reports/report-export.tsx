"use client";

import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type ExportData = {
  orgName: string;
  ward: string;
  from: string;
  to: string;
  station: string;
  totalAll: number;
  totalPeriod: number;
  stationRows: { station: string; total: number; period: number }[];
  statusRows: { name: string; count: number }[];
  monthlySeries: { month: string; count: number }[];
};

export function ReportExport({ data, queryString }: { data: ExportData; queryString: string }) {
  const [busy, setBusy] = useState(false);

  function downloadPdf() {
    setBusy(true);
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text(data.orgName, 14, 18);
      doc.setFontSize(11);
      doc.text("Ward Membership Statistical Report", 14, 26);
      doc.setFontSize(9);
      doc.text(data.ward, 14, 32);
      doc.text(
        `Period: ${data.from} to ${data.to}  |  Station: ${data.station}  |  Generated: ${new Date().toLocaleString()}`,
        14,
        38
      );

      let y = 46;
      doc.setFontSize(12);
      doc.text(`Total members: ${data.totalAll.toLocaleString()}   |   In period: ${data.totalPeriod.toLocaleString()}`, 14, y);
      y += 8;

      autoTable(doc, {
        startY: y,
        head: [["Polling Station", "Total", "In period", "Share %"]],
        body: data.stationRows.map((r) => [
          r.station,
          r.total.toLocaleString(),
          r.period.toLocaleString(),
          data.totalAll ? ((r.total / data.totalAll) * 100).toFixed(1) : "0",
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [11, 115, 80] },
      });
      const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
      y = finalY + 8;

      autoTable(doc, {
        startY: y,
        head: [["Membership Status", "Count"]],
        body: data.statusRows.map((s) => [s.name.replace(/_/g, " "), s.count.toLocaleString()]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [11, 115, 80] },
      });

      doc.save(`kiamaina-report-${data.from}-to-${data.to}.pdf`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={downloadPdf} disabled={busy} className="btn-primary text-sm">
        {busy ? "Generating…" : "Download PDF"}
      </button>
      <a className="btn-secondary text-sm" href={`/api/export/report?format=csv&${queryString}`}>CSV</a>
      <a className="btn-secondary text-sm" href={`/api/export/report?format=xlsx&${queryString}`}>Excel</a>
    </div>
  );
}
