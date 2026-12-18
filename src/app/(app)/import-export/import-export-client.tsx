"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { importMembers, type ImportResult } from "@/lib/actions/import";
import { KENYA_COUNTIES, POLLING_STATIONS } from "@/lib/geo";

type ParsedRow = {
  fullName: string; phone: string; idNumber: string; county: string;
  constituency: string; ward: string; pollingStation: string; status: string;
};

const EXPECTED_HEADERS = ["fullName", "phone", "idNumber", "county", "constituency", "ward"];

export function ImportExportClient({ canExport }: { canExport: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, setPending] = useState(false);

  function handleFile(file: File) {
    setParseError(null);
    setResult(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        let raw: Record<string, string>[] = [];
        if (file.name.toLowerCase().endsWith(".csv")) {
          const parsed = Papa.parse<Record<string, string>>(String(data), { header: true, skipEmptyLines: true });
          raw = parsed.data;
        } else {
          const wb = XLSX.read(data, { type: "binary" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          raw = XLSX.utils.sheet_to_json(ws, { defval: "" });
        }
        const normalized = raw.map((r) => {
          const get = (...keys: string[]) => {
            for (const k of keys) {
              const key = Object.keys(r).find((rk) => rk.toLowerCase().replace(/[\s_]/g, "") === k.toLowerCase());
              if (key) return String(r[key] ?? "").trim();
            }
            return "";
          };
          return {
            fullName: get("fullname", "name", "full name"),
            phone: get("phone", "phone number", "msisdn", "mobile"),
            idNumber: get("idnumber", "id number", "nationalid", "id"),
            county: get("county"),
            constituency: get("constituency"),
            ward: get("ward"),
            pollingStation: get("pollingstation", "polling station", "station", "centre", "center"),
            status: (get("status") || "ACTIVE").toUpperCase() === "INACTIVE" ? "INACTIVE" : "ACTIVE",
          };
        }).filter((r) => r.fullName || r.phone);
        setRows(normalized);
      } catch (err) {
        setParseError("Could not parse file. Use CSV or Excel (.xlsx) with headers: " + EXPECTED_HEADERS.join(", "));
      }
    };
    if (file.name.toLowerCase().endsWith(".csv")) reader.readAsText(file);
    else reader.readAsBinaryString(file);
  }

  async function runImport() {
    setPending(true);
    setResult(null);
    const res = await importMembers(rows);
    setPending(false);
    setResult(res);
    if (res.ok) setRows([]);
  }

  const invalidCount = rows.filter(
    (r) => !r.fullName || r.fullName.length < 3 || !KENYA_COUNTIES.some((c) => c.toLowerCase() === r.county.toLowerCase())
  ).length;

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Import */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">Import Members</h2>
        <p className="text-sm text-slate-500">
          Upload a CSV or Excel file with columns:{" "}
          <code className="text-xs bg-slate-100 px-1 rounded">fullName, phone, idNumber, county, constituency, ward, pollingStation</code>.
          Rows are validated and duplicates skipped before import.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-emerald-700 file:text-white file:font-medium hover:file:bg-emerald-800"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        {parseError && <p className="text-sm text-red-600">{parseError}</p>}

        {rows.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">
              <strong>{rows.length}</strong> rows parsed from <strong>{fileName}</strong>
              {invalidCount > 0 && <span className="text-amber-700"> · {invalidCount} may be invalid (check names/counties)</span>}
            </p>
            <div className="max-h-56 overflow-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="th !py-2">#</th><th className="th !py-2">Name</th><th className="th !py-2">Phone</th><th className="th !py-2">Station</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 50).map((r, i) => (
                    <tr key={i}>
                      <td className="td !py-1.5 !text-slate-400">{i + 1}</td>
                      <td className="td !py-1.5">{r.fullName}</td>
                      <td className="td !py-1.5">{r.phone}</td>
                      <td className="td !py-1.5">{r.pollingStation || r.ward}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 50 && <p className="text-xs text-slate-400 p-2">…and {rows.length - 50} more</p>}
            </div>
            <div className="flex gap-2">
              <button onClick={runImport} disabled={pending || rows.length === 0} className="btn-primary">
                {pending ? "Importing…" : `Import ${rows.length} records`}
              </button>
              <button onClick={() => { setRows([]); if (fileRef.current) fileRef.current.value = ""; }} className="btn-ghost">Clear</button>
            </div>
          </div>
        )}

        {result?.results && (
          <div className="rounded-lg border border-slate-200 p-4 space-y-2">
            <p className="text-sm font-medium text-slate-900">Import complete</p>
            <div className="flex gap-4 text-sm">
              <span className="text-emerald-700">{result.results.filter((r) => r.status === "created").length} created</span>
              <span className="text-amber-700">{result.results.filter((r) => r.status === "duplicate").length} duplicates</span>
              <span className="text-red-700">{result.results.filter((r) => r.status === "error").length} errors</span>
            </div>
            <div className="max-h-40 overflow-auto text-xs space-y-1">
              {result.results.filter((r) => r.status !== "created").slice(0, 30).map((r) => (
                <p key={r.row} className={r.status === "duplicate" ? "text-amber-700" : "text-red-700"}>
                  Row {r.row} ({r.name}): {r.message}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Export */}
      <div className="card p-6 space-y-4">
        <h2 className="font-semibold text-slate-900">Export Members</h2>
        <p className="text-sm text-slate-500">
          Download member records matching your current filters. Exports are logged in the audit trail.
          ID numbers are included only for authorized roles.
        </p>
        {canExport ? (
          <div className="space-y-3">
            <ExportForm />
          </div>
        ) : (
          <p className="text-sm text-slate-500">You don&apos;t have export permissions.</p>
        )}
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
          <p className="font-medium text-slate-800">Data protection notice</p>
          <p>Exports must be stored securely and shared only with authorized personnel. Delete files when no longer needed per your retention policy.</p>
        </div>
      </div>
    </div>
  );
}

function ExportForm() {
  return (
    <form method="GET" action="/api/export/members" className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Format</label>
          <select name="format" className="input" defaultValue="csv">
            <option value="csv">CSV</option>
            <option value="xlsx">Excel (.xlsx)</option>
          </select>
        </div>
        <div>
          <label className="label">Polling Station</label>
          <select name="station" className="input" defaultValue="">
            <option value="">All stations</option>
            {POLLING_STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Search</label>
          <input name="q" className="input" placeholder="Name, phone…" />
        </div>
        <div>
          <label className="label">Record status</label>
          <select name="recordStatus" className="input" defaultValue="">
            <option value="">All</option>
            {["COMPLETE", "INCOMPLETE", "PENDING_VERIFICATION", "CORRECTION_REQUESTED", "DELETION_REQUESTED"].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>
      </div>
      <button className="btn-primary">Download Export</button>
    </form>
  );
}
