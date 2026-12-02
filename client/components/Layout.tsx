import { FormEvent, ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Database,
  FlaskConical,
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
  { label: "Methods & API", href: "/docs" },
  { label: "Help", href: "/help" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <div className="border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-600">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
          <span>CellSurf scientific reference · Research use only</span>
          <span>
            Bundled GTEx v8 RNA snapshot · Upstream authentication pending
          </span>
        </div>
      </div>
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-5 px-4 py-5 md:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-3"
            aria-label="CellSurf home"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-white">
              <FlaskConical className="h-6 w-6" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-2xl font-bold tracking-tight">
                Cell<span className="text-primary">Surf</span>
              </span>
              <span className="block text-xs text-muted-foreground">
                Cell-surface marker evidence
              </span>
            </span>
          </Link>
          <form
            onSubmit={search}
            role="search"
            className="flex min-w-0 flex-1 items-center gap-2 md:ml-8"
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
                placeholder="Search gene symbol · e.g. FOLR1"
                className="w-full rounded-md border bg-slate-50 py-2.5 pl-10 pr-3 text-sm"
                maxLength={100}
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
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
          <div className="mx-auto flex max-w-[1440px] flex-col px-4 md:flex-row md:px-8">
            {navigation.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    "border-b-2 border-transparent px-4 py-3 text-sm font-semibold transition-colors hover:bg-slate-50 hover:text-primary",
                    isActive && "border-primary bg-teal-50 text-primary",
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
              className="flex items-center gap-1 px-4 py-3 text-sm text-muted-foreground md:ml-auto"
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
        className="mx-auto w-full max-w-[1440px] px-4 py-7 md:px-8 md:py-9"
      >
        {children}
      </main>
      <footer className="mt-8 border-t bg-white px-4 py-6 text-xs text-muted-foreground md:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2">
            <Database className="h-4 w-4" aria-hidden="true" /> RNA evidence is
            not proof of surface accessibility or clinical suitability.
          </p>
          <Link
            to="/docs"
            className="text-primary underline underline-offset-4"
          >
            Data provenance and limitations
          </Link>
        </div>
      </footer>
    </div>
  );
}
