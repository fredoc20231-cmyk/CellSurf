import { Placeholder } from "./Placeholder";
import { Database } from "lucide-react";

export default function Database() {
  return (
    <Placeholder
      title="Advanced Database Tools"
      description="Explore comprehensive surface proteome data with advanced filtering, comparison, and batch analysis tools."
      icon={
        <div className="rounded-lg bg-blue-100 p-4 dark:bg-blue-950">
          <Database className="h-8 w-8 text-blue-600 dark:text-blue-300" />
        </div>
      }
    />
  );
}
