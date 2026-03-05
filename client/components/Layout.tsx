import { ReactNode, useState } from "react";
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
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Database", href: "/database", icon: Database },
    { label: "Analysis", href: "/analysis", icon: BarChart3 },
    { label: "Documentation", href: "/docs", icon: BookOpen },
    { label: "Help", href: "/help", icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>

            <Link to="/" className="flex items-center gap-2 font-bold text-lg">
              <Beaker className="h-5 w-5" />
              <span className="hidden sm:inline">CellSurf</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="hidden sm:inline-flex">
              Sign In
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className={cn(
            "w-64 border-r bg-sidebar overflow-y-auto transition-all duration-200",
            "fixed md:static inset-y-16 left-0 z-40",
            sidebarOpen ? "translate-x-0 md:translate-x-0" : "-translate-x-full md:translate-x-0"
          )}
        >
          <nav className="space-y-2 p-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className="block group rounded-lg px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent active:bg-sidebar-accent"
                onClick={() => setSidebarOpen(false)}
              >
                <div className="flex items-center gap-3">
                  <item.icon className="h-5 w-5 transition-colors group-hover:text-sidebar-primary" />
                  <span className="transition-colors group-hover:text-sidebar-primary">
                    {item.label}
                  </span>
                </div>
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

        {/* Overlay - only shows on mobile when sidebar is open */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="w-full flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
