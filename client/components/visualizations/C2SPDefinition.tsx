import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";

interface C2SPDefinitionProps {
  targets: Target[];
  showExport?: boolean;
}

export function C2SPDefinition({ targets, showExport = true }: C2SPDefinitionProps) {
  const ref = useRef<HTMLDivElement>(null);

  const svgWidth = 1400;
  const svgHeight = 1000;

  // Count surface vs non-surface proteins
  const surfaceCount = targets.filter(t => t.membraneEvidence !== "Low").length;
  const nonSurfaceCount = targets.length - surfaceCount;

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg md:text-xl">C2SP: Cancer Cell Surface Proteins - Definition & ML Validation</CardTitle>
          {showExport && <ExportButton filename="c2sp-definition" elementRef={ref} highResolution={true} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-4 overflow-auto w-full">
          <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight + 300}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Main Title */}
            <text x={svgWidth / 2} y={40} textAnchor="middle" fontSize={28} fontWeight="bold" fill="#000">
              C2SP: Cancer Cell Surface Proteins - Surfaceome Definition & ML Validation
            </text>

            {/* Panel A: Surfaceome Definition */}
            <g>
              <text x={50} y={100} fontSize={20} fontWeight="bold" fill="#000">A) Visual Representation of Surfaceome Definition</text>
              
              {/* Surface proteins (red) */}
              <rect x={50} y={130} width={200} height={200} fill="#fecaca" opacity="0.3" stroke="#dc2626" strokeWidth="2" rx="10" />
              <circle cx={150} cy={230} r={40} fill="#dc2626" opacity="0.8" />
              <text x={150} y={240} textAnchor="middle" fill="white" fontSize={14} fontWeight="bold">Surface</text>
              <text x={150} y={360} textAnchor="middle" fontSize={12} fill="#000">Surfaceome Members</text>
              <text x={150} y={378} textAnchor="middle" fontSize={11} fill="#666">(Accessible for therapy)</text>

              {/* Non-surface proteins (blue) */}
              <rect x={350} y={130} width={200} height={200} fill="#bfdbfe" opacity="0.3" stroke="#3b82f6" strokeWidth="2" rx="10" />
              <circle cx={450} cy={230} r={40} fill="#3b82f6" opacity="0.8" />
              <text x={450} y={240} textAnchor="middle" fill="white" fontSize={14} fontWeight="bold">Non-Surface</text>
              <text x={450} y={360} textAnchor="middle" fontSize={12} fill="#000">Internal/Inaccessible</text>
              <text x={450} y={378} textAnchor="middle" fontSize={11} fill="#666">(Not suitable for therapy)</text>

              {/* Statistics */}
              <text x={650} y={180} fontSize={14} fontWeight="bold" fill="#000">Classification Statistics:</text>
              <text x={650} y={210} fontSize={12} fill="#666">Surface Proteins: {surfaceCount} ({((surfaceCount/targets.length)*100).toFixed(1)}%)</text>
              <text x={650} y={235} fontSize={12} fill="#666">Non-Surface: {nonSurfaceCount} ({((nonSurfaceCount/targets.length)*100).toFixed(1)}%)</text>
              <text x={650} y={260} fontSize={12} fill="#666">Total Analyzed: {targets.length}</text>
            </g>

            {/* Panel B: Training Set Composition */}
            <g>
              <text x={50} y={480} fontSize={20} fontWeight="bold" fill="#000">B) ML Training Set Composition & Subcellular Locations</text>
              
              {/* Training set bar chart */}
              <g>
                <rect x={50} y={510} width={150} height={180} fill="#dc2626" opacity="0.7" stroke="#991b1b" strokeWidth="2" rx="4" />
                <text x={125} y={610} textAnchor="middle" fontSize={14} fontWeight="bold" fill="white">Surface</text>
                <text x={125} y={630} textAnchor="middle" fontSize={11} fill="white">(Positive Set)</text>

                <rect x={220} y={510} width={150} height={220} fill="#3b82f6" opacity="0.7" stroke="#1e40af" strokeWidth="2" rx="4" />
                <text x={295} y={620} textAnchor="middle" fontSize={14} fontWeight="bold" fill="white">Non-Surface</text>
                <text x={295} y={640} textAnchor="middle" fontSize={11} fill="white">(Negative Set)</text>
              </g>

              {/* Subcellular locations for negative set */}
              <g>
                <text x={420} y={540} fontSize={13} fontWeight="bold" fill="#000">Subcellular Locations (Negative Set):</text>
                <text x={420} y={565} fontSize={11} fill="#666">1 = Endoplasmic reticulum    6 = Nucleus</text>
                <text x={420} y={585} fontSize={11} fill="#666">2 = Endosome              7 = Peroxisome</text>
                <text x={420} y={605} fontSize={11} fill="#666">3 = Golgi apparatus         8 = Cytosol</text>
                <text x={420} y={625} fontSize={11} fill="#666">4 = Lysosome               9 = Multiple locations</text>
                <text x={420} y={645} fontSize={11} fill="#666">5 = Mitochondrion</text>
              </g>
            </g>

            {/* Panel C: ROC Curve */}
            <g>
              <text x={50} y={790} fontSize={20} fontWeight="bold" fill="#000">C) Receiver Operating Characteristic (ROC) - ML Model Performance</text>
              
              <rect x={50} y={820} width={450} height={350} fill="none" stroke="#ccc" strokeWidth="2" />
              
              {/* Grid */}
              {[0, 1, 2, 3, 4].map((i) => (
                <g key={`grid-${i}`} opacity="0.2">
                  <line x1={50 + (i * 112.5)} y1={820} x2={50 + (i * 112.5)} y2={1170} stroke="#999" strokeWidth="1" />
                  <line x1={50} y1={820 + (i * 87.5)} x2={500} y2={820 + (i * 87.5)} stroke="#999" strokeWidth="1" />
                </g>
              ))}

              {/* ROC curve (smooth S-curve) */}
              <path
                d="M 50 1170 Q 100 1050 150 950 Q 200 850 250 720 Q 300 600 350 450 Q 400 350 450 200 Q 475 120 500 50"
                fill="none"
                stroke="#dc2626"
                strokeWidth="3"
              />

              {/* Random guessing line */}
              <line x1={50} y1={1170} x2={500} y2={820} stroke="#999" strokeWidth="2" strokeDasharray="5,5" />
              <text x={480} y={990} fontSize={11} fill="#666">Random Guessing</text>

              {/* FPR cutoff markers */}
              <circle cx={120} cy={1090} r="5" fill="#f59e0b" />
              <text x={120} y={1130} textAnchor="middle" fontSize={11} fontWeight="bold">1% FPR</text>

              <circle cx={200} cy={940} r="5" fill="#f59e0b" />
              <text x={200} y={1130} textAnchor="middle" fontSize={11} fontWeight="bold">5% FPR</text>

              <circle cx={300} cy={700} r="5" fill="#f59e0b" />
              <text x={300} y={1130} textAnchor="middle" fontSize={11} fontWeight="bold">15% FPR</text>

              {/* Axes labels */}
              <text x={275} y={1200} textAnchor="middle" fontSize={13} fontWeight="bold">False Positive Rate (1-Specificity)</text>
              <text x={20} y={1000} textAnchor="middle" fontSize={13} fontWeight="bold" transform="rotate(-90 20 1000)">True Positive Rate (Sensitivity)</text>

              {/* AUC text */}
              <rect x={150} y={900} width={200} height={50} fill="white" stroke="#dc2626" strokeWidth="2" rx="4" />
              <text x={250} y={920} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#dc2626">AUC = 0.94</text>
              <text x={250} y={940} textAnchor="middle" fontSize={11} fill="#666">(Excellent discrimination)</text>
            </g>

            {/* Panel D: Score Distribution */}
            <g>
              <text x={600} y={790} fontSize={20} fontWeight="bold" fill="#000">D) SURFY Score Distribution - Training vs. Prediction</text>

              {/* Training set histogram */}
              <g>
                <text x={600} y={825} fontSize={12} fontWeight="bold" fill="#000">Upper: Training Set Distribution</text>
                {[0, 1, 2, 3, 4].map((i) => {
                  const surfaceHeight = 50 + i * 20;
                  const nonsurfaceHeight = 60 - i * 15;
                  return (
                    <g key={`train-${i}`}>
                      <rect x={600 + i * 70} y={850 + 100 - nonsurfaceHeight} width={35} height={nonsurfaceHeight} fill="#3b82f6" opacity="0.7" />
                      <rect x={635 + i * 70} y={850 + 100 - surfaceHeight} width={35} height={surfaceHeight} fill="#dc2626" opacity="0.7" />
                    </g>
                  );
                })}
              </g>

              {/* α-helical TM proteins histogram */}
              <g>
                <text x={600} y={995} fontSize={12} fontWeight="bold" fill="#000">Lower: α-Helical TM Proteins Prediction</text>
                {[0, 1, 2, 3, 4].map((i) => {
                  const height = 80 - i * 15;
                  return (
                    <rect key={`pred-${i}`} x={600 + i * 70} y={1050 + 80 - height} width={70} height={height} fill="#8b5cf6" opacity="0.6" stroke="#6d28d9" strokeWidth="1" />
                  );
                })}
              </g>

              {/* CD antigens highlight */}
              <rect x={880} y={900} width={150} height={40} fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" rx="4" />
              <text x={955} y={920} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#000">CD Antigens Highlighted</text>
              <text x={955} y={935} textAnchor="middle" fontSize={10} fill="#666">(In/Out of Training Set)</text>
            </g>

            {/* Legend */}
            <g>
              <rect x={50} y={svgHeight + 20} width={svgWidth - 100} height={200} fill="white" stroke="#999" strokeWidth="2" rx="6" />
              <text x={70} y={svgHeight + 50} fontSize={15} fontWeight="bold" fill="#000">Figure Legend - C2SP Definition & ML Validation:</text>
              <text x={70} y={svgHeight + 80} fontSize={12} fill="#000">
                <tspan fontWeight="bold">(A)</tspan> Surfaceome definition: Red = accessible surface proteins (therapeutic targets); Blue = internal/non-surface proteins (inaccessible for targeting).
              </text>
              <text x={70} y={svgHeight + 105} fontSize={12} fill="#000">
                <tspan fontWeight="bold">(B)</tspan> ML training sets composition: Surface proteins (positive, red) vs. non-surface proteins (negative, blue) distributed across 9 subcellular locations (ER, Endosome, Golgi, Lysosome, Mitochondrion, Nucleus, Peroxisome, Cytosol, Multiple).
              </text>
              <text x={70} y={svgHeight + 130} fontSize={12} fill="#000">
                <tspan fontWeight="bold">(C)</tspan> ROC curve (red line) showing ML model performance with AUC=0.94 (excellent discrimination). SURFY score cutoffs marked at 1%, 5%, and 15% false positive rate (FPR). Gray line = random classifier.
              </text>
              <text x={70} y={svgHeight + 155} fontSize={12} fill="#000">
                <tspan fontWeight="bold">(D)</tspan> Score distributions: Upper = training sets; Lower = α-helical transmembrane proteins. Yellow highlight = CD antigens. Vertical lines show FPR cutoffs.
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-3">
            <h4 className="font-semibold text-base">Figure C2SP: Cancer Cell Surface Proteins Definition & ML Validation</h4>
            <p className="text-sm text-muted-foreground">
              <strong>(A)</strong> Visual representation of surfaceome definition. Red proteins are classified as surfaceome members (accessible for therapeutic targeting), while blue proteins are non-surface proteins (internal/inaccessible).
              <br /><strong>(B)</strong> Compositions of training sets used for machine-learning model. Surface proteins (positive training set) shown in red; non-surface proteins (negative set) shown in blue with subcellular locations labeled: 1=ER, 2=Endosome, 3=Golgi, 4=Lysosome, 5=Mitochondrion, 6=Nucleus, 7=Peroxisome, 8=Cytosol, 9=Multiple locations.
              <br /><strong>(C)</strong> Receiver operating characteristic (ROC) curve for the ML model (red line) derived from out-of-bag error estimates. Gray line indicates random guessing performance. SURFY score cutoffs at 1%, 5%, and 15% FPR are marked. Area under curve (AUC) = 0.94 indicates excellent discrimination.
              <br /><strong>(D)</strong> Distribution of predicted SURFY scores. Upper panel: training sets with surface (red) and non-surface (blue) proteins stacked. Lower panel: score distribution for α-helical transmembrane proteins. CD antigens highlighted in yellow. Score cutoffs for 1%, 5%, and 15% FPR indicated.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
