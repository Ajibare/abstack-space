'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { apiData } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  Loader,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface Note {
  id: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  authorPlatformAdminId: string | null;
}

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  assigneePlatformAdminId: string | null;
  organization: { id: string; name: string; slug: string } | null;
  notes: Note[];
}

interface Admin {
  id: string;
  role: string;
  status: string;
  user: { name: string | null; email: string | null };
}

export default function SupportTicketPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [assignee, setAssignee] = useState('');
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ticket = useQuery<Ticket>({
    queryKey: ['admin', 'support', params.id],
    queryFn: async () => {
      const data = await apiData<Ticket>(`/admin/support-tickets/${params.id}`);
      setStatus(data.status);
      setPriority(data.priority);
      setAssignee(data.assigneePlatformAdminId ?? '');
      return data;
    },
  });

  const admins = useQuery<Admin[]>({
    queryKey: ['admin', 'administrators', 'options'],
    queryFn: () => apiData<Admin[]>('/admin/administrators'),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'support'] });
  };

  const update = useMutation({
    mutationFn: () =>
      apiData(`/admin/support-tickets/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          priority,
          assigneePlatformAdminId: assignee || null,
        }),
      }),
    onSuccess: () => {
      setMessage('Ticket updated.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not update the ticket.');
      setMessage(null);
    },
  });

  const addNote = useMutation({
    mutationFn: () =>
      apiData(`/admin/support-tickets/${params.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ body: note, isInternal: internal }),
      }),
    onSuccess: () => {
      setNote('');
      setMessage('Note added.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not add the note.');
      setMessage(null);
    },
  });

  return (
    <div className="space-y-6">
      <Link
        href="/support"
        className="inline-flex items-center gap-1 text-sm font-medium text-slate hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Support
      </Link>

      {ticket.isError ? <Alert tone="danger">{(ticket.error as Error).message}</Alert> : null}
      {ticket.isLoading ? <Loader /> : null}

      {ticket.data ? (
        <>
          <PageHeader
            title={ticket.data.subject}
            description={
              ticket.data.organization
                ? `${ticket.data.organization.name} · created ${formatDateTime(ticket.data.createdAt)}`
                : `Platform ticket · created ${formatDateTime(ticket.data.createdAt)}`
            }
            actions={
              <Badge
                tone={
                  ticket.data.priority === 'URGENT'
                    ? 'danger'
                    : ticket.data.priority === 'HIGH'
                      ? 'warning'
                      : 'info'
                }
              >
                {ticket.data.priority}
              </Badge>
            }
          />

          {message ? <Alert tone="success">{message}</Alert> : null}
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="text-base font-semibold text-ink">Description</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate">
                {ticket.data.description}
              </p>

              <h2 className="mt-6 text-base font-semibold text-ink">Conversation</h2>
              <div className="mt-3 space-y-3">
                {ticket.data.notes.length === 0 ? (
                  <p className="text-sm text-slate">No notes yet.</p>
                ) : (
                  ticket.data.notes.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-md border border-border bg-slate-50 p-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate">
                        <span>
                          {entry.isInternal ? 'Internal note' : 'Customer-visible'}
                        </span>
                        <span>{formatDateTime(entry.createdAt)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-ink">{entry.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                className="mt-5 space-y-3"
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  addNote.mutate();
                }}
              >
                <Field label="Add a note">
                  <Textarea
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    required
                  />
                </Field>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={internal}
                    onChange={(event) => setInternal(event.target.checked)}
                  />
                  Internal only
                </label>
                <Button type="submit" disabled={addNote.isPending || !note.trim()}>
                  {addNote.isPending ? 'Adding…' : 'Add note'}
                </Button>
              </form>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Ticket state</h2>
              <div className="mt-4 space-y-3">
                <Field label="Status">
                  <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="WAITING_ON_CUSTOMER">Waiting on customer</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </Select>
                </Field>
                <Field label="Priority">
                  <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
                    <option value="LOW">Low</option>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </Select>
                </Field>
                <Field label="Assignee">
                  <Select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
                    <option value="">Unassigned</option>
                    {(admins.data ?? [])
                      .filter((admin) => admin.status === 'ACTIVE')
                      .map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.user.name ?? admin.user.email ?? admin.id}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Button
                  className="w-full"
                  disabled={update.isPending}
                  onClick={() => update.mutate()}
                >
                  {update.isPending ? 'Saving…' : 'Save changes'}
                </Button>
              </div>

              <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate">Status</dt>
                  <dd className="font-medium text-ink">{ticket.data.status}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate">Updated</dt>
                  <dd className="font-medium text-ink">{formatDateTime(ticket.data.updatedAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate">Closed</dt>
                  <dd className="font-medium text-ink">{formatDateTime(ticket.data.closedAt)}</dd>
                </div>
                {ticket.data.organization ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate">Organisation</dt>
                    <dd>
                      <Link
                        href={`/organisations/${ticket.data.organization.id}`}
                        className="font-medium text-primary-700 hover:underline"
                      >
                        {ticket.data.organization.name}
                      </Link>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
