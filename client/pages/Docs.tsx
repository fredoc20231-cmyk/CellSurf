import { Placeholder } from "./Placeholder";
import { BookOpen } from "lucide-react";

export default function Docs() {
  return (
    <Placeholder
      title="Documentation"
      description="Comprehensive guides, API documentation, and tutorials for using CellSurf."
      icon={
        <div className="rounded-lg bg-green-100 p-4 dark:bg-green-950">
          <BookOpen className="h-8 w-8 text-green-600 dark:text-green-300" />
        </div>
      }
    />
  );
}
