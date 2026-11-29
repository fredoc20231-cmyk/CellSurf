"""Build the numbered reference list for the manuscript from Crossref DOI records."""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ORDER = [
    ("bray2018", "10.3322/caac.21492"),
    ("siegel2024", "10.3322/caac.21820"),
    ("kurman2010", "10.1097/PAS.0b013e3181cf3d79"),
    ("jayson2014", "10.1016/S0140-6736(13)62146-7"),
    ("bowtell2015", "10.1038/nrc4019"),
    ("lheureux2019", "10.3322/caac.21559"),
    ("pardoll2012", "10.1038/nrc3239"),
    ("brahmer2012", "10.1056/NEJMoa1200694"),
    ("herbst2014", "10.1038/nature14011"),
    ("tumeh2014", "10.1038/nature13954"),
    ("sadelain2013", "10.1158/2159-8290.CD-12-0548"),
    ("june2018", "10.1126/science.aar6711"),
    ("bausch2015", "10.1371/journal.pone.0121314"),
    ("bausch2018", "10.1073/pnas.1808790115"),
    ("almen2009", "10.1186/1741-7007-7-50"),
    ("thul2017", "10.1126/science.aal3321"),
    ("uhlen2015", "10.1126/science.1260419"),
    ("uhlen2017", "10.1126/science.aan2507"),
    ("hu2021", "10.1038/s43018-021-00282-w"),
    ("gtex2020", "10.1126/science.aaz1776"),
    ("ardlie2015", "10.1126/science.1262110"),
    ("tcga2011", "10.1038/nature10166"),
    ("barretina2012", "10.1038/nature11003"),
    ("ghandi2019", "10.1038/s41586-019-1186-3"),
    ("tsherniak2017", "10.1016/j.cell.2017.06.010"),
    ("yanai2005", "10.1093/bioinformatics/bti042"),
    ("kryuchkova2017", "10.1093/bib/bbw008"),
    ("love2014", "10.1186/s13059-014-0550-8"),
    ("ritchie2015", "10.1093/nar/gkv007"),
    ("robinson2010", "10.1093/bioinformatics/btp616"),
    ("johnson2007", "10.1093/biostatistics/kxj037"),
    ("bh1995", "10.1111/j.2517-6161.1995.tb02031.x"),
    ("storey2003", "10.1073/pnas.1530509100"),
    ("kaplan1958", "10.1080/01621459.1958.10501452"),
    ("cox1972", "10.1111/j.2517-6161.1972.tb00899.x"),
    ("subramanian2005", "10.1073/pnas.0506580102"),
    ("enrichr2013", "10.1186/1471-2105-14-128"),
    ("lloyd1982", "10.1109/TIT.1982.1056489"),
    ("arthur2007", None),
    ("thorndike1953", "10.1007/BF02289263"),
    ("rousseeuw1987", "10.1016/0377-0427(87)90125-7"),
    ("tibshirani2001", "10.1111/1467-9868.00293"),
    ("hanley1982", "10.1148/radiology.143.1.7063747"),
    ("delong1988", "10.2307/2531595"),
    ("fawcett2006", "10.1016/j.patrec.2005.10.010"),
    ("saito2015", "10.1371/journal.pone.0118432"),
    ("breiman2001", "10.1023/A:1010933404324"),
    ("chen2016", "10.1145/2939672.2939785"),
    ("friedman2001", "10.1214/aos/1013203451"),
    ("pedregosa2011", None),
    ("uniprot2023", "10.1093/nar/gkac1052"),
    ("dgidb2021", "10.1093/nar/gkaa1084"),
    ("drugbank2018", "10.1093/nar/gkx1037"),
    ("reactome2018", "10.1093/nar/gkx1132"),
    ("go2000", "10.1038/75556"),
    ("kegg2000", "10.1093/nar/28.1.27"),
]

MANUAL = {
    "arthur2007": "Arthur D, Vassilvitskii S. k-means++: the advantages of careful seeding. In: Proceedings of the Eighteenth Annual ACM-SIAM Symposium on Discrete Algorithms (SODA). Philadelphia: Society for Industrial and Applied Mathematics; 2007. p. 1027-35.",
    "pedregosa2011": "Pedregosa F, Varoquaux G, Gramfort A, Michel V, Thirion B, Grisel O, et al. Scikit-learn: machine learning in Python. J Mach Learn Res. 2011;12:2825-30.",
}


def fetch(doi):
    url = "https://api.crossref.org/works/" + urllib.parse.quote(doi, safe="/")
    req = urllib.request.Request(url, headers={"User-Agent": "CellSurf-refformat/1.0 (mailto:research@example.org)"})
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)["message"]
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(4 + attempt * 3)
                continue
            raise
        except Exception:
            time.sleep(2)
    raise RuntimeError(doi)


def fmt_author(a):
    if a.get("family"):
        given = a.get("given", "")
        initials = "".join(p[0] for p in given.replace("-", " ").split() if p)
        return f"{a['family']} {initials}".strip()
    return a.get("name", "")


def format_entry(m, doi):
    authors = m.get("author") or []
    names = [fmt_author(a) for a in authors]
    if len(names) > 6:
        author_str = ", ".join(names[:6]) + ", et al"
    else:
        author_str = ", ".join(names)
    title = (m.get("title") or [""])[0].rstrip(".")
    journal = (m.get("short-container-title") or m.get("container-title") or [""])[0]
    year = ((m.get("issued") or {}).get("date-parts") or [[None]])[0][0]
    vol = m.get("volume", "")
    issue = m.get("issue", "")
    page = m.get("page", "") or m.get("article-number", "")
    loc = f"{year}"
    if vol:
        loc += f";{vol}"
    if issue:
        loc += f"({issue})"
    if page:
        loc += f":{page}"
    return f"{author_str}. {title}. {journal}. {loc}. doi:{doi}"


def main():
    lines = []
    for n, (key, doi) in enumerate(ORDER, start=1):
        if doi is None:
            lines.append(f"{n}. {MANUAL[key]}")
            continue
        m = fetch(doi)
        lines.append(f"{n}. {format_entry(m, doi)}")
        time.sleep(1.5)
    out = Path(__file__).resolve().parents[1] / "references.md"
    out.write_text("\n".join(lines) + "\n")
    print(f"wrote {len(lines)} references to {out}")


if __name__ == "__main__":
    main()
