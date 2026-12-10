'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldCheck, UserPlus } from 'lucide-react';
import { apiData, apiEnvelope } from '@/lib/api';
import { usePlatformAuth } from '@/lib/auth';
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
} from '@/components/ui';

interface Administrator {
  id: string;
  userId: string;
  role: string;
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    status: string;
    lastLoginAt: string | null;
  };
}

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  createdAt: string;
}

const roles = [
  ['SUPER_ADMIN', 'Super admin'],
  ['PLATFORM_ADMIN', 'Platform admin'],
  ['SUPPORT_ADMIN', 'Support admin'],
  ['BILLING_ADMIN', 'Billing admin'],
  ['READ_ONLY_ADMIN', 'Read-only admin'],
] as const;

export default function AdministratorsPage() {
  const { profile, can } = usePlatformAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [invite, setInvite] = useState({ email: '', name: '', role: 'PLATFORM_ADMIN' });
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const administrators = useQuery<Administrator[]>({
    queryKey: ['admin', 'administrators', appliedSearch],
    queryFn: () =>
      apiData<Administrator[]>(
        `/admin/administrators${appliedSearch ? `?search=${encodeURIComponent(appliedSearch)}` : ''}`,
      ),
  });

  const invitations = useQuery<Invitation[]>({
    queryKey: ['admin', 'administrators', 'invitations'],
    queryFn: () => apiData<Invitation[]>('/admin/administrators/invitations'),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'administrators'] });
  };

  const sendInvite = useMutation({
    mutationFn: () =>
      apiEnvelope<Invitation>('/admin/administrators/invitations', {
        method: 'POST',
        body: JSON.stringify({
          email: invite.email,
          name: invite.name || undefined,
          role: invite.role,
        }),
      }),
    onSuccess: (created) => {
      setMessage('Invitation sent.');
      setInviteLink(
        typeof created.devInviteUrl === 'string' ? created.devInviteUrl : null,
      );
      setError(null);
      setInvite({ email: '', name: '', role: 'PLATFORM_ADMIN' });
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not send the invitation.');
      setMessage(null);
      setInviteLink(null);
    },
  });

  const revoke = useMutation({
    mutationFn: (id: string) =>
      apiData(`/admin/administrators/invitations/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setMessage('Invitation revoked.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not revoke the invitation.');
      setMessage(null);
    },
  });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, string> }) =>
      apiData(`/admin/administrators/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      setMessage('Administrator updated.');
      setError(null);
      refresh();
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not update the administrator.');
      setMessage(null);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administrators"
        description="Platform console access is invitation-only."
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {inviteLink ? (
        <Alert tone="info" title="Development invitation link">
          <p className="break-all font-mono text-xs">{inviteLink}</p>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {can('administrators:manage') ? (
          <Card className="p-5">
            <h2 className="text-base font-semibold text-ink">Invite administrator</h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                sendInvite.mutate();
              }}
            >
              <Field label="Email">
                <Input
                  type="email"
                  value={invite.email}
                  onChange={(event) => setInvite({ ...invite, email: event.target.value })}
                  required
                />
              </Field>
              <Field label="Name" hint="Optional.">
                <Input
                  value={invite.name}
                  onChange={(event) => setInvite({ ...invite, name: event.target.value })}
                />
              </Field>
              <Field label="Role">
                <Select
                  value={invite.role}
                  onChange={(event) => setInvite({ ...invite, role: event.target.value })}
                >
                  {roles.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" disabled={sendInvite.isPending}>
                <UserPlus className="h-4 w-4" />
                {sendInvite.isPending ? 'Sending…' : 'Send invitation'}
              </Button>
            </form>
          </Card>
        ) : null}

        <Card className={can('administrators:manage') ? 'p-5 lg:col-span-2' : 'p-5 lg:col-span-3'}>
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setAppliedSearch(search.trim());
            }}
          >
            <div className="flex-1">
              <Input
                placeholder="Search administrators"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button type="submit" variant="outline">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </form>

          {administrators.isError ? (
            <Alert tone="danger">{(administrators.error as Error).message}</Alert>
          ) : null}
          {administrators.isLoading ? <Loader /> : null}

          <div className="mt-4 divide-y divide-border">
            {(administrators.data ?? []).length === 0 && !administrators.isLoading ? (
              <EmptyState icon={ShieldCheck} title="No administrators found" />
            ) : (
              (administrators.data ?? []).map((administrator) => {
                const isSelf = administrator.userId === profile?.userId;
                return (
                  <div
                    key={administrator.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {administrator.user.name ?? 'Unnamed administrator'}
                        {isSelf ? <span className="ml-2 text-xs text-slate">(you)</span> : null}
                      </p>
                      <p className="text-xs text-slate">{administrator.user.email}</p>
                      <p className="mt-1 text-xs text-slate">
                        Joined {formatDateTime(administrator.createdAt)} · last login{' '}
                        {formatDateTime(administrator.lastLoginAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={administrator.status === 'ACTIVE' ? 'success' : 'warning'}>
                        {administrator.status}
                      </Badge>
                      {can('administrators:manage') && !isSelf ? (
                        <>
                          <Select
                            className="h-8 w-44 text-xs"
                            value={administrator.role}
                            disabled={update.isPending}
                            onChange={(event) =>
                              update.mutate({
                                id: administrator.id,
                                body: { role: event.target.value },
                              })
                            }
                          >
                            {roles.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={update.isPending}
                            onClick={() =>
                              update.mutate({
                                id: administrator.id,
                                body: {
                                  status:
                                    administrator.status === 'ACTIVE'
                                      ? 'SUSPENDED'
                                      : 'ACTIVE',
                                },
                              })
                            }
                          >
                            {administrator.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-slate">{administrator.role}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-semibold text-ink">Pending invitations</h2>
        {invitations.isLoading ? <Loader /> : null}
        {invitations.isError ? (
          <Alert tone="danger">{(invitations.error as Error).message}</Alert>
        ) : null}
        <div className="mt-3 divide-y divide-border">
          {(invitations.data ?? []).length === 0 && !invitations.isLoading ? (
            <p className="py-3 text-sm text-slate">No pending invitations.</p>
          ) : (
            (invitations.data ?? []).map((invitation) => (
              <div
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{invitation.email}</p>
                  <p className="text-xs text-slate">
                    {invitation.role} · expires {formatDateTime(invitation.expiresAt)}
                  </p>
                </div>
                {can('administrators:manage') ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(invitation.id)}
                  >
                    Revoke
                  </Button>
                ) : null}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
