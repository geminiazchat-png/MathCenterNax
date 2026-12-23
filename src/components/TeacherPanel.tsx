import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  buildGmailWebUrl,
  formatAzDate,
  MessageStatus,
  PasswordRequest,
  SupportMessage,
  TEACHER_NAME,
} from '../types/support';

interface TeacherPanelProps {
  open: boolean;
  token: string;
  onClose: () => void;
  onLogout: () => void;
  onUnauthorized: () => void;
}

const STATUS_LABELS: Record<MessageStatus, string> = {
  new: 'Yeni',
  read: 'Oxundu',
  resolved: 'Cavablandırıldı',
};

const STATUS_TEXT_CLASS: Record<MessageStatus, string> = {
  new: 'text-sky-700 font-semibold',
  read: 'text-amber-700 font-medium',
  resolved: 'text-emerald-700 font-semibold',
};

export function TeacherPanel({
  open,
  token,
  onClose,
  onLogout,
  onUnauthorized,
}: TeacherPanelProps) {
  const [tab, setTab] = useState<'messages' | 'passwords'>('messages');
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [passwordRequests, setPasswordRequests] = useState<PasswordRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MessageStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/teacher/inbox', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Məlumatlar yüklənmədi.');
        return;
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setPasswordRequests(Array.isArray(data.passwordRequests) ? data.passwordRequests : []);
    } catch {
      setError('Serverlə əlaqə kəsildi.');
    } finally {
      setLoading(false);
    }
  }, [token, onUnauthorized]);

  useEffect(() => {
    if (open && token) {
      loadInbox();
    }
  }, [open, token, loadInbox]);

  const updateMessageStatus = async (id: string, status: MessageStatus) => {
    const res = await fetch(`/api/teacher/messages/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    }
  };

  const deleteMessage = async (id: string) => {
    const res = await fetch(`/api/teacher/messages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const updatePasswordStatus = async (id: string, status: MessageStatus) => {
    const res = await fetch(`/api/teacher/password-requests/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      setPasswordRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  };

  const deletePasswordRequest = async (id: string) => {
    const res = await fetch(`/api/teacher/password-requests/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      setPasswordRequests((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.gmail.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, search, statusFilter]);

  const filteredPasswords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return passwordRequests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q)
      );
    });
  }, [passwordRequests, search, statusFilter]);

  const newMsgCount = messages.filter((m) => m.status === 'new').length;
  const newPwCount = passwordRequests.filter((r) => r.status === 'new').length;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-900/50 backdrop-blur-sm animate-fade-slide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-panel-title"
    >
      <div className="relative flex flex-col w-full max-w-5xl max-h-[92vh] rounded-3xl bg-white border border-sky-200 shadow-[0_32px_90px_-24px_rgba(2,132,199,0.42)] overflow-hidden animate-modal-pop">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-gradient-to-r from-sky-50 via-white to-indigo-50 border-b border-sky-100">
          <div className="min-w-0">
            <h2 id="teacher-panel-title" className="text-xl font-display font-bold text-slate-900 truncate">
              Müəllimə Paneli · {TEACHER_NAME}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {messages.length} normal mesaj ({newMsgCount} yeni) · {passwordRequests.length} şifrə sorğusu ({newPwCount} yeni)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadInbox}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Yenilə</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Çıxış et</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Bağla"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs & Search toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b border-sky-100 bg-white">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-sky-50 border border-sky-100 self-start">
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                tab === 'messages'
                  ? 'bg-white text-sky-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              <span>Normal Mesajlar ({messages.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('passwords')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                tab === 'passwords'
                  ? 'bg-white text-indigo-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
              <span>Şifrə Sorğuları ({passwordRequests.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Axtarış..."
                className="w-full sm:w-52 rounded-xl border border-sky-200 bg-sky-50/40 pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 input-math-focus"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              {(['all', 'new', 'read', 'resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'all' ? 'Hamısı' : STATUS_LABELS[st]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-sky-50/35 space-y-3">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading && messages.length === 0 && passwordRequests.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">Yüklənir...</div>
          ) : tab === 'messages' ? (
            filteredMessages.length === 0 ? (
              <div className="py-16 text-center">
                <MessageSquare className="w-10 h-10 text-sky-300 mx-auto mb-3" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">Hələ normal göndərilən mesaj yoxdur.</p>
                <p className="text-xs text-slate-500 mt-1">Şagirdlər Normal Göndər etdikdə burada görünəcək.</p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const replyUrl = buildGmailWebUrl(
                  msg.gmail,
                  `Re: AynurMath Support — ${msg.fullName}`,
                  `Salam ${msg.fullName},\n\nSizin müraciətinizlə bağlı:\n"${msg.message}"\n\nHörmətlə,\n${TEACHER_NAME}\nAynurMath Support`
                );
                return (
                  <article
                    key={msg.id}
                    className="rounded-2xl bg-white border border-sky-100 p-4 sm:p-5 hover:border-sky-300 transition-colors animate-fade-slide"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-display font-bold text-slate-900">{msg.fullName}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-mono text-xs text-sky-700 break-all">{msg.gmail}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5 tabular-nums">
                          <span>{formatAzDate(msg.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className={STATUS_TEXT_CLASS[msg.status]}>{STATUS_LABELS[msg.status]}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.gmail)}
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-colors cursor-pointer"
                          title="Gmail ünvanını kopyala"
                          aria-label="Gmail ünvanını kopyala"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMessage(msg.id)}
                          className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Sil"
                          aria-label="Mesajı sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words py-2.5 border-y border-slate-100 my-2.5">
                      {msg.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {msg.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => updateMessageStatus(msg.id, 'read')}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Oxundu qeyd et
                          </button>
                        )}
                        {msg.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => updateMessageStatus(msg.id, 'resolved')}
                            className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cavablandırıldı</span>
                          </button>
                        )}
                      </div>

                      <a
                        href={replyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Gmail ilə Cavabla</span>
                      </a>
                    </div>
                  </article>
                );
              })
            )
          ) : filteredPasswords.length === 0 ? (
            <div className="py-16 text-center">
              <KeyRound className="w-10 h-10 text-indigo-300 mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">Hələ şifrə dəyişdirmə sorğusu yoxdur.</p>
              <p className="text-xs text-slate-500 mt-1">Göndərilən şifrə dəyişdirmə sorğuları burada görünəcək.</p>
            </div>
          ) : (
            filteredPasswords.map((req) => (
              <article
                key={req.id}
                className="rounded-2xl bg-white border border-indigo-100 p-4 sm:p-5 hover:border-indigo-300 transition-colors animate-fade-slide"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <User className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                      <span className="font-display font-bold text-slate-900">{req.fullName}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className={STATUS_TEXT_CLASS[req.status]}>{STATUS_LABELS[req.status]}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
                        <span>Hesab: <strong className="text-slate-900">{req.username}</strong></span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                        <span>Telefon: <strong className="text-slate-900">{req.phone}</strong></span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 tabular-nums">{formatAzDate(req.createdAt)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(req.id, `${req.fullName} | Hesab: ${req.username} | Telefon: ${req.phone}`)}
                      className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                      title="Məlumatları kopyala"
                      aria-label="Məlumatları kopyala"
                    >
                      {copiedId === req.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    {req.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updatePasswordStatus(req.id, 'resolved')}
                        className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Həll edildi</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deletePasswordRequest(req.id)}
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Sil"
                      aria-label="Sorğunu sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
