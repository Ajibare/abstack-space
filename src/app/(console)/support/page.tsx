'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Plus, Search } from 'lucide-react';
import { apiData, apiRequest } from '@/lib/api';
import { formatDate } from '@/lib/utils';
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

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  organization: { id: string; name: string; slug: string } | null;
  _count: { notes: number };
}

interface Organisation {
  id: string;
  name: string;
}

function priorityTone(priority: string) {
  if (priority === 'URGENT') return 'danger' as const;
  if (priority === 'HIGH') return 'warning' as const;
  if (priority === 'LOW') return 'neutral' as const;
  return 'info' as const;
}

export default function SupportPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState({
    organizationId: '',
    subject: '',
    description: '',
    priority: 'NORMAL',
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const tickets = useQuery({
    queryKey: ['admin', 'support', appliedSearch, status, priority],
    queryFn: () =>
      apiRequest<Ticket[]>(
        `/admin/support-tickets?limit=50${appliedSearch ? `&search=${encodeURIComponent(appliedSearch)}` : ''}${status ? `&status=${status}` : ''}${priority ? `&priority=${priority}` : ''}`,
      ),
  });

  const organisations = useQuery({
    queryKey: ['admin', 'organisations', 'options'],
    queryFn: () => apiRequest<Organisation[]>('/admin/organisations?limit=100'),
  });

  const create = useMutation({
    mutationFn: () =>
      apiData('/admin/support-tickets', {
        method: 'POST',
        body: JSON.stringify({
          organizationId: form.organizationId || undefined,
          subject: form.subject,
          description: form.description,
          priority: form.priority,
        }),
      }),
    onSuccess: () => {
      setMessage('Support ticket created.');
      setError(null);
      setExpanded(false);
      setForm({ organizationId: '', subject: '', description: '', priority: 'NORMAL' });
      queryClient.invalidateQueries({ queryKey: ['admin', 'support'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not create the ticket.');
      setMessage(null);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support"
        description="Tickets raised by or on behalf of customer workspaces."
        actions={
          <Button onClick={() => setExpanded((value) => !value)}>
            <Plus className="h-4 w-4" />
            New ticket
          </Button>
        }
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {expanded ? (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-ink">Log a support ticket</h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              create.mutate();
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Organisation" hint="Optional for platform-wide issues.">
                <Select
                  value={form.organizationId}
                  onChange={(event) => setForm({ ...form, organizationId: event.target.value })}
                >
                  <option value="">No organisation</option>
                  {(organisations.data?.data ?? []).map((organisation) => (
                    <option key={organisation.id} value={organisation.id}>
                      {organisation.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Priority">
                <Select
                  value={form.priority}
                  onChange={(event) => setForm({ ...form, priority: event.target.value })}
                >
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </Select>
              </Field>
            </div>
            <Field label="Subject">
              <Input
                value={form.subject}
                onChange={(event) => setForm({ ...form, subject: event.target.value })}
                required
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={4}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                required
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Creating…' : 'Create ticket'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setExpanded(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedSearch(search.trim());
          }}
        >
          <div className="min-w-56 flex-1">
            <Input
              placeholder="Search subject, description or organisation"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            className="w-48"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="WAITING_ON_CUSTOMER">Waiting on customer</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </Select>
          <Select
            className="w-40"
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
          >
            <option value="">All priorities</option>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </Select>
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      </Card>

      {tickets.isError ? <Alert tone="danger">{(tickets.error as Error).message}</Alert> : null}
      {tickets.isLoading ? <Loader /> : null}

      {tickets.data ? (
        tickets.data.data.length === 0 ? (
          <EmptyState icon={LifeBuoy} title="No support tickets match" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate">
                  <tr>
                    <th className="px-4 py-3 font-medium">Ticket</th>
                    <th className="px-4 py-3 font-medium">Organisation</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Priority</th>
                    <th className="px-4 py-3 font-medium">Notes</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {tickets.data.data.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/support/${ticket.id}`}
                          className="font-medium text-primary-700 hover:underline"
                        >
                          {ticket.subject}
                        </Link>
                        <p className="max-w-md truncate text-xs text-slate">{ticket.description}</p>
                      </td>
                      <td className="px-4 py-3">
                        {ticket.organization?.name ?? (
                          <span className="text-xs text-slate">Platform</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            ticket.status === 'OPEN'
                              ? 'warning'
                              : ticket.status === 'RESOLVED' || ticket.status === 'CLOSED'
                                ? 'success'
                                : 'info'
                          }
                        >
                          {ticket.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                      </td>
                      <td className="px-4 py-3">{ticket._count.notes}</td>
                      <td className="px-4 py-3">{formatDate(ticket.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border px-4 py-3 text-sm text-slate">
              {tickets.data.meta?.total ?? 0} tickets
            </div>
          </Card>
        )
      ) : null}
    </div>
  );
}
