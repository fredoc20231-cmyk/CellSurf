import { verifyResearchReport } from "./researchReport";
export const MAX_REPORT_BYTES = 5_000_000;
type ReportFile = Pick<File, "size" | "text">;

export class LatestResearchReportReader {
  private revision = 0;
  get token() {
    return this.revision;
  }
  isCurrent(token: number) {
    return token === this.revision;
  }
  invalidate() {
    this.revision += 1;
  }

  async read(file: ReportFile) {
    const revision = ++this.revision;
    try {
      if (file.size > MAX_REPORT_BYTES)
        throw new Error(
          "Report exceeds 5 MB (5,000,000 bytes). Choose a smaller CellSurf report.",
        );
      const text = await file.text();
      if (!this.isCurrent(revision)) return null;
      const result = await verifyResearchReport(JSON.parse(text) as unknown);
      if (!this.isCurrent(revision)) return null;
      return {
        matches: result.matches,
        releaseId: result.report.payload.release.releaseId,
        referenceDigest: result.report.payload.release.integrity.digest,
        recordCount: result.report.payload.records.length,
        createdAt: result.report.payload.createdAt,
        scope: result.report.payload.context.scope,
      };
    } catch (error) {
      if (!this.isCurrent(revision)) return null;
      if (error instanceof SyntaxError)
        throw new Error("The selected file is not valid JSON.");
      throw error;
    }
  }
}
