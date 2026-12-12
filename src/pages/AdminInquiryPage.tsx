import { useCallback, useEffect, useState } from 'react';
import { Check, Mail, RefreshCw, Trash2 } from 'lucide-react';
import type { InquiryItem, PageRoute } from '../content/portfolioData';
import { AdminHeader } from '../components/AdminHeader';

interface AdminInquiryPageProps {
  token: string;
  username: string;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
  onUnauthorized: () => void;
}

type InquiryFilter = 'all' | 'unread' | 'read';

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminInquiryPage({
  token,
  username,
  onNavigate,
  onSignOut,
  onUnauthorized,
}: AdminInquiryPageProps) {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<InquiryFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/inquiries', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (!response.ok) {
        throw new Error('Failed to load inquiries.');
      }
      const data = (await response.json()) as { inquiries: InquiryItem[] };
      setInquiries(data.inquiries || []);
    } catch {
      setError('Could not fetch inquiries.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const toggleRead = async (item: InquiryItem) => {
    try {
      const response = await fetch(`/api/admin/inquiries/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ read: !item.read }),
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (response.ok) {
        setInquiries((prev) =>
          prev.map((row) => (row.id === item.id ? { ...row, read: !item.read } : row)),
        );
      }
    } catch {
      setError('Could not update inquiry status.');
    }
  };

  const deleteInquiry = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (response.ok) {
        setInquiries((prev) => prev.filter((row) => row.id !== id));
        setConfirmDeleteId(null);
      }
    } catch {
      setError('Could not delete inquiry.');
    }
  };

  const unreadCount = inquiries.filter((i) => !i.read).length;
  const visible = inquiries.filter((i) => {
    if (filter === 'unread') return !i.read;
    if (filter === 'read') return i.read;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col bg-[#0B0B0C]">
      <AdminHeader
        currentRoute="/admin/inquiry"
        username={username}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <section aria-labelledby="admin-inquiries-heading" className="flex-1 py-10 lg:py-14">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-[#222226]">
            <div>
              <h1
                id="admin-inquiries-heading"
                className="text-2xl sm:text-4xl font-semibold tracking-tight text-white"
              >
                Inquiries
              </h1>
              <p className="mt-1.5 text-xs font-mono text-[#71717A] tabular-nums">
                {inquiries.length} total · {unreadCount} unread
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#141416] p-1"
                role="group"
                aria-label="Filter inquiries"
              >
                {(['all', 'unread', 'read'] as InquiryFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-3 py-1 text-xs font-medium capitalize rounded-sm transition-colors ${
                      filter === key
                        ? 'bg-white text-[#0B0B0C]'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={loadInquiries}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-white hover:text-white transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-6 text-xs text-[#E4E4E7] border-l-2 border-white pl-3">
              {error}
            </p>
          )}

          {loading ? (
            <p className="mt-10 text-sm text-[#71717A]">Loading inquiries…</p>
          ) : visible.length === 0 ? (
            <div className="mt-10 rounded-lg border border-[#222226] bg-[#111113] p-10 text-center">
              <p className="text-sm text-[#A1A1AA]">No inquiries found.</p>
            </div>
          ) : (
            <div className="mt-8 space-y-4" data-testid="admin-inquiry-list">
              {visible.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-lg border p-6 transition-colors ${
                    item.read
                      ? 'border-[#222226] bg-[#111113]'
                      : 'border-[#52525B] bg-[#141416]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {!item.read && (
                          <span className="h-2 w-2 rounded-full bg-white" aria-label="Unread" />
                        )}
                        <h2 className="text-base font-semibold text-white">{item.subject}</h2>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A1A1AA]">
                        <span className="font-medium text-[#D4D4D8]">{item.name}</span>
                        <span aria-hidden="true">·</span>
                        <a
                          href={`mailto:${item.email}`}
                          className="inline-flex items-center gap-1 font-mono hover:text-white transition-colors"
                        >
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          {item.email}
                        </a>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[#71717A] tabular-nums">
                          {formatTimestamp(item.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleRead(item)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:border-white hover:text-white transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.read ? 'Mark Unread' : 'Mark Read'}
                      </button>

                      {confirmDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => deleteInquiry(item.id)}
                            className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#E4E4E7]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-[#27272A] px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete inquiry from ${item.name}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:border-white hover:text-white transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#D4D4D8] border-t border-[#1D1D20] pt-4">
                    {item.message}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
