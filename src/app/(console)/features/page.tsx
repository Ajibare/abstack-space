'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiData } from '@/lib/api';
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  Loader,
  PageHeader,
} from '@/components/ui';

interface Feature {
  id: string;
  key: string;
  name: string;
  description: string | null;
  group: string | null;
  _count: { plans: number; overrides: number };
}

interface FeatureForm {
  id: string | null;
  key: string;
  name: string;
  description: string;
  group: string;
}

const empty: FeatureForm = {
  id: null,
  key: '',
  name: '',
  description: '',
  group: '',
};

export default function FeaturesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FeatureForm>(empty);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const features = useQuery<Feature[]>({
    queryKey: ['admin', 'features'],
    queryFn: () => apiData<Feature[]>('/admin/features'),
  });

  const save = useMutation({
    mutationFn: () => {
      const body = JSON.stringify({
        key: form.key,
        name: form.name,
        description: form.description || undefined,
        group: form.group || undefined,
      });
      return form.id
        ? apiData(`/admin/features/${form.id}`, { method: 'PATCH', body })
        : apiData('/admin/features', { method: 'POST', body });
    },
    onSuccess: () => {
      setForm(empty);
      setError(null);
      setMessage('Feature saved.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'features'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not save the feature.');
      setMessage(null);
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiData(`/admin/features/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      setMessage('Feature deleted.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'features'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not delete the feature.');
      setMessage(null);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Features"
        description="Capabilities that plans and organisation overrides can enable."
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              {form.id ? 'Edit feature' : 'New feature'}
            </h2>
            {form.id ? (
              <Button size="sm" variant="ghost" onClick={() => setForm(empty)}>
                Cancel
              </Button>
            ) : null}
          </div>
          <form
            className="mt-4 space-y-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Name">
              <Input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
            </Field>
            <Field label="Key" hint="Lowercase, dot-separated, for example reports.advanced.">
              <Input
                value={form.key}
                onChange={(event) => setForm({ ...form, key: event.target.value.toLowerCase() })}
                required
              />
            </Field>
            <Field label="Group">
              <Input
                value={form.group}
                onChange={(event) => setForm({ ...form, group: event.target.value })}
                placeholder="Reports"
              />
            </Field>
            <Field label="Description">
              <Input
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <Button type="submit" disabled={save.isPending}>
              <Plus className="h-4 w-4" />
              {save.isPending ? 'Saving…' : 'Save feature'}
            </Button>
          </form>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-ink">Feature catalogue</h2>
          {features.isLoading ? <Loader /> : null}
          {features.isError ? (
            <Alert tone="danger">{(features.error as Error).message}</Alert>
          ) : null}
          <div className="mt-3 divide-y divide-border">
            {(features.data ?? []).map((feature) => (
              <div key={feature.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{feature.name}</p>
                  <p className="text-xs text-slate">
                    {feature.key}
                    {feature.group ? ` · ${feature.group}` : ''}
                  </p>
                  {feature.description ? (
                    <p className="mt-1 text-xs text-slate">{feature.description}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate">
                  <span>
                    {feature._count.plans} plans · {feature._count.overrides} overrides
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setForm({
                        id: feature.id,
                        key: feature.key,
                        name: feature.name,
                        description: feature.description ?? '',
                        group: feature.group ?? '',
                      })
                    }
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete feature ${feature.name}?`)) {
                        remove.mutate(feature.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-danger" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
