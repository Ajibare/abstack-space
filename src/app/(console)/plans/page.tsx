'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { apiData } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Loader,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface Feature {
  id: string;
  key: string;
  name: string;
  group: string | null;
}

interface Plan {
  id: string;
  name: string;
  code: string;
  description: string | null;
  status: string;
  currency: string;
  monthlyPrice: string | null;
  yearlyPrice: string | null;
  trialDays: number;
  isPublic: boolean;
  sortOrder: number;
  features: { featureId: string; feature: Feature }[];
  _count: { subscriptions: number };
}

interface FormState {
  id: string | null;
  name: string;
  code: string;
  description: string;
  status: string;
  monthlyPrice: string;
  yearlyPrice: string;
  trialDays: string;
  isPublic: boolean;
  sortOrder: string;
  featureIds: string[];
}

const emptyForm: FormState = {
  id: null,
  name: '',
  code: '',
  description: '',
  status: 'DRAFT',
  monthlyPrice: '',
  yearlyPrice: '',
  trialDays: '14',
  isPublic: true,
  sortOrder: '0',
  featureIds: [],
};

export default function PlansPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plans = useQuery<Plan[]>({
    queryKey: ['admin', 'plans'],
    queryFn: () => apiData<Plan[]>('/admin/plans'),
  });
  const features = useQuery<Feature[]>({
    queryKey: ['admin', 'features'],
    queryFn: () => apiData<Feature[]>('/admin/features'),
  });

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: form.name,
        code: form.code,
        description: form.description || undefined,
        status: form.status,
        monthlyPrice: form.monthlyPrice ? Number(form.monthlyPrice) : undefined,
        yearlyPrice: form.yearlyPrice ? Number(form.yearlyPrice) : undefined,
        trialDays: Number(form.trialDays || 0),
        isPublic: form.isPublic,
        sortOrder: Number(form.sortOrder || 0),
      };
      const plan = form.id
        ? await apiData<Plan>(`/admin/plans/${form.id}`, {
            method: 'PATCH',
            body: JSON.stringify(body),
          })
        : await apiData<Plan>('/admin/plans', {
            method: 'POST',
            body: JSON.stringify(body),
          });
      await apiData(`/admin/plans/${plan.id}/features`, {
        method: 'PUT',
        body: JSON.stringify({
          features: form.featureIds.map((featureId) => ({ featureId, enabled: true })),
        }),
      });
      return plan;
    },
    onSuccess: () => {
      setMessage(form.id ? 'Plan updated.' : 'Plan created.');
      setError(null);
      setShowForm(false);
      setForm(emptyForm);
      queryClient.invalidateQueries({ queryKey: ['admin', 'plans'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not save the plan.');
      setMessage(null);
    },
  });

  const startEdit = (plan: Plan) => {
    setForm({
      id: plan.id,
      name: plan.name,
      code: plan.code,
      description: plan.description ?? '',
      status: plan.status,
      monthlyPrice: plan.monthlyPrice ?? '',
      yearlyPrice: plan.yearlyPrice ?? '',
      trialDays: String(plan.trialDays),
      isPublic: plan.isPublic,
      sortOrder: String(plan.sortOrder),
      featureIds: plan.features.map((entry) => entry.featureId),
    });
    setShowForm(true);
    setMessage(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plans"
        description="Commercial plans, pricing and the features each plan includes."
        actions={
          <Button
            onClick={() => {
              setForm(emptyForm);
              setShowForm(true);
              setMessage(null);
              setError(null);
            }}
          >
            <Plus className="h-4 w-4" />
            New plan
          </Button>
        }
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {showForm ? (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-ink">
            {form.id ? 'Edit plan' : 'Create plan'}
          </h2>
          <form
            className="mt-4 space-y-4"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Plan name">
                <Input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </Field>
              <Field label="Plan code" hint="Uppercase identifier, for example GROWTH.">
                <Input
                  value={form.code}
                  onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
                  required
                />
              </Field>
              <Field label="Monthly price (NGN)">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.monthlyPrice}
                  onChange={(event) => setForm({ ...form, monthlyPrice: event.target.value })}
                />
              </Field>
              <Field label="Yearly price (NGN)">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.yearlyPrice}
                  onChange={(event) => setForm({ ...form, yearlyPrice: event.target.value })}
                />
              </Field>
              <Field label="Trial days">
                <Input
                  type="number"
                  min="0"
                  max="365"
                  value={form.trialDays}
                  onChange={(event) => setForm({ ...form, trialDays: event.target.value })}
                />
              </Field>
              <Field label="Status">
                <Select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="ACTIVE">Active</option>
                  <option value="ARCHIVED">Archived</option>
                </Select>
              </Field>
              <Field label="Sort order">
                <Input
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
                />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.isPublic}
                  onChange={(event) => setForm({ ...form, isPublic: event.target.checked })}
                />
                Publicly listed
              </label>
            </div>
            <Field label="Description">
              <Textarea
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Included features</p>
              <div className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2">
                {(features.data ?? []).map((feature) => (
                  <label key={feature.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={form.featureIds.includes(feature.id)}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          featureIds: event.target.checked
                            ? [...form.featureIds, feature.id]
                            : form.featureIds.filter((id) => id !== feature.id),
                        })
                      }
                    />
                    <span>
                      <span className="font-medium text-ink">{feature.name}</span>
                      <span className="block text-xs text-slate">{feature.key}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : 'Save plan'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {plans.isError ? <Alert tone="danger">{(plans.error as Error).message}</Alert> : null}
      {plans.isLoading ? <Loader /> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        {(plans.data ?? []).map((plan) => (
          <Card key={plan.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-ink">{plan.name}</h2>
                <p className="text-xs text-slate">{plan.code}</p>
              </div>
              <Badge
                tone={
                  plan.status === 'ACTIVE'
                    ? 'success'
                    : plan.status === 'DRAFT'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {plan.status}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-slate">{plan.description ?? 'No description.'}</p>
            <div className="mt-4 text-sm">
              <p className="text-xl font-semibold text-ink">
                {formatMoney(plan.monthlyPrice, plan.currency)}
                <span className="text-xs font-normal text-slate"> / month</span>
              </p>
              <p className="text-xs text-slate">
                {formatMoney(plan.yearlyPrice, plan.currency)} / year · {plan.trialDays} trial days
              </p>
            </div>
            <div className="mt-4 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-slate">Features</p>
              <ul className="mt-1 space-y-1 text-sm text-ink">
                {plan.features.length === 0 ? (
                  <li className="text-slate">No features assigned.</li>
                ) : (
                  plan.features.map((entry) => <li key={entry.featureId}>· {entry.feature.name}</li>)
                )}
              </ul>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-slate">
              <span>{plan._count.subscriptions} subscriptions</span>
              <Button size="sm" variant="outline" onClick={() => startEdit(plan)}>
                <Pencil className="h-3 w-3" />
                Edit
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
