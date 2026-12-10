'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Building2, Search } from 'lucide-react';
import { apiRequest } from '@/lib/api';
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

interface OrganisationRow {
  id: string;
  name: string;
  slug: string;
  status: string;
  phone: string | null;
  createdAt: string;
  _count: {
    memberships: number;
    branches: number;
    products: number;
    sales: number;
  };
  subscription: {
    status: string;
    plan: { name: string } | null;
  } | null;
}

interface PageData {
  data: OrganisationRow[];
  meta?: { page?: number; total?: number; totalPages?: number };
}

export default function OrganisationsPage() {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const organisations = useQuery<PageData>({
    queryKey: ['admin', 'organisations', page, appliedSearch, status],
    queryFn: () =>
      apiRequest<OrganisationRow[]>(
        `/admin/organisations?page=${page}&limit=25${appliedSearch ? `&search=${encodeURIComponent(appliedSearch)}` : ''}${status ? `&status=${status}` : ''}`,
      ),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organisations"
        description="Every pharmacy workspace on the platform."
      />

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
              placeholder="Search name, slug or phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="w-48"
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

      {organisations.isError ? (
        <Alert tone="danger">{(organisations.error as Error).message}</Alert>
      ) : null}
      {organisations.isLoading ? <Loader /> : null}

      {organisations.data ? (
        organisations.data.data.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No organisations match"
            description="Try a different search or status filter."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate">
                  <tr>
                    <th className="px-4 py-3 font-medium">Organisation</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Members</th>
                    <th className="px-4 py-3 font-medium">Branches</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {organisations.data.data.map((organisation) => (
                    <tr key={organisation.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/organisations/${organisation.id}`}
                          className="font-medium text-primary-700 hover:underline"
                        >
                          {organisation.name}
                        </Link>
                        <p className="text-xs text-slate">{organisation.slug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            organisation.status === 'ACTIVE'
                              ? 'success'
                              : organisation.status === 'SUSPENDED'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {organisation.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {organisation.subscription?.plan?.name ?? '—'}
                        <p className="text-xs text-slate">
                          {organisation.subscription?.status ?? 'No subscription'}
                        </p>
                      </td>
                      <td className="px-4 py-3">{organisation._count.memberships}</td>
                      <td className="px-4 py-3">{organisation._count.branches}</td>
                      <td className="px-4 py-3">{formatDate(organisation.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-slate">
              <span>
                {organisations.data.meta?.total ?? 0} organisations · page{' '}
                {organisations.data.meta?.page ?? page} of{' '}
                {organisations.data.meta?.totalPages ?? 1}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= (organisations.data.meta?.totalPages ?? 1)}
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
