import { memo, useMemo } from "react";
import { Target } from "@shared/api";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface TargetTableProps {
  targets: Target[];
  isLoading?: boolean;
  onRowClick?: (gene: string) => void;
}

function getPriorityColor(tier: string) {
  switch (tier) {
    case "Premium":
      return "bg-purple-100 text-purple-800 hover:bg-purple-200";
    case "High":
      return "bg-blue-100 text-blue-800 hover:bg-blue-200";
    case "Medium":
      return "bg-amber-100 text-amber-800 hover:bg-amber-200";
    default:
      return "bg-gray-100 text-gray-800 hover:bg-gray-200";
  }
}

function getMembranEvidenceColor(evidence: string) {
  switch (evidence) {
    case "Very High":
      return "bg-emerald-100 text-emerald-800";
    case "High":
      return "bg-teal-100 text-teal-800";
    case "Validated":
      return "bg-green-100 text-green-800";
    case "Medium":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

const TargetTableContent = ({ targets, isLoading, onRowClick }: TargetTableProps) => {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 rounded bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (!targets || targets.length === 0) {
    return (
      <div className="flex items-center justify-center rounded border border-dashed py-12">
        <div className="text-center">
          <p className="text-muted-foreground">No targets found</p>
          <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="font-semibold">Gene Name</TableHead>
            <TableHead className="font-semibold">Protein Name</TableHead>
            <TableHead className="font-semibold">Membrane Evidence</TableHead>
            <TableHead className="text-right font-semibold">Priority Score</TableHead>
            <TableHead className="text-right font-semibold">Priority Tier</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {targets.map((target) => (
            <TableRow
              key={target.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => onRowClick?.(target.gene)}
            >
              <TableCell>
                <Link
                  to={`/targets/${target.gene}`}
                  className="font-semibold text-primary hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {target.gene}
                </Link>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                {target.proteinName}
              </TableCell>
              <TableCell>
                <Badge className={cn("text-xs", getMembranEvidenceColor(target.membraneEvidence))}>
                  {target.membraneEvidence}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <span className="font-semibold">{target.priorityScore.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground ml-1">/10</span>
              </TableCell>
              <TableCell className="text-right">
                <Badge className={cn("text-xs", getPriorityColor(target.priorityTier))}>
                  {target.priorityTier}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

// Memoized TargetTable to prevent unnecessary re-renders
export const TargetTable = memo(TargetTableContent);
