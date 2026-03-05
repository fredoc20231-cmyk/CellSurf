import { ReactNode, useState, memo, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Beaker,
  Menu,
  X,
  Home,
  Database,
  BookOpen,
  HelpCircle,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Database", href: "/database", icon: Database },
  { label: "Analysis", href: "/analysis", icon: BarChart3 },
  { label: "Documentation", href: "/docs", icon: BookOpen },
  { label: "Help", href: "/help", icon: HelpCircle },
];

const LayoutContent = ({ children }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          {/* Left: Sidebar toggle + Logo */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="lg:hidden"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <Link to="/" className="flex items-center gap-2 font-bold text-lg">
              <div className="rounded-lg bg-primary p-1.5">
                <Beaker className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="hidden sm:inline">CellSurf</span>
            </Link>
          </div>

          {/* Center: Quick search */}
          <div className="hidden flex-1 max-w-md md:mx-8 md:block">
            <Input
              placeholder="Search genes, proteins..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10"
            />
          </div>

          {/* Right: Action buttons */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="hidden sm:inline-flex">
              Sign In
            </Button>
          </div>
        </div>

        {/* Mobile search bar */}
        <div className="border-t px-4 py-2 md:hidden">
          <Input
            placeholder="Search genes, proteins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10"
          />
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed bottom-0 left-0 top-16 z-30 w-64 overflow-y-auto border-r bg-sidebar transition-transform lg:relative lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <nav className="space-y-2 p-4">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent"
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5 transition-colors group-hover:text-sidebar-primary" />
                <span className="transition-colors group-hover:text-sidebar-primary">
                  {item.label}
                </span>
              </Link>
            ))}
          </nav>

          {/* Sidebar footer - Database stats */}
          <div className="border-t p-4">
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Total Targets</div>
                <div className="text-lg font-bold">10,245</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Druggable</div>
                <div className="text-lg font-bold">3,182</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="w-full flex-1 lg:translate-x-0">
          {children}
        </main>
      </div>
    </div>
  );
};

// Memoized Layout component
export const Layout = memo(LayoutContent);
