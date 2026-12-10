'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2 } from 'lucide-react';
import { apiData } from '@/lib/api';
import { formatDate, formatDateTime, formatMoney } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Loader,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface Detail {
  id: string;
  name: string;
  slug: string;
  status: string;
  phone: string | null;
  address: string | null;
  timezone: string;
  currency: string;
  suspendedAt: string | null;
  suspendedReason: string | null;
  createdAt: string;
  _count: {
    memberships: number;
    branches: number;
    products: number;
    sales: number;
    supportTickets: number;
  };
  subscriptions: {
    id: string;
    status: string;
    amount: string | null;
    currency: string;
    billingInterval: string;
    currentPeriodEnd: string | null;
    plan: { name: string } | null;
  }[];
  featureOverrides: {
    featureId: string;
    enabled: boolean;
    limitValue: number | null;
    note: string | null;
    feature: { key: string; name: string };
  }[];
  memberships: {
    userId: string;
    role: string;
    active: boolean;
    status: string;
    user: { id: string; name: string | null; email: string | null; status: string };
  }[];
  supportTickets: {
    id: string;
    subject: string;
    status: string;
    priority: string;
    createdAt: string;
  }[];
  recentPlatformAudit: {
    id: string;
    action: string;
    actorEmail: string | null;
    createdAt: string;
  }[];
}

