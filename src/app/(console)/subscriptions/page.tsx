'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Plus } from 'lucide-react';
import { apiData, apiRequest } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Loader,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface Subscription {
  id: string;
  status: string;
  billingInterval: string;
  currency: string;
  amount: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
  notes: string | null;
  organization: { id: string; name: string; slug: string };
  plan: { id: string; name: string; code: string } | null;
}

interface Plan {
  id: string;
  name: string;
  code: string;
}

interface Organisation {
  id: string;
  name: string;
  slug: string;
}

export default function SubscriptionsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState({
    organizationId: '',
    planId: '',
    status: 'ACTIVE',
    billingInterval: 'MONTHLY',
    amount: '',
    currentPeriodEnd: '',
    notes: '',
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const subscriptions = useQuery({
    queryKey: ['admin', 'subscriptions', statusFilter],
    queryFn: () =>
      apiRequest<Subscription[]>(
        `/admin/subscriptions?limit=50${statusFilter ? `&status=${statusFilter}` : ''}`,
      ),
  });

  const plans = useQuery<Plan[]>({
    queryKey: ['admin', 'plans', 'options'],
    queryFn: () => apiData<Plan[]>('/admin/plans'),
  });

  const organisations = useQuery({
    queryKey: ['admin', 'organisations', 'options'],
    queryFn: () => apiRequest<Organisation[]>('/admin/organisations?limit=100'),
  });

  const create = useMutation({
    mutationFn: () =>
      apiData('/admin/subscriptions', {
        method: 'POST',
        body: JSON.stringify({
          organizationId: form.organizationId,
          planId: form.planId || undefined,
          status: form.status,
          billingInterval: form.billingInterval,
          amount: form.amount ? Number(form.amount) : undefined,
          currentPeriodEnd: form.currentPeriodEnd || undefined,
          notes: form.notes || undefined,
        }),
      }),
    onSuccess: () => {
      setMessage('Subscription created.');
      setError(null);
      setExpanded(false);
      setForm({
        organizationId: '',
        planId: '',
        status: 'ACTIVE',
        billingInterval: 'MONTHLY',
        amount: '',
        currentPeriodEnd: '',
        notes: '',
      });
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not create the subscription.');
      setMessage(null);
    },
  });

  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiData(`/admin/subscriptions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      setMessage('Subscription updated.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not update the subscription.');
      setMessage(null);
    },
  });

  const cancel = useMutation({
    mutationFn: (id: string) =>
      apiData(`/admin/subscriptions/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled from the platform console.' }),
      }),
    onSuccess: () => {
      setMessage('Subscription cancelled.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscriptions'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not cancel the subscription.');
      setMessage(null);
    },
  });

  const meta = subscriptions.data?.meta;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions"
        description="Commercial subscription records for every workspace."
        actions={
          <Button onClick={() => setExpanded((value) => !value)}>
            <Plus className="h-4 w-4" />
            New subscription
          </Button>
        }
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {expanded ? (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-ink">Create subscription record</h2>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <Field label="Organisation">
              <Select
                required
                value={form.organizationId}
                onChange={(event) => setForm({ ...form, organizationId: event.target.value })}
              >
                <option value="">Select organisation</option>
                {(organisations.data?.data ?? []).map((organisation) => (
                  <option key={organisation.id} value={organisation.id}>
                    {organisation.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Plan">
              <Select
                value={form.planId}
                onChange={(event) => setForm({ ...form, planId: event.target.value })}
              >
                <option value="">No plan</option>
                {(plans.data ?? []).map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} ({plan.code})
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                <option value="TRIALING">Trialing</option>
                <option value="ACTIVE">Active</option>
                <option value="PAST_DUE">Past due</option>
                <option value="PAUSED">Paused</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="EXPIRED">Expired</option>
              </Select>
            </Field>
            <Field label="Billing interval">
              <Select
                value={form.billingInterval}
                onChange={(event) => setForm({ ...form, billingInterval: event.target.value })}
              >
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </Select>
            </Field>
            <Field label="Amount (NGN)">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value })}
              />
            </Field>
            <Field label="Current period end">
              <Input
                type="date"
                value={form.currentPeriodEnd}
                onChange={(event) => setForm({ ...form, currentPeriodEnd: event.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notes">
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(event) => setForm({ ...form, notes: event.target.value })}
                />
              </Field>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={create.isPending || !form.organizationId}>
                {create.isPending ? 'Creating…' : 'Create subscription'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setExpanded(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-4">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="w-52"
        >
          <option value="">All statuses</option>
          <option value="TRIALING">Trialing</option>
          <option value="ACTIVE">Active</option>
          <option value="PAST_DUE">Past due</option>
          <option value="PAUSED">Paused</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
        </Select>
      </Card>

      {subscriptions.isError ? (
        <Alert tone="danger">{(subscriptions.error as Error).message}</Alert>
      ) : null}
      {subscriptions.isLoading ? <Loader /> : null}

      {subscriptions.data ? (
        subscriptions.data.data.length === 0 ? (
          <EmptyState icon={CreditCard} title="No subscriptions found" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate">
                  <tr>
                    <th className="px-4 py-3 font-medium">Organisation</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Renews</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {subscriptions.data.data.map((subscription) => (
                    <tr key={subscription.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/organisations/${subscription.organization.id}`}
                          className="font-medium text-primary-700 hover:underline"
                        >
                          {subscription.organization.name}
                        </Link>
                        <p className="text-xs text-slate">{subscription.organization.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        {subscription.plan?.name ?? 'No plan'}
                        <p className="text-xs text-slate">{subscription.billingInterval}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            subscription.status === 'ACTIVE'
                              ? 'success'
                              : subscription.status === 'TRIALING'
                                ? 'info'
                                : subscription.status === 'PAST_DUE'
                                  ? 'warning'
                                  : 'neutral'
                          }
                        >
                          {subscription.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {formatMoney(subscription.amount, subscription.currency)}
                      </td>
                      <td className="px-4 py-3">{formatDate(subscription.currentPeriodEnd)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {subscription.status === 'CANCELLED' ? null : (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={cancel.isPending}
                              onClick={() => {
                                if (window.confirm('Cancel this subscription?')) {
                                  cancel.mutate(subscription.id);
                                }
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                          <Select
                            className="h-8 w-32 text-xs"
                            value={subscription.status}
                            disabled={update.isPending}
                            onChange={(event) =>
                              update.mutate({ id: subscription.id, status: event.target.value })
                            }
                          >
                            <option value="TRIALING">Trialing</option>
                            <option value="ACTIVE">Active</option>
                            <option value="PAST_DUE">Past due</option>
                            <option value="PAUSED">Paused</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="EXPIRED">Expired</option>
                          </Select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-slate">
              <span>{meta?.total ?? 0} subscriptions</span>
              <span>
                Showing {subscriptions.data.data.length} of page {meta?.page ?? 1} of{' '}
                {meta?.totalPages ?? 1}
              </span>
            </div>
          </Card>
        )
      ) : null}
    </div>
  );
}
