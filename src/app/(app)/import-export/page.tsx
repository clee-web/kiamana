import { requirePermission, userCan } from "@/lib/auth";
import { ImportExportClient } from "./import-export-client";

export const dynamic = "force-dynamic";

export default async function ImportExportPage() {
  const user = await requirePermission("import.manage");
  const canExport = userCan(user, "members.export");
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Import / Export</h1>
        <p className="text-sm text-slate-500">Bulk import membership records and export authorized data.</p>
      </div>
      <ImportExportClient canExport={canExport} />
    </div>
  );
}
