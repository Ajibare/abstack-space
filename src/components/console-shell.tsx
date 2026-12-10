'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  CreditCard,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { usePlatformAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Loader } from '@/components/ui';

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission: string;
}

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
        permission: 'platform:dashboard:read',
      },
    ],
  },
  {
    label: 'Customers',
    items: [
      {
        label: 'Organisations',
        href: '/organisations',
        icon: Building2,
        permission: 'customers:read',
      },
      { label: 'Users', href: '/users', icon: Users, permission: 'users:read' },
    ],
  },
  {
    label: 'Billing',
    items: [
      { label: 'Plans', href: '/plans', icon: Layers, permission: 'plans:read' },
      {
        label: 'Subscriptions',
        href: '/subscriptions',
        icon: CreditCard,
        permission: 'subscriptions:read',
      },
    ],
  },
  {
    label: 'Engagement',
    items: [
      {
        label: 'Announcements',
        href: '/announcements',
        icon: Megaphone,
        permission: 'announcements:read',
      },
      {
        label: 'Support',
        href: '/support',
        icon: LifeBuoy,
        permission: 'support:read',
      },
    ],
  },
  {
    label: 'Governance',
    items: [
      { label: 'Audit log', href: '/audit', icon: ScrollText, permission: 'audit:read' },
      {
        label: 'Administrators',
        href: '/administrators',
        icon: UserCog,
        permission: 'administrators:read',
      },
    ],
  },
];

const allHrefs = groups.flatMap((group) => group.items.map((item) => item.href));

export function ConsoleShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, loading, can, signOut } = usePlatformAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !profile) router.replace('/sign-in');
  }, [loading, profile, router]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader label="Loading platform console…" />
      </div>
    );
  }
  if (!profile) return null;

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  const isActive = (href: string) => {
    if (pathname === href) return true;
    if (!pathname.startsWith(`${href}/`)) return false;
    return !allHrefs.some(
      (other) =>
        other.length > href.length &&
        other.startsWith(`${href}/`) &&
        (pathname === other || pathname.startsWith(`${other}/`)),
    );
  };

  const navigation = (
    <nav className="flex-1 overflow-y-auto p-4">
      {visibleGroups.map((group) => (
        <div key={group.label} className="mb-6">
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive(item.href)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-border bg-surface md:flex">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-600 text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">Platform console</p>
            <p className="truncate text-xs text-slate">Pharmacy Stock Intelligence</p>
          </div>
        </div>
        {navigation}
        <div className="border-t border-border p-4">
          <p className="truncate text-sm font-medium text-ink">{profile.name ?? 'Administrator'}</p>
          <p className="truncate text-xs text-slate">{profile.roleLabel}</p>
          <p className="truncate text-xs text-slate">{profile.email}</p>
          <button
            type="button"
            onClick={() => signOut()}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-danger"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold">Platform console</span>
          </div>
          <span className="text-xs text-slate">{profile.roleLabel}</span>
        </header>
        <main className="mx-auto max-w-7xl p-4 md:p-8">{children}</main>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 h-full w-full bg-ink/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-semibold">Platform console</span>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMenuOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {navigation}
            <div className="border-t border-border p-4">
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
