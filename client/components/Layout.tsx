import { FormEvent, ReactNode, useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  ChevronRight,
  Database,
  Menu,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Marker records", href: "/database" },
  { label: "Evidence workspace", href: "/evidence" },
  { label: "Compare", href: "/compare" },
  { label: "Data & quality", href: "/release" },
  { label: "Methods & API", href: "/docs" },
  { label: "Help", href: "/help" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const gene = (useParams().geneId ?? "").trim().toUpperCase();
  useEffect(() => {
    setMenuOpen(false);
    setQuery(new URLSearchParams(location.search).get("q") ?? "");
  }, [location.pathname, location.search]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(
      `/database${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`,
    );
  }

  const recordPath = location.pathname.startsWith("/targets/");
  const section = navigation.find((item) => item.href === location.pathname);
  const currentLabel = recordPath
    ? /^[A-Z0-9_.-]{1,64}$/.test(gene)
      ? gene
      : "Gene record"
    : location.pathname === "/"
      ? "Marker records"
      : section?.label;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <div className="reference-strip px-4 md:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-xs">
          <span>Scientific reference · Research use only</span>
          <span>
            Bundled GTEx v8 RNA snapshot · Upstream authentication pending
          </span>
        </div>
      </div>
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5"
            aria-label="CellSurf home"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded bg-primary text-white">
              <svg
                viewBox="0 0 32 32"
                fill="none"
                className="h-7 w-7"
                aria-hidden="true"
              >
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
                Cell<span className="text-primary">Surf</span>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Evidence in context
              </span>
            </span>
          </Link>
          <form
            onSubmit={search}
            role="search"
            aria-label="Site gene search"
            className="order-3 flex w-full min-w-0 items-center gap-2 md:order-none md:ml-4 md:w-auto md:flex-1"
          >
            <label htmlFor="global-search" className="sr-only">
              Search bundled gene records
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="global-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Gene symbol · e.g. FOLR1"
                className="w-full rounded border bg-slate-50 py-2.5 pl-10 pr-3 text-sm"
                maxLength={100}
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
          <Button
            variant="outline"
            size="icon"
            className="ml-auto md:hidden"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setMenuOpen(false);
            }}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </Button>
        </div>
        <nav
          id="primary-navigation"
          aria-label="Primary"
          className={cn("border-t bg-white", !menuOpen && "hidden md:block")}
        >
          <div className="mx-auto flex max-w-[1440px] flex-col px-4 md:flex-row md:flex-wrap md:px-8">
            {navigation.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    "border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-slate-50 hover:text-primary",
                    (isActive ||
                      (item.href === "/database" &&
                        (recordPath || location.pathname === "/"))) &&
                      "border-primary bg-teal-50 text-primary",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href="https://github.com/fredoc20231-cmyk/CellSurf"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-2.5 text-sm text-muted-foreground hover:text-primary md:ml-auto"
            >
              Source code{" "}
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </nav>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 md:px-8 md:py-6"
      >
        {currentLabel && (
          <nav
            aria-label="Breadcrumb"
            className="mb-5 text-xs text-muted-foreground"
          >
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
                    Marker records
                  </Link>
                </li>
              )}
              <li className="flex items-center gap-1.5">
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
                <Link
                  to={`${location.pathname}${location.search}`}
                  aria-current="page"
                  className="font-semibold text-foreground"
                >
                  {currentLabel}
                </Link>
              </li>
            </ol>
          </nav>
        )}
        {children}
      </main>
      <footer className="mt-8 border-t bg-white px-4 py-5 text-xs text-muted-foreground md:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2">
            <Database className="h-4 w-4 shrink-0" aria-hidden="true" /> RNA
            evidence is not proof of surface accessibility or clinical
            suitability.
          </p>
          <Link
            to="/release"
            className="text-primary underline underline-offset-4"
          >
            Data provenance and release quality
          </Link>
        </div>
      </footer>
    </div>
  );
}
