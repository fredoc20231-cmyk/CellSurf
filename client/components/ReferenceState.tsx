import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReferenceState({
  loading,
  error,
  retry,
}: {
  loading?: boolean;
  error?: unknown;
  retry?: () => void;
}) {
  if (loading)
    return (
      <div className="panel flex items-center gap-3" role="status">
        <Loader2
          className="h-5 w-5 animate-spin text-primary"
          aria-hidden="true"
        />
        Loading bundled reference records…
      </div>
    );
  if (error)
    return (
      <div className="panel border-red-200" role="alert">
        <div className="flex items-center gap-2 font-semibold text-red-800">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
          Reference data could not be loaded
        </div>
        <p className="mt-2 text-sm">
          {error instanceof Error
            ? error.message
            : "Invalid or unavailable reference response."}
        </p>
        {retry && (
          <Button className="mt-4" variant="outline" onClick={retry}>
            Retry request
          </Button>
        )}
      </div>
    );
  return null;
}
export function ReferenceNotice() {
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <strong>Evidence boundary.</strong> This release contains bundled
      normal-tissue bulk RNA measurements, not validated surface-protein
      records. Independent upstream authentication is pending. No tumor,
      single-cell, antibody, or therapeutic evidence is inferred.
    </div>
  );
}
