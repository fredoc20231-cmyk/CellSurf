import { Placeholder } from "./Placeholder";
import { BarChart3 } from "lucide-react";

export default function Analysis() {
  return (
    <Placeholder
      title="Advanced Analytics"
      description="Perform differential expression analysis, pathway enrichment, and machine learning-driven target discovery."
      icon={
        <div className="rounded-lg bg-cyan-100 p-4 dark:bg-cyan-950">
          <BarChart3 className="h-8 w-8 text-cyan-600 dark:text-cyan-300" />
        </div>
      }
    />
  );
}
