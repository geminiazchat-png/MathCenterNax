import { FormEvent, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send, User } from 'lucide-react';
import {
  countWords,
  createSupportGmailDraft,
  GmailDraft,
  sanitizeFullNameInput,
  TARGET_GMAIL,
  validateFullName,
  validateGmail,
  validateMessage,
} from '../types/support';

interface SupportFormProps {
  resetSignal?: number;
  onOpenGmail: (draft: GmailDraft) => void;
  onRequestNormalSend: (payload: { fullName: string; gmail: string; message: string }) => void;
}

export function SupportForm({ resetSignal = 0, onOpenGmail, onRequestNormalSend }: SupportFormProps) {
  const [fullName, setFullName] = useState('');
  const [gmail, setGmail] = useState('');
  const [message, setMessage] = useState('');
  const [nameHint, setNameHint] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ fullName?: string; gmail?: string; message?: string }>({});
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (resetSignal === 0) return;
    setFullName('');
    setGmail('');
    setMessage('');
    setNameHint(null);
    setErrors({});
  }, [resetSignal]);

  const wordCount = countWords(fullName);
  const msgLen = message.length;
  const msgPercent = Math.min(100, (msgLen / 500) * 100);
  const gmailValid = !validateGmail(gmail);
  const nameValid = !validateFullName(fullName);
  const msgValid = !validateMessage(message);

  const ringRadius = 11;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - msgLen / 500);

  const ringColor =
    msgLen >= 480 ? '#e11d48' : msgLen >= 400 ? '#f59e0b' : '#0284c7';

  const handleFullNameChange = (raw: string) => {
    const { value, blockedThirdWord } = sanitizeFullNameInput(raw);
    setFullName(value);
    if (blockedThirdWord) {
      setNameHint('Maksimum 2 söz yaza bilərsiniz.');
    } else {
      setNameHint(null);
    }
    if (errors.fullName) {
      setErrors((prev) => ({ ...prev, fullName: undefined }));
    }
  };

  const handleGmailChange = (raw: string) => {
    const cleaned = raw.replace(/\s/g, '');
    setGmail(cleaned);
    if (errors.gmail) {
      setErrors((prev) => ({ ...prev, gmail: undefined }));
    }
  };

  const handleAppendGmailSuffix = () => {
    const local = gmail.split('@')[0].trim().toLowerCase();
    if (local) {
      setGmail(`${local}@gmail.com`);
      setErrors((prev) => ({ ...prev, gmail: undefined }));
    }
  };

  const validateAll = (): boolean => {
    const nextErrors: { fullName?: string; gmail?: string; message?: string } = {};
    const nameErr = validateFullName(fullName);
    const gmailErr = validateGmail(gmail);
    const msgErr = validateMessage(message);
    if (nameErr) nextErrors.fullName = nameErr;
    if (gmailErr) nextErrors.gmail = gmailErr;
    if (msgErr) nextErrors.message = msgErr;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const handleGmailClick = () => {
    if (!validateAll()) return;
    const draft = createSupportGmailDraft(fullName, gmail, message);
    // Open Gmail web compose directly in a new tab using a safe anchor element,
    // and also display the pre-filled confirmation modal with app & web links.
    const link = document.createElement('a');
    link.href = draft.webUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();

    onOpenGmail(draft);
  };

  const handleSubmitNormal = (e: FormEvent) => {
    e.preventDefault();
    if (!validateAll()) return;
    onRequestNormalSend({
      fullName: fullName.trim().replace(/\s+/g, ' '),
      gmail: gmail.trim().toLowerCase(),
      message: message.trim(),
    });
  };

  const showGmailHelper = gmail.length > 0 && !gmail.includes('@');

  return (
    <form
      key={shakeKey > 0 && Object.keys(errors).length > 0 ? shakeKey : 'support-form'}
      onSubmit={handleSubmitNormal}
      noValidate
      className={`space-y-4 ${Object.keys(errors).length > 0 && shakeKey > 0 ? 'animate-shake' : ''}`}
    >
      {/* Ad və Soyad (combined, max 2 words) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="support-fullname" className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <User className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Ad və Soyad</span>
          </label>
          <span
            className={`text-xs font-mono tabular-nums transition-colors ${
              wordCount === 2 ? 'text-teal-700 font-semibold' : 'text-slate-500'
            }`}
          >
            {wordCount}/2 söz
          </span>
        </div>
        <div className="relative">
          <input
            id="support-fullname"
            type="text"
            value={fullName}
            onChange={(e) => handleFullNameChange(e.target.value)}
            placeholder="Məs: Aylin Məmmədova"
            autoComplete="name"
            className={`w-full rounded-xl border bg-white/95 px-4 py-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
              errors.fullName
                ? 'border-rose-400 bg-rose-50/40'
                : nameValid
                  ? 'border-teal-300'
                  : 'border-sky-200 hover:border-sky-300'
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

      {/* Gmail address (must end with @gmail.com) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="support-gmail" className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-sky-600" aria-hidden="true" />
            <span>Gmail ünvanınız</span>
          </label>
          <span className="text-xs font-mono text-slate-500">sonu @gmail.com</span>
        </div>
        <div className="relative">
          <input
            id="support-gmail"
            type="email"
            value={gmail}
            onChange={(e) => handleGmailChange(e.target.value)}
            placeholder="adiniz@gmail.com"
            autoComplete="email"
            className={`w-full rounded-xl border bg-white/95 px-4 py-3 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
              errors.gmail
                ? 'border-rose-400 bg-rose-50/40'
                : gmailValid
                  ? 'border-teal-300'
                  : 'border-sky-200 hover:border-sky-300'
            }`}
          />
          {gmailValid && (
            <CheckCircle2
              className="w-4.5 h-4.5 text-teal-600 absolute right-3 top-1/2 -translate-y-1/2 animate-fade-slide"
              aria-hidden="true"
            />
          )}
        </div>
        {showGmailHelper && (
          <button
            type="button"
            onClick={handleAppendGmailSuffix}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 underline decoration-sky-300 underline-offset-2 transition-colors animate-fade-slide whitespace-nowrap"
          >
            + {gmail}@gmail.com olaraq tamamla
          </button>
        )}
        {errors.gmail && (
          <p className="text-xs text-rose-600 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.gmail}</span>
          </p>
        )}
      </div>

      {/* Message (max 500 chars) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="support-message" className="text-sm font-semibold text-slate-800">
            Mesajınız
          </label>
          <div className="flex items-center gap-2">
            <svg width="26" height="26" viewBox="0 0 28 28" className="-rotate-90" aria-hidden="true">
              <circle cx="14" cy="14" r={ringRadius} fill="none" stroke="#e0f2fe" strokeWidth="3" />
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                fill="none"
                stroke={ringColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 180ms ease, stroke 180ms ease' }}
              />
            </svg>
            <span
              className={`text-xs font-mono tabular-nums font-medium transition-colors ${
                msgLen >= 480 ? 'text-rose-600' : msgLen >= 400 ? 'text-amber-700' : 'text-slate-600'
              }`}
            >
              {msgLen}/500
            </span>
          </div>
        </div>
        <textarea
          id="support-message"
          rows={4}
          maxLength={500}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value.slice(0, 500));
            if (errors.message) {
              setErrors((prev) => ({ ...prev, message: undefined }));
            }
          }}
          placeholder="Riyaziyyat hazırlığı ilə bağlı sualınızı və ya dəstək müraciətinizi bura yazın..."
          className={`w-full resize-none rounded-xl border bg-white/95 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition-all input-math-focus ${
            errors.message
              ? 'border-rose-400 bg-rose-50/40'
              : msgValid
                ? 'border-teal-300'
                : 'border-sky-200 hover:border-sky-300'
          }`}
        />
        <div className="h-1.5 w-full rounded-full bg-sky-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-200 ease-out"
            style={{
              width: `${msgPercent}%`,
              backgroundColor: ringColor,
            }}
          />
        </div>
        {errors.message && (
          <p className="text-xs text-rose-600 flex items-center gap-1 animate-fade-slide">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.message}</span>
          </p>
        )}
      </div>

      {/* Recipient notice */}
      <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-sky-100">
        <span>Gmail ünvanı:</span>
        <span className="font-mono font-semibold text-sky-700">{TARGET_GMAIL}</span>
      </div>

      {/* Send actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={handleGmailClick}
          className="btn-shimmer group relative flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(5,150,105,0.55)] hover:shadow-[0_16px_32px_-10px_rgba(2,132,199,0.6)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap"
        >
          <Mail className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:rotate-6" aria-hidden="true" />
          <span>Gmail ilə Göndər</span>
        </button>

        <button
          type="submit"
          className="group flex items-center justify-center gap-2 rounded-xl border border-sky-300 bg-sky-50/90 px-5 py-3 text-sm font-semibold text-sky-900 hover:bg-sky-100 hover:border-sky-400 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4 shrink-0 text-sky-600 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          <span>Normal Göndər</span>
        </button>
      </div>

      <p className="text-[11px] text-center text-slate-500">
        Gmail ilə göndərdikdə hər şey hazır yazılmış açılır · Normal göndəriş 24–96 saat çəkə bilər
      </p>
    </form>
  );
}
