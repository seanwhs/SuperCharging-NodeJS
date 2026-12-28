import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { PlaneTakeoff, BookOpen, Download, Boxes, Radar, ClipboardCheck, FolderUp, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRigor, RIGOR_ORDER, type RigorLevel } from '@/context/RigorContext';

const navItems = [
  { to: '/read', label: 'Read', icon: BookOpen },
  { to: '/downloads', label: 'Downloads', icon: Download },
  { to: '/live-demo', label: 'Live Demo', icon: Boxes },
  { to: '/simulator', label: '3D Simulator', icon: Radar },
  { to: '/assessments', label: 'Assessments', icon: ClipboardCheck },
  { to: '/library', label: 'My Library', icon: FolderUp },
];

function RigorSwitch() {
  const { level, setLevel } = useRigor();
  return (
    <div
      role="radiogroup"
      aria-label="Rigor level"
      className="flex items-center rounded-full border bg-background p-0.5"
    >
      {RIGOR_ORDER.map((option: RigorLevel) => (
        <button
          key={option}
          role="radio"
          aria-checked={level === option}
          onClick={() => setLevel(option)}
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            level === option
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option === 'applied' ? 'Applied' : option === 'standard' ? 'Standard' : 'Deep-Dive'}
        </button>
      ))}
    </div>
  );
}

export function Layout() {
  const { pathname } = useLocation();

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Supercharging Node.js Applications — Learning Portal',
      '/read': 'Reader — Learning Portal',
      '/downloads': 'Downloads — Learning Portal',
      '/live-demo': 'Live Demo — Learning Portal',
      '/simulator': '3D Event-Loop Simulator — Learning Portal',
      '/assessments': 'Assessments — Learning Portal',
      '/library': 'My Library — Learning Portal',
    };
    document.title = titles[pathname] ?? 'Learning Portal';
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-sm font-semibold">Supercharging Node.js</span>
              <span className="text-xs text-muted-foreground">Learning Portal</span>
            </span>
          </Link>
          <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto lg:ml-0">
            <RigorSwitch />
          </div>
        </div>
        <nav aria-label="Primary mobile" className="border-t px-2 py-1 lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm',
                    isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                  )
                }
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t bg-muted/40">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="font-medium text-foreground">About the author</p>
            <p>
              Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and
              ACTA-certified Technical Trainer based in Singapore. He works at the intersection
              of agentic AI engineering and cybersecurity operations, designing secure,
              AI-augmented systems for high-stakes environments. Through training in Singapore
              and regulated industries, he helps engineers and technical leaders move from
              experimental AI pilots to resilient production systems.
            </p>
            <p className="flex items-center gap-1.5">
              <PlaneTakeoff className="h-4 w-4" aria-hidden="true" />
              Case study: the AeroDesk airline API — illustrative sample data throughout.
            </p>
          </div>
          <div className="space-y-1">
            <p>
              Code: MIT License · Text &amp; figures: CC BY-SA 4.0 · Draft Edition
            </p>
            <p>Node.js 22 LTS · Express 5 · Sequelize 6 · TypeScript 5</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
