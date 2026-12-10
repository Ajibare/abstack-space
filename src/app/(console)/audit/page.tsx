'use client';

import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Loader,
  PageHeader,
} from '@/components/ui';

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorEmail: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
}

interface AuditPage {
  data: AuditEntry[];
  meta?: { hasMore?: boolean; nextCursor?: string | null };
}

export default function AuditPage() {
  const [action, setAction] = useState('');
  const [appliedAction, setAppliedAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [appliedEntityType, setAppliedEntityType] = useState('');

  const audit = useInfiniteQuery({
    queryKey: ['admin', 'audit', appliedAction, appliedEntityType],
    initialPageParam: '',
    queryFn: ({ pageParam }) =>
      apiRequest<AuditEntry[]>(
        `/admin/audit?limit=50${pageParam ? `&cursor=${pageParam}` : ''}${appliedAction ? `&action=${encodeURIComponent(appliedAction)}` : ''}${appliedEntityType ? `&entityType=${encodeURIComponent(appliedEntityType)}` : ''}`,
      ),
    getNextPageParam: (last) =>
      last.meta?.hasMore && last.meta.nextCursor ? last.meta.nextCursor : undefined,
  });

  const entries = audit.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description="Every platform-console mutation is recorded here."
      />

      <Card className="p-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedAction(action.trim());
            setAppliedEntityType(entityType.trim());
          }}
        >
          <div className="min-w-48 flex-1">
            <Input
              placeholder="Action, for example ORGANISATION_STATUS_CHANGED"
              value={action}
              onChange={(event) => setAction(event.target.value)}
            />
          </div>
          <div className="min-w-40 flex-1">
            <Input
              placeholder="Entity type"
              value={entityType}
              onChange={(event) => setEntityType(event.target.value)}
            />
          </div>
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" />
            Filter
          </Button>
        </form>
      </Card>

      {audit.isError ? <Alert tone="danger">{(audit.error as Error).message}</Alert> : null}
      {audit.isLoading ? <Loader /> : null}

      {audit.data ? (
        entries.length === 0 ? (
          <EmptyState icon={ScrollText} title="No audit entries match" />
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y divide-border">
              {entries.map((entry) => (
                <div key={entry.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="primary">{entry.action}</Badge>
                    <span className="text-sm text-slate">
                      {entry.entityType}
                      {entry.entityId ? ` · ${entry.entityId.slice(0, 12)}…` : ''}
                    </span>
                    <span className="ml-auto text-xs text-slate">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink">
                    {entry.actorEmail ?? 'system'}
                    {entry.ipAddress ? ` · ${entry.ipAddress}` : ''}
                  </p>
                  {Object.keys(entry.metadata ?? {}).length > 0 ? (
                    <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-2 text-xs text-slate">
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                  ) : null}
                </div>
              ))}
            </div>
            {audit.hasNextPage ? (
              <div className="border-t border-border px-5 py-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={audit.isFetchingNextPage}
                  onClick={() => audit.fetchNextPage()}
                >
                  {audit.isFetchingNextPage ? 'Loading…' : 'Load more'}
                </Button>
              </div>
            ) : null}
          </Card>
        )
      ) : null}
    </div>
  );
}
