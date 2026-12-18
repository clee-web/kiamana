"use client";

import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";
import { setMemberRecordStatus, softDeleteMember, restoreMember } from "@/lib/actions/members";

export function MemberActions({
  memberId,
  recordStatus,
  deleted,
  canEdit,
  canDelete,
}: {
  memberId: string;
  recordStatus: string;
  deleted: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Action failed");
      router.refresh();
    });
  }

  if (deleted) {
    return canDelete ? (
      <button disabled={pending} onClick={() => run(() => restoreMember(memberId))} className="btn-secondary">
        Restore record
      </button>
    ) : null;
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap gap-2">
        {canEdit && recordStatus !== "DELETION_REQUESTED" && (
          <button
            disabled={pending}
            onClick={() => {
              if (confirm("Mark this record for deletion? Sensitive data will be anonymized.")) {
                run(() => setMemberRecordStatus(memberId, "DELETION_REQUESTED"));
              }
            }}
            className="btn-danger text-sm"
          >
            Request Deletion
          </button>
        )}
        {canDelete && (
          <button
            disabled={pending}
            onClick={() => {
              if (confirm("Delete this member record? Personal data will be anonymized immediately.")) {
                run(() => softDeleteMember(memberId));
              }
            }}
            className="btn-secondary text-sm !text-red-600 !border-red-200 hover:!bg-red-50"
          >
            Delete record
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
