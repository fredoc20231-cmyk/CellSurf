import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useState } from "react";

interface ExportButtonProps {
  filename: string;
  elementRef: React.RefObject<HTMLDivElement>;
  format?: "png" | "svg";
}

export function ExportButton({ filename, elementRef, format = "png" }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!elementRef.current) return;

    setIsExporting(true);
    try {
      if (format === "svg") {
        // Export as SVG
        const svgElement = elementRef.current.querySelector("svg");
        if (!svgElement) {
          console.error("No SVG element found");
          return;
        }

        const svgData = new XMLSerializer().serializeToString(svgElement);
        const blob = new Blob([svgData], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${filename}.svg`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        // Export as PNG using canvas
        const canvas = document.createElement("canvas");
        const svgElement = elementRef.current.querySelector("svg");

        if (!svgElement) {
          console.error("No SVG element found");
          return;
        }

        const svg = svgElement as SVGElement;
        const rect = svg.getBoundingClientRect();

        // Set canvas size with 2x scale for high quality
        const scale = 2;
        canvas.width = rect.width * scale;
        canvas.height = rect.height * scale;

        const ctx = canvas.getContext("2d");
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

        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `${filename}.png`;
              link.click();
              URL.revokeObjectURL(url);
            }
          }, "image/png", 0.95);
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

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleExport}
      disabled={isExporting}
      className="gap-2"
    >
      <Download className="h-4 w-4" />
      {isExporting ? "Exporting..." : `Export (${format.toUpperCase()})`}
    </Button>
  );
}
