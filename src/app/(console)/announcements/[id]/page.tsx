'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Archive, Send, Trash2 } from 'lucide-react';
import { apiData, apiRequest } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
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

interface Announcement {
  id: string;
  title: string;
  body: string;
  status: string;
  audience: string;
  publishAt: string | null;
  expiresAt: string | null;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  targets: {
    organizationId: string;
    organization: { id: string; name: string; slug: string };
  }[];
  reads: {
    id: string;
    readAt: string;
    user: { id: string; name: string | null; email: string | null } | null;
    organization: { id: string; name: string } | null;
  }[];
  stats: { eligibleOrganisations: number; readCount: number; readRate: number };
}

interface Organisation {
  id: string;
  name: string;
}

function toLocalInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

export default function AnnouncementDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'ALL_ORGANISATIONS',
    publishAt: '',
    expiresAt: '',
    isPinned: false,
  });
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const announcement = useQuery<Announcement>({
    queryKey: ['admin', 'announcement', params.id],
    queryFn: () => apiData<Announcement>(`/admin/announcements/${params.id}`),
  });

  useEffect(() => {
    if (!announcement.data) return;
    setForm({
      title: announcement.data.title,
      body: announcement.data.body,
      audience: announcement.data.audience,
      publishAt: toLocalInput(announcement.data.publishAt),
      expiresAt: toLocalInput(announcement.data.expiresAt),
      isPinned: announcement.data.isPinned,
    });
    setTargetIds(announcement.data.targets.map((target) => target.organizationId));
  }, [announcement.data]);

  const organisations = useQuery({
    queryKey: ['admin', 'organisations', 'options'],
    queryFn: () => apiRequest<Organisation[]>('/admin/organisations?limit=100&status=ACTIVE'),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'announcement', params.id] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'announcements'] });
  };

  const save = useMutation({
    mutationFn: () =>
      apiData(`/admin/announcements/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: form.title,
          body: form.body,
          audience: form.audience,
          targetOrganizationIds:
            form.audience === 'SELECTED_ORGANISATIONS' ? targetIds : [],
          publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null,
          expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
          isPinned: form.isPinned,
        }),
      }),
    onSuccess: () => {
      setMessage('Announcement saved.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not save the announcement.');
      setMessage(null);
    },
  });

  const publish = useMutation({
    mutationFn: () =>
      apiData(`/admin/announcements/${params.id}/publish`, {
        method: 'POST',
        body: JSON.stringify({
          publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : undefined,
        }),
      }),
    onSuccess: () => {
      setMessage('Announcement published.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not publish the announcement.');
      setMessage(null);
    },
  });

  const archive = useMutation({
    mutationFn: () =>
      apiData(`/admin/announcements/${params.id}/archive`, { method: 'POST' }),
    onSuccess: () => {
      setMessage('Announcement archived.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not archive the announcement.');
      setMessage(null);
    },
  });

  const remove = useMutation({
    mutationFn: () => apiData(`/admin/announcements/${params.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      router.push('/announcements');
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not delete the announcement.');
      setMessage(null);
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

      {announcement.isError ? (
        <Alert tone="danger">{(announcement.error as Error).message}</Alert>
      ) : null}
      {announcement.isLoading ? <Loader /> : null}

      {announcement.data ? (
        <>
          <PageHeader
            title={announcement.data.title}
            description={`Created ${formatDateTime(announcement.data.createdAt)} · updated ${formatDateTime(announcement.data.updatedAt)}`}
            actions={
              <>
                <Badge
                  tone={
                    announcement.data.status === 'PUBLISHED'
                      ? 'success'
                      : announcement.data.status === 'DRAFT'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {announcement.data.status}
                </Badge>
                {announcement.data.status !== 'ARCHIVED' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={archive.isPending}
                    onClick={() => archive.mutate()}
                  >
                    <Archive className="h-4 w-4" />
                    Archive
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm('Delete this announcement permanently?')) {
                      remove.mutate();
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 text-danger" />
                </Button>
              </>
            }
          />

          {message ? <Alert tone="success">{message}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-slate">Reads</p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {announcement.data.stats.readCount}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-slate">Eligible organisations</p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {announcement.data.stats.eligibleOrganisations}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-slate">Read rate</p>
              <p className="mt-1 text-2xl font-semibold text-ink">
                {announcement.data.stats.readRate}%
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="text-base font-semibold text-ink">Content</h2>
              <form
                className="mt-4 space-y-4"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  save.mutate();
                }}
              >
                <Field label="Title">
                  <Input
                    value={form.title}
                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                    required
                  />
                </Field>
                <Field label="Body">
                  <Textarea
                    rows={8}
                    value={form.body}
                    onChange={(event) => setForm({ ...form, body: event.target.value })}
                    required
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Audience">
                    <Select
                      value={form.audience}
                      onChange={(event) => setForm({ ...form, audience: event.target.value })}
                    >
                      <option value="ALL_ORGANISATIONS">All organisations</option>
                      <option value="SELECTED_ORGANISATIONS">Selected organisations</option>
                    </Select>
                  </Field>
                  <label className="flex items-end gap-2 pb-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={form.isPinned}
                      onChange={(event) => setForm({ ...form, isPinned: event.target.checked })}
                    />
                    Pinned
                  </label>
                  <Field label="Publish at" hint="Used when you publish.">
                    <Input
                      type="datetime-local"
                      value={form.publishAt}
                      onChange={(event) => setForm({ ...form, publishAt: event.target.value })}
                    />
                  </Field>
                  <Field label="Expires at">
                    <Input
                      type="datetime-local"
                      value={form.expiresAt}
                      onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
                    />
                  </Field>
                </div>

                {form.audience === 'SELECTED_ORGANISATIONS' ? (
                  <div>
                    <p className="mb-2 text-sm font-medium text-ink">
                      Selected organisations ({targetIds.length})
                    </p>
                    <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border border-border p-3">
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

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={save.isPending}>
                    {save.isPending ? 'Saving…' : 'Save changes'}
                  </Button>
                  {announcement.data.status !== 'PUBLISHED' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={publish.isPending}
                      onClick={() => publish.mutate()}
                    >
                      <Send className="h-4 w-4" />
                      {publish.isPending ? 'Publishing…' : 'Publish now'}
                    </Button>
                  ) : null}
                </div>
              </form>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Recent reads</h2>
              <div className="mt-3 divide-y divide-border">
                {announcement.data.reads.length === 0 ? (
                  <EmptyState title="No reads yet" />
                ) : (
                  announcement.data.reads.map((read) => (
                    <div key={read.id} className="py-3 text-sm">
                      <p className="font-medium text-ink">
                        {read.user?.name ?? read.user?.email ?? 'Unknown user'}
                      </p>
                      <p className="text-xs text-slate">
                        {read.organization?.name ?? 'No organisation'} ·{' '}
                        {formatDateTime(read.readAt)}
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
