'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { apiData, apiRequest } from '@/lib/api';
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  Loader,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface Organisation {
  id: string;
  name: string;
  status: string;
}

interface Created {
  id: string;
}

export default function NewAnnouncementPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'ALL_ORGANISATIONS',
    publishAt: '',
    expiresAt: '',
    isPinned: false,
  });
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const organisations = useQuery({
    queryKey: ['admin', 'organisations', 'options'],
    queryFn: () => apiRequest<Organisation[]>('/admin/organisations?limit=100&status=ACTIVE'),
  });

  const create = useMutation({
    mutationFn: () =>
      apiData<Created>('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          body: form.body,
          audience: form.audience,
          targetOrganizationIds:
            form.audience === 'SELECTED_ORGANISATIONS' ? targetIds : undefined,
          publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : undefined,
          expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : undefined,
          isPinned: form.isPinned,
        }),
      }),
    onSuccess: (created) => {
      router.push(`/announcements/${created.id}`);
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not create the announcement.');
    },
  });

  return (
    <div className="space-y-6">
      <Link
        href="/announcements"
        className="inline-flex items-center gap-1 text-sm font-medium text-slate hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Announcements
      </Link>

      <PageHeader
        title="New announcement"
        description="Draft the message now; publish it when you are ready."
      />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Card className="p-5">
        <form
          className="space-y-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <Field label="Title">
            <Input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              maxLength={180}
              required
            />
          </Field>
          <Field label="Body" hint="Plain text is shown in the What's new feed.">
            <Textarea
              rows={8}
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              maxLength={20000}
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Audience">
              <Select
                value={form.audience}
                onChange={(event) => setForm({ ...form, audience: event.target.value })}
              >
                <option value="ALL_ORGANISATIONS">All organisations</option>
                <option value="SELECTED_ORGANISATIONS">Selected organisations</option>
              </Select>
            </Field>
            <Field label="Publish at" hint="Leave blank to publish manually later.">
              <Input
                type="datetime-local"
                value={form.publishAt}
                onChange={(event) => setForm({ ...form, publishAt: event.target.value })}
              />
            </Field>
            <Field label="Expires at" hint="Optional.">
              <Input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
              />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={(event) => setForm({ ...form, isPinned: event.target.checked })}
            />
            Pin to the top of the feed
          </label>

          {form.audience === 'SELECTED_ORGANISATIONS' ? (
            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                Select organisations ({targetIds.length} selected)
              </p>
              {organisations.isLoading ? <Loader /> : null}
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-border p-3">
                {(organisations.data?.data ?? []).map((organisation) => (
                  <label key={organisation.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={targetIds.includes(organisation.id)}
                      onChange={(event) =>
                        setTargetIds(
                          event.target.checked
                            ? [...targetIds, organisation.id]
                            : targetIds.filter((id) => id !== organisation.id),
                        )
                      }
                    />
                    {organisation.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Saving…' : 'Save draft'}
            </Button>
            <Link href="/announcements">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
