import { ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Mail,
  Send,
  X,
} from 'lucide-react';
import { GmailDraft, TARGET_GMAIL } from '../types/support';

/* -------------------- 1. Normal Send 24-96h Warning Modal -------------------- */
interface NormalWarningModalProps {
  open: boolean;
  sending: boolean;
  error: string | null;
  onClose: () => void;
  onSwitchToGmail: () => void;
  onConfirmNormal: () => void;
}

export function NormalWarningModal({
  open,
  sending,
  error,
  onClose,
  onSwitchToGmail,
  onConfirmNormal,
}: NormalWarningModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fade-slide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="warning-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-amber-200 p-6 sm:p-7 shadow-[0_28px_80px_-20px_rgba(15,23,42,0.35)] animate-modal-pop">
        <button
          type="button"
          onClick={onClose}
          disabled={sending}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="absolute inset-0 rounded-full bg-amber-300/40 animate-ring-expand" aria-hidden="true" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-300 flex items-center justify-center text-amber-600 animate-warning-bounce">
              <AlertTriangle className="w-8 h-8" aria-hidden="true" />
            </div>
          </div>

          <h3 id="warning-modal-title" className="text-xl font-display font-bold text-slate-900 mb-2">
            Cavab müddəti haqqında xəbərdarlıq
          </h3>

          <p className="text-sm leading-relaxed text-slate-700 mb-3">
            Normal göndəriş <span className="font-bold text-amber-700">24–96 saat</span> çəkə bilər. Daha tez cavab almaq üçün{' '}
            <span className="font-semibold text-emerald-700">Gmail ilə müraciət edin</span>.
          </p>

          <p className="text-xs font-mono text-sky-700 bg-sky-50 border border-sky-200 rounded-xl px-3 py-1.5 mb-5">
            {TARGET_GMAIL}
          </p>

          {error && (
            <p className="w-full mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <div className="w-full flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onSwitchToGmail}
              disabled={sending}
              className="btn-shimmer w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Gmail ilə Göndər (Daha Tez)</span>
            </button>

            <button
              type="button"
              onClick={onConfirmNormal}
              disabled={sending}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-5 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-100 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{sending ? 'Göndərilir...' : 'Yenə də Normal Göndər'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------- 2. Gmail Compose Ready Modal -------------------- */
interface GmailComposeModalProps {
  draft: GmailDraft | null;
  onClose: () => void;
}

export function GmailComposeModal({ draft, onClose }: GmailComposeModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [draft]);

  if (!draft) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`Kimə: ${draft.to}\nMövzu: ${draft.subject}\n\n${draft.body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fade-slide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmail-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white border border-sky-200 p-6 sm:p-7 shadow-[0_28px_80px_-20px_rgba(2,132,199,0.35)] animate-modal-pop">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-600 text-white flex items-center justify-center shadow-md animate-float-gentle">
            <Mail className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h3 id="gmail-modal-title" className="text-lg font-display font-bold text-slate-900">
              Gmail mesajınız hazırdır
            </h3>
            <p className="text-xs text-slate-600">
              Gmail açılmadısa aşağıdakı düymələrdən birini seçin.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 space-y-2.5 mb-5 text-sm">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-200/70">
            <span className="text-xs font-medium text-slate-500">Kimə</span>
            <span className="font-mono text-xs sm:text-sm font-semibold text-sky-800">{draft.to}</span>
          </div>
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-sky-200/70">
            <span className="text-xs font-medium text-slate-500 shrink-0">Mövzu</span>
            <span className="text-xs sm:text-sm font-medium text-slate-900 text-right">{draft.subject}</span>
          </div>
          <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm text-slate-700 max-h-44 overflow-y-auto leading-relaxed">
            {draft.body}
          </pre>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
          <a
            href={draft.webUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-shimmer flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-md hover:-translate-y-0.5 transition-all whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Gmail Saytını Aç</span>
          </a>

          <a
            href={draft.mailtoUrl}
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-4 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-50 transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4 shrink-0 text-sky-600" aria-hidden="true" />
            <span>Gmail Proqramını Aç</span>
          </a>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              <span className="text-emerald-700">Mətn kopyalandı</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" aria-hidden="true" />
              <span>Hazır mətni kopyala</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* -------------------- 3. Success Confirmation Modal -------------------- */
interface SuccessModalProps {
  info: { title: string; subtitle: string; code?: string } | null;
  onClose: () => void;
}

export function SuccessModal({ info, onClose }: SuccessModalProps) {
  if (!info) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-slide"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-white border border-teal-200 p-7 text-center shadow-[0_28px_80px_-20px_rgba(13,148,136,0.35)] animate-modal-pop">
        <div className="mx-auto mb-4 w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 border border-emerald-300 flex items-center justify-center text-emerald-600 animate-float-gentle">
          <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-display font-bold text-slate-900 mb-2">{info.title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">{info.subtitle}</p>
        {info.code && (
          <div className="mb-5 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs font-mono text-sky-800">
            Qeyd ID: {info.code.slice(0, 8).toUpperCase()}
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="btn-shimmer w-full rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 px-5 py-3 text-sm font-semibold text-white hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          Tamam
        </button>
      </div>
    </div>
  );
}

/* -------------------- 4. Teacher Login 8-Char Code Modal -------------------- */
interface TeacherLoginModalProps {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: (token: string, teacherName: string) => void;
}

export function TeacherLoginModal({ open, onClose, onLoginSuccess }: TeacherLoginModalProps) {
  const [digits, setDigits] = useState<string[]>(Array(8).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (open) {
      setDigits(Array(8).fill(''));
      setError(null);
      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 60);
    }
  }, [open]);

  if (!open) return null;

  const fullCode = digits.join('');

  const handleBoxChange = (index: number, raw: string) => {
    const clean = raw.replace(/\s/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle multi-character paste/typing
    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < clean.length && index + i < 8; i++) {
        next[index + i] = clean[i];
      }
      setDigits(next);
      const focusIdx = Math.min(7, index + clean.length);
      inputRefs.current[focusIdx]?.focus();
      setError(null);
      return;
    }

    const next = [...digits];
    next[index] = clean[0];
    setDigits(next);
    setError(null);
    if (index < 7) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 7) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\s/g, '').slice(0, 8);
    if (!pasted) return;
    const next = Array(8).fill('');
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    setError(null);
    inputRefs.current[Math.min(7, pasted.length - 1)]?.focus();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (fullCode.length !== 8) {
      setError('Zəhmət olmasa tam 8 simvolluq kodu daxil edin.');
      setShakeKey((k) => k + 1);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/teacher/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: fullCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Daxil edilən kod yanlışdır.');
        setShakeKey((k) => k + 1);
        return;
      }
      onLoginSuccess(data.token, data.teacherName || 'Aynur Əhmədova');
    } catch {
      setError('Serverlə əlaqə yaradıla bilmədi.');
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fade-slide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-login-title"
    >
      <div
        key={shakeKey}
        className={`relative w-full max-w-md rounded-3xl bg-white border border-sky-200 p-6 sm:p-7 shadow-[0_28px_80px_-20px_rgba(2,132,199,0.38)] animate-modal-pop ${
          error && shakeKey > 0 ? 'animate-shake' : ''
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-4">
            <div className="absolute inset-0 rounded-2xl bg-sky-300/40 animate-ring-expand" aria-hidden="true" />
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-lg">
              <Lock className="w-7 h-7" aria-hidden="true" />
            </div>
          </div>

          <h3 id="teacher-login-title" className="text-xl font-display font-bold text-slate-900 mb-1.5">
            Müəllimə tərəfindən verilmiş kodu daxil edin
          </h3>
          <p className="text-xs text-slate-500">
            8 simvolluq giriş kodunu yazaraq normal göndərilən mesajlara baxın.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-8 gap-1.5 sm:gap-2" dir="ltr">
            {digits.map((char, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={char}
                onChange={(e) => handleBoxChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                aria-label={`Kod simvolu ${idx + 1}`}
                className={`h-12 sm:h-13 w-full rounded-xl border text-center font-mono text-lg font-bold text-slate-900 bg-sky-50/50 transition-all input-math-focus ${
                  error
                    ? 'border-rose-400 bg-rose-50/50'
                    : char
                      ? 'border-sky-500 bg-white shadow-sm'
                      : 'border-sky-200 hover:border-sky-300'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums px-0.5">
            <span>8 simvolluq kod</span>
            <span className={fullCode.length === 8 ? 'text-teal-700 font-semibold' : ''}>
              {fullCode.length}/8
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 text-center animate-fade-slide">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-shimmer w-full rounded-xl bg-gradient-to-r from-sky-600 via-indigo-600 to-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(2,132,199,0.55)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all cursor-pointer"
          >
            {loading ? 'Yoxlanılır...' : 'Daxil ol'}
          </button>
        </form>
      </div>
    </div>
  );
}
