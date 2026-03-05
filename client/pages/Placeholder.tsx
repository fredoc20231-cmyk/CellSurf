import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Beaker } from "lucide-react";

interface PlaceholderProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

export function Placeholder({ title, description, icon }: PlaceholderProps) {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-md text-center space-y-6">
          {icon && <div className="flex justify-center">{icon}</div>}

          <div>
            <h1 className="text-3xl font-bold mb-2">{title}</h1>
            <p className="text-muted-foreground text-lg">{description}</p>
          </div>

          <p className="text-sm text-muted-foreground bg-muted rounded-lg p-4">
            This feature is coming soon. Continue prompting to help us build this section!
          </p>

          <Button onClick={() => navigate("/")}>
            <Beaker className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </div>
    </Layout>
  );
}
