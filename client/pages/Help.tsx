import { Placeholder } from "./Placeholder";
import { HelpCircle } from "lucide-react";

export default function Help() {
  return (
    <Placeholder
      title="Help & Support"
      description="Get answers to frequently asked questions and connect with our support team."
      icon={
        <div className="rounded-lg bg-purple-100 p-4 dark:bg-purple-950">
          <HelpCircle className="h-8 w-8 text-purple-600 dark:text-purple-300" />
        </div>
      }
    />
  );
}
