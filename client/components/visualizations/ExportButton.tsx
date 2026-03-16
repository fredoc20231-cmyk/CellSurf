import { Button } from "@/components/ui/button";
import { Download, Zap } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ExportButtonProps {
  filename: string;
  elementRef: React.RefObject<HTMLDivElement>;
  format?: "png" | "svg";
  highResolution?: boolean;
}

type ExportQuality = "standard" | "high" | "ultra";

export function ExportButton({ filename, elementRef, format = "png", highResolution = true }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (quality: ExportQuality = "high") => {
    if (!elementRef.current) return;

    setIsExporting(true);
    try {
      if (format === "svg") {
        // Export as SVG with optimizations
        const svgElement = elementRef.current.querySelector("svg");
        if (!svgElement) {
          console.error("No SVG element found");
          return;
        }

        // Clone and optimize SVG
        const svgClone = svgElement.cloneNode(true) as SVGElement;

        // Ensure viewBox is set for proper scaling
        if (!svgClone.getAttribute("viewBox")) {
          const bbox = svgElement.getBBox();
          svgClone.setAttribute("viewBox", `0 0 ${bbox.width} ${bbox.height}`);
        }

        const svgData = new XMLSerializer().serializeToString(svgClone);
        const blob = new Blob([svgData], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${filename}-${quality}.svg`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        // Export as PNG with selectable quality
        const qualityScales = {
          standard: 2,
          high: 4,
          ultra: 8,
        };
        const scale = qualityScales[quality];

        const canvas = document.createElement("canvas");
        const svgElement = elementRef.current.querySelector("svg");

        if (!svgElement) {
          console.error("No SVG element found");
          return;
        }

        const svg = svgElement as SVGElement;
        const rect = svg.getBoundingClientRect();

        // Set canvas size with high DPI scale
        canvas.width = rect.width * scale;
        canvas.height = rect.height * scale;

        const ctx = canvas.getContext("2d", {
          willReadFrequently: true,
          alpha: false,
        });
        if (!ctx) {
          console.error("Could not get canvas context");
          return;
        }

        // Fill background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Scale context
        ctx.scale(scale, scale);

        // Create image from SVG
        const svgData = new XMLSerializer().serializeToString(svg);
        const img = new Image();
        img.crossOrigin = "anonymous";

        img.onload = () => {
          ctx!.drawImage(img, 0, 0);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `${filename}-${quality}@${scale}x.png`;
                link.click();
                URL.revokeObjectURL(url);
              }
            },
            "image/png",
            0.99
          );
        };

        img.onerror = () => {
          console.error("Failed to load SVG image");
        };

        img.src = "data:image/svg+xml;base64," + btoa(svgData);
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setIsExporting(false);
    }
  };

  if (!highResolution) {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={() => handleExport("high")}
        disabled={isExporting}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        {isExporting ? "Exporting..." : `Export (${format.toUpperCase()})`}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          disabled={isExporting}
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          {isExporting ? "Exporting..." : "Export"}
          <Zap className="h-3 w-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>PNG Quality</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => handleExport("standard")}>
          Standard (2x DPI) - Smaller file
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport("high")}>
          High (4x DPI) - Recommended
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport("ultra")}>
          <Zap className="h-3 w-3 mr-2" />
          Ultra (8x DPI) - Publication quality
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Vector Format</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => handleExport("high")}>
          SVG (Scalable) - Best for editing
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