export default function OrganisationDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('SUSPENDED');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const organisation = useQuery<Detail>({
    queryKey: ['admin', 'organisation', params.id],
    queryFn: () => apiData<Detail>(`/admin/organisations/${params.id}`),
  });

  const updateStatus = useMutation({
    mutationFn: () =>
      apiData(`/admin/organisations/${params.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: reason.trim() || undefined }),
      }),
    onSuccess: () => {
      setMessage('Organisation status updated.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'organisation', params.id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'organisations'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Status update failed.');
      setMessage(null);
    },
  });

  return (
    <div className="space-y-6">
      <Link
        href="/organisations"
        className="inline-flex items-center gap-1 text-sm font-medium text-slate hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Organisations
      </Link>

      {organisation.isError ? (
        <Alert tone="danger">{(organisation.error as Error).message}</Alert>
      ) : null}
      {organisation.isLoading ? <Loader /> : null}

      {organisation.data ? (
        <>
          <PageHeader
            title={organisation.data.name}
            description={`${organisation.data.slug} · created ${formatDate(organisation.data.createdAt)}`}
            actions={
              <Badge
                tone={
                  organisation.data.status === 'ACTIVE'
                    ? 'success'
                    : organisation.data.status === 'SUSPENDED'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {organisation.data.status}
              </Badge>
            }
          />

          {message ? <Alert tone="success">{message}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              ['Members', organisation.data._count.memberships],
              ['Branches', organisation.data._count.branches],
              ['Products', organisation.data._count.products],
              ['Sales', organisation.data._count.sales],
              ['Support tickets', organisation.data._count.supportTickets],
            ].map(([label, value]) => (
              <Card key={label} className="p-4">
                <p className="text-xs uppercase tracking-wide text-slate">{label}</p>
                <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="text-base font-semibold text-ink">Workspace details</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate">Phone</dt>
                  <dd className="font-medium text-ink">{organisation.data.phone ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate">Address</dt>
                  <dd className="font-medium text-ink">{organisation.data.address ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate">Currency / timezone</dt>
                  <dd className="font-medium text-ink">
                    {organisation.data.currency} · {organisation.data.timezone}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate">Suspension</dt>
                  <dd className="font-medium text-ink">
                    {organisation.data.suspendedAt
                      ? `${formatDateTime(organisation.data.suspendedAt)} · ${organisation.data.suspendedReason ?? 'No reason'}`
                      : 'Not suspended'}
                  </dd>
                </div>
              </dl>

              <h3 className="mt-6 text-sm font-semibold text-ink">Subscriptions</h3>
              <div className="mt-2 divide-y divide-border">
                {organisation.data.subscriptions.length === 0 ? (
                  <p className="py-3 text-sm text-slate">No subscription recorded.</p>
                ) : (
                  organisation.data.subscriptions.map((subscription) => (
                    <div key={subscription.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div>
                        <p className="font-medium text-ink">
                          {subscription.plan?.name ?? 'No plan'}
                        </p>
                        <p className="text-xs text-slate">
                          {subscription.billingInterval} ·{' '}
                          {subscription.currentPeriodEnd
                            ? `period ends ${formatDate(subscription.currentPeriodEnd)}`
                            : 'no period end'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-ink">
                          {formatMoney(subscription.amount, subscription.currency)}
                        </p>
                        <Badge tone={subscription.status === 'ACTIVE' ? 'success' : 'neutral'}>
                          {subscription.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <h3 className="mt-6 text-sm font-semibold text-ink">Feature overrides</h3>
              <div className="mt-2 divide-y divide-border">
                {organisation.data.featureOverrides.length === 0 ? (
                  <p className="py-3 text-sm text-slate">Inherits the plan entitlements.</p>
                ) : (
                  organisation.data.featureOverrides.map((override) => (
                    <div key={override.featureId} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-ink">{override.feature.name}</p>
                        <p className="text-xs text-slate">
                          {override.feature.key}
                          {override.note ? ` · ${override.note}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge tone={override.enabled ? 'success' : 'warning'}>
                          {override.enabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                        <p className="mt-1 text-xs text-slate">
                          {override.limitValue === null ? 'Unlimited' : `Limit ${override.limitValue}`}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Manage access</h2>
              <p className="mt-1 text-sm text-slate">
                Suspending a workspace revokes every member session immediately.
              </p>
              <form
                className="mt-4 space-y-3"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  updateStatus.mutate();
                }}
              >
                <Field label="New status">
                  <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="DEACTIVATED">Deactivated</option>
                  </Select>
                </Field>
                <Field label="Reason" hint="Shown in the audit log.">
                  <Textarea
                    rows={3}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Reason for the change"
                  />
                </Field>
                <Button type="submit" variant="danger" disabled={updateStatus.isPending}>
                  {updateStatus.isPending ? 'Applying…' : 'Apply status'}
                </Button>
              </form>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Members</h2>
              <div className="mt-3 divide-y divide-border">
                {organisation.data.memberships.length === 0 ? (
                  <EmptyState icon={Building2} title="No members" />
                ) : (
                  organisation.data.memberships.map((membership) => (
                    <div key={membership.userId} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {membership.user.name ?? 'Unnamed user'}
                        </p>
                        <p className="truncate text-xs text-slate">{membership.user.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-ink">{membership.role}</p>
                        <p className="text-xs text-slate">{membership.user.status}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Platform activity</h2>
              <div className="mt-3 divide-y divide-border">
                {organisation.data.recentPlatformAudit.length === 0 ? (
                  <EmptyState title="No platform activity for this workspace" />
                ) : (
                  organisation.data.recentPlatformAudit.map((entry) => (
                    <div key={entry.id} className="py-3 text-sm">
                      <p className="font-medium text-ink">
                        {entry.action.replaceAll('_', ' ').toLowerCase()}
                      </p>
                      <p className="text-xs text-slate">
                        {entry.actorEmail ?? 'system'} · {formatDateTime(entry.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-ink">Recent support tickets</h2>
            <div className="mt-3 divide-y divide-border">
              {organisation.data.supportTickets.length === 0 ? (
                <p className="py-3 text-sm text-slate">No support tickets.</p>
              ) : (
                organisation.data.supportTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/support/${ticket.id}`}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink">{ticket.subject}</p>
                      <p className="text-xs text-slate">{formatDate(ticket.createdAt)}</p>
                    </div>
                    <Badge tone={ticket.status === 'OPEN' ? 'warning' : 'neutral'}>
                      {ticket.status}
                    </Badge>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
