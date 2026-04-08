import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  Activity, 
  Cpu, 
  Box, 
  Zap, 
  FileText,
  Menu,
  TerminalSquare
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  { name: "Overview", href: "/", icon: Activity },
  { name: "Devices", href: "/devices", icon: Cpu },
  { name: "Models", href: "/models", icon: Box },
  { name: "Inference", href: "/inference", icon: Zap },
  { name: "Logs", href: "/logs", icon: FileText },
];

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Mobile header */}
      <div className="md:hidden flex items-center justify-between border-b p-4 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2 text-primary font-semibold">
          <TerminalSquare className="w-5 h-5" />
          <span>EdgeOps</span>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 bg-sidebar border-sidebar-border">
            <div className="p-4 border-b border-sidebar-border">
              <div className="flex items-center gap-2 text-primary font-bold text-lg">
                <TerminalSquare className="w-5 h-5" />
                <span>EdgeOps Framework</span>
              </div>
            </div>
            <nav className="flex flex-col gap-1 p-4">
              {navigation.map((item) => (
                <Link key={item.name} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
                  location === item.href 
                    ? "bg-primary/10 text-primary" 
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                )}>
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r border-sidebar-border bg-sidebar shrink-0 h-screen sticky top-0">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2 text-primary font-bold text-lg tracking-tight">
            <TerminalSquare className="w-5 h-5" />
            <span>EdgeOps</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-4 px-3">
          <nav className="flex flex-col gap-1.5">
            {navigation.map((item) => (
              <Link key={item.name} href={item.href} className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 text-sm font-medium",
                location === item.href 
                  ? "bg-primary/15 text-primary shadow-[inset_2px_0_0_0_hsl(var(--primary))]" 
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}>
                <item.icon className={cn("w-4 h-4", location === item.href ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="p-4 border-t border-sidebar-border text-xs text-muted-foreground font-mono">
          System: ONLINE<br/>
          v0.1.0-alpha
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto">
        <div className="flex-1 p-4 md:p-8 w-full max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
