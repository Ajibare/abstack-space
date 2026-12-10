'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Users } from 'lucide-react';
import { apiData, apiRequest } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Loader,
  PageHeader,
  Select,
} from '@/components/ui';

interface UserRow {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  platformAdmin: { id: string; role: string; status: string } | null;
  memberships: {
    role: string;
    active: boolean;
    status: string;
    organization: { id: string; name: string; status: string };
  }[];
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['admin', 'users', page, appliedSearch, status],
    queryFn: () =>
      apiRequest<UserRow[]>(
        `/admin/users?page=${page}&limit=25${appliedSearch ? `&search=${encodeURIComponent(appliedSearch)}` : ''}${status ? `&status=${status}` : ''}`,
      ),
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      apiData(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => {
      setMessage('User status updated.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : 'Could not update the user.');
      setMessage(null);
    },
  });

  const meta = users.data?.meta;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Customer accounts across every organisation."
      />

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <Card className="p-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
        >
          <div className="min-w-56 flex-1">
            <Input
              placeholder="Search name, email or phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            className="w-48"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </Select>
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      </Card>

      {users.isError ? (
        <Alert tone="danger">{(users.error as Error).message}</Alert>
      ) : null}
      {users.isLoading ? <Loader /> : null}

      {users.data ? (
        users.data.data.length === 0 ? (
          <EmptyState icon={Users} title="No users match" />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate">
                  <tr>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Workspaces</th>
                    <th className="px-4 py-3 font-medium">Last login</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.data.data.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{user.name ?? 'Unnamed user'}</p>
                        <p className="text-xs text-slate">{user.email ?? user.phone ?? '—'}</p>
                        {user.platformAdmin ? (
                          <Badge tone="info" className="mt-1">
                            Platform {user.platformAdmin.role}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            user.status === 'ACTIVE'
                              ? 'success'
                              : user.status === 'SUSPENDED'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {user.memberships.length === 0 ? (
                          <span className="text-xs text-slate">None</span>
                        ) : (
                          <div className="space-y-1">
                            {user.memberships.slice(0, 2).map((membership) => (
                              <p key={membership.organization.id} className="text-xs text-slate">
                                {membership.organization.name} · {membership.role}
                              </p>
                            ))}
                            {user.memberships.length > 2 ? (
                              <p className="text-xs text-slate">
                                +{user.memberships.length - 2} more
                              </p>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">{formatDate(user.lastLoginAt)}</td>
                      <td className="px-4 py-3">{formatDate(user.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        {user.platformAdmin ? (
                          <span className="text-xs text-slate">Manage in Administrators</span>
                        ) : (
                          <Button
                            size="sm"
                            variant={user.status === 'ACTIVE' ? 'outline' : 'secondary'}
                            disabled={changeStatus.isPending}
                            onClick={() =>
                              changeStatus.mutate({
                                id: user.id,
                                nextStatus: user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                              })
                            }
                          >
                            {user.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-slate">
              <span>
                {meta?.total ?? 0} users · page {meta?.page ?? page} of {meta?.totalPages ?? 1}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= (meta?.totalPages ?? 1)}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </Card>
        )
      ) : null}
    </div>
  );
}
