'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Megaphone, Plus, Search } from 'lucide-react';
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
  Select,
} from '@/components/ui';

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  status: string;
  audience: string;
  isPinned: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  _count: { reads: number; targets: number };
}

export default function AnnouncementsPage() {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [audience, setAudience] = useState('');

  const announcements = useQuery({
    queryKey: ['admin', 'announcements', appliedSearch, status, audience],
    queryFn: () =>
      apiRequest<AnnouncementRow[]>(
        `/admin/announcements?limit=50${appliedSearch ? `&search=${encodeURIComponent(appliedSearch)}` : ''}${status ? `&status=${status}` : ''}${audience ? `&audience=${audience}` : ''}`,
      ),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Platform-wide and targeted messages shown in the customer app."
        actions={
          <Link href="/announcements/new">
            <Button>
              <Plus className="h-4 w-4" />
              New announcement
            </Button>
          </Link>
        }
      />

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
              placeholder="Search title or body"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            className="w-44"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
          <Select
            className="w-56"
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
          >
            <option value="">All audiences</option>
            <option value="ALL_ORGANISATIONS">All organisations</option>
            <option value="SELECTED_ORGANISATIONS">Selected organisations</option>
          </Select>
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>
      </Card>

      {announcements.isError ? (
        <Alert tone="danger">{(announcements.error as Error).message}</Alert>
      ) : null}
      {announcements.isLoading ? <Loader /> : null}

      {announcements.data ? (
        announcements.data.data.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No announcements yet"
            description="Create a draft, then publish it to the customer app."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="divide-y divide-border">
              {announcements.data.data.map((announcement) => (
                <Link
                  key={announcement.id}
                  href={`/announcements/${announcement.id}`}
                  className="block px-5 py-4 transition-colors hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-ink">{announcement.title}</p>
                        {announcement.isPinned ? <Badge tone="primary">Pinned</Badge> : null}
                        <Badge
                          tone={
                            announcement.status === 'PUBLISHED'
                              ? 'success'
                              : announcement.status === 'DRAFT'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {announcement.status}
                        </Badge>
                      </div>
                      <p className="mt-1 max-w-2xl truncate text-sm text-slate">{announcement.body}</p>
                      <p className="mt-1 text-xs text-slate">
                        {announcement.audience === 'ALL_ORGANISATIONS'
                          ? 'All organisations'
                          : `${announcement._count.targets} selected organisations`}
                        {announcement.publishAt
                          ? ` · publishes ${formatDateTime(announcement.publishAt)}`
                          : ' · not scheduled'}
                        {announcement.expiresAt
                          ? ` · expires ${formatDateTime(announcement.expiresAt)}`
                          : ''}
                      </p>
                    </div>
                    <p className="text-xs text-slate">{announcement._count.reads} reads</p>
                  </div>
                </Link>
              ))}
            </div>
            <div className="border-t border-border px-5 py-3 text-sm text-slate">
              {announcements.data.meta?.total ?? 0} announcements
            </div>
          </Card>
        )
      ) : null}
    </div>
  );
}
