"""Fetch GTEx v8 median gene-level TPM for curated surface targets and compute Yanai tau.

Tau (Yanai et al., Bioinformatics 2005) = sum_i(1 - x_i / max_x) / (n - 1), over n tissues.
Values range 0 (ubiquitous) to 1 (single-tissue). Output: article/data/*.tsv
"""
import csv
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGETS_TS = ROOT / "server" / "routes" / "targets.ts"
OUT_DIR = ROOT / "article" / "data"
GTEX = "https://gtexportal.org/api/v2"
UA = {"User-Agent": "CellSurf-analysis/1.0"}


def get_json(url, retries=5):
    req = urllib.request.Request(url, headers=UA)
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.load(resp)
        except Exception:
            time.sleep(2 + attempt * 2)
    raise RuntimeError(f"Failed: {url}")


def curated_genes():
    text = TARGETS_TS.read_text()
    head = text.split("export const SURFACE_PROTEINS")[1].split("];")[0]
    genes = re.findall(r'^\s{4}gene: "([^"]+)"', head, flags=re.M)
    seen, out = set(), []
    for g in genes:
        if g not in seen:
            seen.add(g)
            out.append(g)
    return out


def gencode_id(symbol):
    q = urllib.parse.urlencode({"geneId": symbol, "gencodeVersion": "v26", "genomeBuild": "GRCh38/hg38"})
    rows = get_json(f"{GTEX}/reference/gene?{q}")["data"]
    exact = [r for r in rows if r["geneSymbol"].upper() == symbol.upper()]
    return exact[0]["gencodeId"] if exact else None


def median_tpm(gencode):
    q = urllib.parse.urlencode({"gencodeId": gencode, "datasetId": "gtex_v8"})
    rows = get_json(f"{GTEX}/expression/medianGeneExpression?{q}")["data"]
    return {r["tissueSiteDetailId"]: float(r["median"]) for r in rows}


def tau(values):
    xs = [v for v in values if v is not None]
    peak = max(xs)
    if peak <= 0 or len(xs) < 2:
        return None
    return sum(1 - x / peak for x in xs) / (len(xs) - 1)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    genes = curated_genes()
    print(f"curated genes: {len(genes)}", file=sys.stderr)
    matrix_path = OUT_DIR / "gtex_v8_median_tpm_curated.tsv"
    tau_path = OUT_DIR / "gtex_v8_tissue_specificity_tau.tsv"

    tissues = None
    rows, summary = [], []
    for gene in genes:
        gid = gencode_id(gene)
        if gid is None:
            summary.append((gene, "", "", "not found in GTEx v39 reference"))
            print(f"{gene}: not found", file=sys.stderr)
            continue
        medians = median_tpm(gid)
        if not medians:
            summary.append((gene, "", "", "no GTEx expression rows"))
            print(f"{gene}: no expression rows", file=sys.stderr)
            continue
        if tissues is None:
            tissues = sorted(medians)
        values = [medians.get(t) for t in tissues]
        rows.append([gene, gid] + [f"{v:.4f}" if v is not None else "" for v in values])
        t = tau(values)
        top = max(medians.items(), key=lambda kv: kv[1])
        summary.append((gene, f"{t:.3f}" if t is not None else "", f"{top[0]}:{top[1]:.2f}", "ok"))
        print(f"{gene}: tau={t:.3f} top={top[0]} ({top[1]:.2f} TPM)", file=sys.stderr)
        time.sleep(0.3)

    with matrix_path.open("w", newline="") as fh:
        w = csv.writer(fh, delimiter="\t")
        w.writerow(["gene", "gencodeId"] + tissues)
        w.writerows(rows)

    with tau_path.open("w", newline="") as fh:
        w = csv.writer(fh, delimiter="\t")
        w.writerow(["gene", "tau", "top_tissue_tpm", "status"])
        w.writerows(summary)

    client_json = ROOT / "client" / "data" / "gtex-v8-curated.json"
    client_json.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "source": "GTEx Portal API v2, dataset gtex_v8 (median TPM per tissue), GENCODE v26",
        "tissues": tissues,
        "genes": {row[0]: dict(zip(tissues, [float(v) if v else None for v in row[2:]])) for row in rows},
        "tau": {row[0]: float(row[1]) for row in summary if row[1]},
    }
    client_json.write_text(json.dumps(payload, indent=1))

    print(f"wrote {matrix_path}, {tau_path}, {client_json}", file=sys.stderr)


if __name__ == "__main__":
    main()
