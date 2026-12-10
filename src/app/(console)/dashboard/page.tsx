'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  CreditCard,
  LifeBuoy,
  Megaphone,
  Users,
} from 'lucide-react';
import { apiData } from '@/lib/api';
import { formatDate, formatDateTime, formatMoney } from '@/lib/utils';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  Loader,
  PageHeader,
  StatCard,
} from '@/components/ui';

interface DashboardData {
  totals: {
    organisations: number;
    users: number;
    memberships: number;
    activeSubscriptions: number;
    openTickets: number;
    publishedAnnouncements: number;
    monthlyRecurringValue: number;
    newOrganisationsLast30Days: number;
    newUsersLast30Days: number;
  };
  organisationsByStatus: Record<string, number>;
  usersByStatus: Record<string, number>;
  recentOrganisations: {
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    _count: { memberships: number; products: number };
  }[];
  recentAudit: {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    actorEmail: string | null;
    createdAt: string;
  }[];
}

export default function DashboardPage() {
  const dashboard = useQuery<DashboardData>({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => apiData<DashboardData>('/admin/dashboard'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform overview"
        description="Customers, subscriptions and operational activity across the platform."
      />

      {dashboard.isError ? (
        <Alert tone="danger" title="Dashboard could not be loaded">
          {(dashboard.error as Error).message}
        </Alert>
      ) : null}

      {dashboard.isLoading ? <Loader /> : null}

      {dashboard.data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Organisations"
              value={dashboard.data.totals.organisations}
              hint={`${dashboard.data.totals.newOrganisationsLast30Days} new in 30 days`}
            />
            <StatCard
              label="Users"
              value={dashboard.data.totals.users}
              hint={`${dashboard.data.totals.newUsersLast30Days} new in 30 days`}
            />
            <StatCard
              label="Active subscriptions"
              value={dashboard.data.totals.activeSubscriptions}
              hint={`${formatMoney(dashboard.data.totals.monthlyRecurringValue)} MRR`}
            />
            <StatCard
              label="Open support tickets"
              value={dashboard.data.totals.openTickets}
              hint={`${dashboard.data.totals.publishedAnnouncements} published announcements`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              {
                href: '/organisations',
                label: 'Organisations',
                icon: Building2,
                value: dashboard.data.organisationsByStatus.ACTIVE ?? 0,
                suffix: 'active',
              },
              {
                href: '/users',
                label: 'Users',
                icon: Users,
                value: dashboard.data.totals.users,
                suffix: 'total',
              },
              {
                href: '/subscriptions',
                label: 'Subscriptions',
                icon: CreditCard,
                value: dashboard.data.totals.activeSubscriptions,
                suffix: 'billable',
              },
              {
                href: '/support',
                label: 'Support',
                icon: LifeBuoy,
                value: dashboard.data.totals.openTickets,
                suffix: 'open',
              },
              {
                href: '/announcements',
                label: 'Announcements',
                icon: Megaphone,
                value: dashboard.data.totals.publishedAnnouncements,
                suffix: 'published',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary-600/40"
                >
                  <Icon className="h-4 w-4 text-primary-600" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-ink">{item.label}</p>
                  <p className="text-xs text-slate">
                    {item.value} {item.suffix}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Recent organisations</h2>
                <Link href="/organisations" className="text-sm font-medium text-primary-700">
                  View all
                </Link>
              </div>
              <div className="mt-4 divide-y divide-border">
                {dashboard.data.recentOrganisations.length === 0 ? (
                  <EmptyState title="No organisations yet" />
                ) : (
                  dashboard.data.recentOrganisations.map((organisation) => (
                    <Link
                      key={organisation.id}
                      href={`/organisations/${organisation.id}`}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {organisation.name}
                        </p>
                        <p className="truncate text-xs text-slate">
                          {organisation._count.memberships} members ·{' '}
                          {organisation._count.products} products ·{' '}
                          {formatDate(organisation.createdAt)}
                        </p>
                      </div>
                      <Badge
                        tone={organisation.status === 'ACTIVE' ? 'success' : 'warning'}
                      >
                        {organisation.status}
                      </Badge>
                    </Link>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Recent platform activity</h2>
                <Link href="/audit" className="text-sm font-medium text-primary-700">
                  Audit log
                </Link>
              </div>
              <div className="mt-4 divide-y divide-border">
                {dashboard.data.recentAudit.length === 0 ? (
                  <EmptyState title="No platform activity yet" />
                ) : (
                  dashboard.data.recentAudit.map((entry) => (
                    <div key={entry.id} className="py-3">
                      <p className="text-sm font-medium text-ink">
                        {entry.action.replaceAll('_', ' ').toLowerCase()}
                      </p>
                      <p className="text-xs text-slate">
                        {entry.entityType}
                        {entry.entityId ? ` · ${entry.entityId}` : ''} ·{' '}
                        {entry.actorEmail ?? 'system'} · {formatDateTime(entry.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
