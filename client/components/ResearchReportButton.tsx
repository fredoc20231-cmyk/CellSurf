import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { FileJson } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchConsistentReportRecords,
  fetchReferenceRelease,
} from "@/lib/release";
import {
  createResearchReport,
  downloadResearchReport,
  researchReportContext,
  type ResearchReportScope,
} from "@/lib/researchReport";
import type { ReferenceRecord } from "@/lib/reference";

export function ResearchReportButton({
  records,
  scope,
  label = "Research report (JSON)",
}: {
  records: ReferenceRecord[];
  scope: ResearchReportScope;
  label?: string;
}) {
  const location = useLocation();
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  useEffect(() => {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setMessage(null);
  }, [location.pathname, location.search]);

  async function exportReport() {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setMessage(null);
    try {
      const context = researchReportContext(
        scope,
        location.pathname,
        location.search,
      );
      const release = await fetchReferenceRelease(controller.signal);
      const consistentRecords = await fetchConsistentReportRecords(
        records,
        release.releaseId,
        controller.signal,
        context,
      );
      const report = await createResearchReport(
        consistentRecords,
        release,
        context,
      );
      if (controller.signal.aborted) return;
      downloadResearchReport(
        report,
        `cellsurf-${scope}-${release.releaseId}.json`,
      );
      setMessage(
        "Report downloaded with complete reference records, export context, and a payload checksum.",
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      setMessage(
        error instanceof Error
          ? error.message
          : "Report could not be generated. Retry the export.",
      );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={!records.length || busy}
        onClick={() => void exportReport()}
      >
        <FileJson className="mr-2 h-4 w-4" aria-hidden="true" />
        {busy ? "Preparing report…" : label}
      </Button>
      {message && (
        <p
          role="status"
          className="mt-2 max-w-md text-xs text-muted-foreground"
        >
          {message}
        </p>
      )}
    </div>
  );
}
