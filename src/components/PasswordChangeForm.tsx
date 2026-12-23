import { FormEvent, useState } from 'react';
import { AlertCircle, AtSign, CheckCircle2, KeyRound, Mail, Phone, Send, User } from 'lucide-react';
import {
  countWords,
  createPasswordGmailDraft,
  formatPhoneMask,
  GmailDraft,
  sanitizeFullNameInput,
  validateFullName,
  validatePhone,
  validateUsername,
} from '../types/support';

interface PasswordChangeFormProps {
  idPrefix?: string;
  onSubmitted: (payload: { fullName: string; username: string; phone: string }) => Promise<void>;
  onOpenGmail: (draft: GmailDraft) => void;
}

export function PasswordChangeForm({ idPrefix = 'pw', onSubmitted, onOpenGmail }: PasswordChangeFormProps) {
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [spaceBlocked, setSpaceBlocked] = useState(false);
  const [nameHint, setNameHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; username?: string; fullName?: string; form?: string }>({});
  const [shakeKey, setShakeKey] = useState(0);

  const phoneValid = !validatePhone(phone);
  const usernameValid = !validateUsername(username);
  const nameValid = !validateFullName(fullName);
  const wordCount = countWords(fullName);
  const usernamePercent = Math.min(100, (username.length / 20) * 100);

  const handlePhoneChange = (raw: string) => {
    const formatted = formatPhoneMask(raw);
    setPhone(formatted);
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: undefined }));
    }
  };

  const handleUsernameChange = (raw: string) => {
    const hadSpace = /\s/.test(raw);
    const cleaned = raw.replace(/\s+/g, '').slice(0, 20);
    setUsername(cleaned);
    setSpaceBlocked(hadSpace);
    if (errors.username) {
      setErrors((prev) => ({ ...prev, username: undefined }));
    }
  };

  const handleFullNameChange = (raw: string) => {
    const { value, blockedThirdWord } = sanitizeFullNameInput(raw);
    setFullName(value);
    setNameHint(blockedThirdWord ? 'Maksimum 2 söz yaza bilərsiniz.' : null);
    if (errors.fullName) {
      setErrors((prev) => ({ ...prev, fullName: undefined }));
    }
  };

  const validateAll = (): boolean => {
    const next: { phone?: string; username?: string; fullName?: string } = {};
    const pErr = validatePhone(phone);
    const uErr = validateUsername(username);
    const nErr = validateFullName(fullName);
    if (pErr) next.phone = pErr;
    if (uErr) next.username = uErr;
    if (nErr) next.fullName = nErr;
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateAll() || submitting) return;
    setSubmitting(true);
    setErrors({});
    try {
      await onSubmitted({
        phone: phone.trim(),
        username,
        fullName: fullName.trim().replace(/\s+/g, ' '),
      });
      setPhone('');
      setUsername('');
      setFullName('');
      setSpaceBlocked(false);
      setNameHint(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sorğu göndərilmədi. Yenidən yoxlayın.';
      setErrors({ form: msg });
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGmailClick = () => {
    if (!validateAll()) return;
    const draft = createPasswordGmailDraft(fullName, username, phone);
    const link = document.createElement('a');
    link.href = draft.webUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    onOpenGmail(draft);
  };

  return (
    <form
      key={shakeKey > 0 && Object.keys(errors).length > 0 ? shakeKey : `${idPrefix}-form`}
      onSubmit={handleSubmit}
      noValidate
      className={`space-y-4 ${Object.keys(errors).length > 0 && shakeKey > 0 ? 'animate-shake' : ''}`}
    >
      {/* Phone xx-xxx-xx-xx */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-phone`} className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Phone className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>Telefon nömrəsi</span>
          </label>
          <span className="text-xs font-mono text-slate-500">xx-xxx-xx-xx</span>
        </div>
        <div className="relative">
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder="50-123-45-67"
            maxLength={12}
            className={`w-full rounded-xl border bg-white/95 px-4 py-3 pr-10 font-mono text-sm tracking-wide text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
              errors.phone
                ? 'border-rose-400 bg-rose-50/40'
                : phoneValid
                  ? 'border-teal-300'
                  : 'border-indigo-200 hover:border-indigo-300'
            }`}
          />
          {phoneValid && (
            <CheckCircle2
              className="w-4.5 h-4.5 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2 animate-fade-slide"
              aria-hidden="true"
            />
          )}
        </div>
        {errors.phone ? (
          <p className="text-xs text-rose-600 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.phone}</span>
          </p>
        ) : (
          <p className="text-xs text-slate-500">Yalnız rəqəm yazın, defislər avtomatik qoyulur.</p>
        )}
      </div>

      {/* Username: min 6, max 20, NO spaces */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-username`} className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <AtSign className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>Hesab adı</span>
          </label>
          <span
            className={`text-xs font-mono tabular-nums font-medium ${
              usernameValid ? 'text-teal-700' : 'text-slate-500'
            }`}
          >
            {username.length}/20 simvol (min 6)
          </span>
        </div>
        <div className="relative">
          <input
            id={`${idPrefix}-username`}
            type="text"
            value={username}
            onChange={(e) => handleUsernameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === ' ') {
                e.preventDefault();
                setSpaceBlocked(true);
              }
            }}
            placeholder="meselen_aylin01"
            maxLength={20}
            autoComplete="username"
            className={`w-full rounded-xl border bg-white/95 px-4 py-3 pr-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
              errors.username
                ? 'border-rose-400 bg-rose-50/40'
                : usernameValid
                  ? 'border-teal-300'
                  : 'border-indigo-200 hover:border-indigo-300'
            }`}
          />
          {usernameValid && (
            <CheckCircle2
              className="w-4.5 h-4.5 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2 animate-fade-slide"
              aria-hidden="true"
            />
          )}
        </div>
        <div className="h-1.5 w-full rounded-full bg-indigo-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200 ease-out"
            style={{
              width: `${usernamePercent}%`,
              backgroundColor:
                username.length === 0
                  ? '#94a3b8'
                  : username.length < 6
                    ? '#f59e0b'
                    : '#0d9488',
            }}
          />
        </div>
        {errors.username ? (
          <p className="text-xs text-rose-600 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.username}</span>
          </p>
        ) : spaceBlocked ? (
          <p className="text-xs text-amber-700 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Hesab adında boşluq qoymaq olmaz.</span>
          </p>
        ) : (
          <p className="text-xs text-slate-500">Məcburidir · 6–20 simvol arası · boşluqsuz.</p>
        )}
      </div>

      {/* Ad və Soyad (combined, max 2 words) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-fullname`} className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <User className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>Ad və Soyad</span>
          </label>
          <span
            className={`text-xs font-mono tabular-nums ${
              wordCount === 2 ? 'text-teal-700 font-semibold' : 'text-slate-500'
            }`}
          >
            {wordCount}/2 söz
          </span>
        </div>
        <div className="relative">
          <input
            id={`${idPrefix}-fullname`}
            type="text"
            value={fullName}
            onChange={(e) => handleFullNameChange(e.target.value)}
            placeholder="Məs: Murad Əliyev"
            autoComplete="name"
            className={`w-full rounded-xl border bg-white/95 px-4 py-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
              errors.fullName
                ? 'border-rose-400 bg-rose-50/40'
                : nameValid
                  ? 'border-teal-300'
                  : 'border-indigo-200 hover:border-indigo-300'
            }`}
          />
          {nameValid && (
            <CheckCircle2
              className="w-4.5 h-4.5 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2 animate-fade-slide"
              aria-hidden="true"
            />
          )}
        </div>
        {errors.fullName ? (
          <p className="text-xs text-rose-600 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.fullName}</span>
          </p>
        ) : nameHint ? (
          <p className="text-xs text-amber-700 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{nameHint}</span>
          </p>
        ) : (
          <p className="text-xs text-slate-500">Bir sahədə maksimum 2 söz daxil edilə bilər.</p>
        )}
      </div>

      {errors.form && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2 animate-fade-slide">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{errors.form}</span>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="btn-shimmer group flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(79,70,229,0.5)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
        >
          {submitting ? (
            <KeyRound className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          )}
          <span>{submitting ? 'Göndərilir...' : 'Sorğunu Göndər'}</span>
        </button>

        <button
          type="button"
          onClick={handleGmailClick}
          className="group flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50/85 px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 hover:border-emerald-400 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap"
        >
          <Mail className="w-4 h-4 shrink-0 text-emerald-700 transition-transform group-hover:rotate-6" aria-hidden="true" />
          <span>Gmail ilə Göndər</span>
        </button>
      </div>
    </form>
  );
}
