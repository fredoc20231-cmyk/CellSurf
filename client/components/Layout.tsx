import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  ChevronRight,
  CircleHelp,
  Database,
  FlaskConical,
  GitCompareArrows,
  Home,
  Layers,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlatformMetrics } from "@/components/PlatformMetrics";
import { catalogSearchPath } from "@/lib/platformMetrics";
import { cn } from "@/lib/utils";

export const primaryNavigation = [
  { label: "Home", href: "/", icon: Home },
  { label: "Database", href: "/database", icon: Database },
  { label: "Analysis", href: "/analysis", icon: FlaskConical },
  { label: "Visualizations", href: "/visualizations", icon: ChartNoAxesColumn },
  { label: "Surface Explorer", href: "/surface-explorer", icon: Layers },
  { label: "Documentation", href: "/docs", icon: BookOpen },
  { label: "Help", href: "/help", icon: CircleHelp },
];
const researchNavigation = [
  { label: "CellChat & surface intelligence", href: "/communication", icon: FlaskConical },
  { label: "Compare", href: "/compare", icon: GitCompareArrows },
  { label: "Data & quality", href: "/release", icon: ShieldCheck },
];

export function activePrimaryPath(pathname: string) {
  if (pathname.startsWith("/targets/")) return "/database";
  if (pathname === "/evidence") return "/analysis";
  return primaryNavigation.find((item) => item.href === pathname)?.href;
}

export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  const firstNavigationLink = useRef<HTMLAnchorElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const gene = (useParams().geneId ?? "").trim().toUpperCase();
  useEffect(() => {
    setMenuOpen(false);
    setQuery(
      (new URLSearchParams(location.search).get("q") ?? "").slice(0, 100),
    );
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (menuOpen) firstNavigationLink.current?.focus();
  }, [menuOpen]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(catalogSearchPath(query));
  }

  const recordPath = location.pathname.startsWith("/targets/");
  const activePath = activePrimaryPath(location.pathname);
  const section = [...primaryNavigation, ...researchNavigation].find(
    (item) => item.href === (activePath ?? location.pathname),
  );
  const currentLabel = recordPath
    ? /^[A-Z0-9_.-]{1,64}$/.test(gene)
      ? gene
      : "Gene record"
    : section?.label;

  return (
    <div
      className="app-shell"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          event.preventDefault();
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="scientific-masthead">
        <div className="masthead-inner">
          <Link to="/" className="cellsurf-brand" aria-label="CellSurf home">
            <span className="cellsurf-mark">
              <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path
                  d="M5 21h22M5 25h22M16 21V11m0 0-6-5m6 5 6-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="6" r="2" fill="currentColor" />
                <circle cx="22" cy="6" r="2" fill="currentColor" />
              </svg>
            </span>
            <span>
              <span className="block text-2xl font-bold leading-none tracking-tight">
                Cell<span className="text-teal-300">Surf</span>
              </span>
              <span className="mt-1 block text-xs text-slate-300">
                Evidence in context
              </span>
            </span>
          </Link>
          <form
            onSubmit={search}
            role="search"
            aria-label="Site gene search"
            className="masthead-search"
          >
            <label htmlFor="global-search" className="sr-only">
              Search bundled gene records
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                className="absolute left-3 top-3 h-4 w-4 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="global-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search gene symbols · e.g. FOLR1"
                className="w-full rounded border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-foreground"
                maxLength={100}
              />
            </div>
            <Button type="submit" className="masthead-search-button">
              Search
            </Button>
          </form>
          <p className="masthead-context">
            Human RNA reference
            <br />
            Research use only
          </p>
          <Button
            ref={menuButton}
            variant="outline"
            className="navigation-toggle"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="workspace-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Menu aria-hidden="true" className="h-4 w-4" />
            )}
            Navigation
          </Button>
        </div>
      </header>
      <div className="reference-strip">
        <div className="reference-strip-inner">
          <span>Bundled GTEx v8 · Normal-tissue bulk RNA · Median TPM</span>
          <Link to="/release">Upstream authentication pending</Link>
        </div>
      </div>
      <div className="workspace-shell">
        <aside
          id="workspace-navigation"
          className={cn("workspace-sidebar", menuOpen && "is-open")}
          aria-label="Workspace navigation and catalog scope"
        >
          <div className="sidebar-inner">
            <nav id="primary-navigation" aria-label="Primary">
              <h2 className="sidebar-heading">Research workspace</h2>
              <ul className="sidebar-links">
                {primaryNavigation.map((item, index) => (
                  <li key={item.href}>
                    <Link
                      ref={index === 0 ? firstNavigationLink : undefined}
                      to={item.href}
                      aria-current={
                        activePath === item.href ? "page" : undefined
                      }
                      className="sidebar-link"
                    >
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Research resources" className="sidebar-resources">
              <h2 className="sidebar-heading">Research resources</h2>
              <ul className="sidebar-links">
                {researchNavigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      aria-current={
                        location.pathname === item.href ? "page" : undefined
                      }
                      className="sidebar-link"
                    >
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <PlatformMetrics />
            <a
              href="https://github.com/fredoc20231-cmyk/CellSurf"
              target="_blank"
              rel="noopener noreferrer"
              className="sidebar-source"
            >
              Source code{" "}
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </aside>
        <div className="workspace-content">
          <main id="main-content" tabIndex={-1} className="workspace-main">
            {currentLabel && (
              <nav aria-label="Breadcrumb" className="workspace-breadcrumb">
                <ol className="flex flex-wrap items-center gap-1.5">
                  <li>
                    <Link to="/" className="hover:text-primary hover:underline">
                      CellSurf
                    </Link>
                  </li>
                  {recordPath && (
                    <li className="flex items-center gap-1.5">
                      <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      <Link
                        to="/database"
                        className="hover:text-primary hover:underline"
                      >
                        Database
                      </Link>
                    </li>
                  )}
                  <li className="flex items-center gap-1.5">
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                    <span
                      aria-current="page"
                      className="font-semibold text-foreground"
                    >
                      {currentLabel}
                    </span>
                  </li>
                </ol>
              </nav>
            )}
            {children}
          </main>
          <footer className="workspace-footer">
            <p className="flex items-start gap-2">
              <Database
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              RNA evidence is not proof of surface accessibility or clinical
              suitability.
            </p>
            <Link
              to="/release"
              className="text-primary underline underline-offset-4"
            >
              Data provenance and release quality
            </Link>
          </footer>
        </div>
      </div>
    </div>
  );
}
