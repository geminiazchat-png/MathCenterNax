import { useCallback, useState } from 'react';
import {
  ChevronDown,
  Clock,
  KeyRound,
  Mail,
  MessageSquare,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { ConfettiBurst } from './components/ConfettiBurst';
import { LiveMathHeroVisual } from './components/LiveMathHeroVisual';
import { MathBackground } from './components/MathBackground';
import {
  GmailComposeModal,
  NormalWarningModal,
  SuccessModal,
  TeacherLoginModal,
} from './components/Modals';
import { PasswordChangeForm } from './components/PasswordChangeForm';
import { SupportForm } from './components/SupportForm';
import { TeacherPanel } from './components/TeacherPanel';
import {
  createSupportGmailDraft,
  GmailDraft,
  SITE_NAME,
  TARGET_GMAIL,
  TEACHER_NAME,
} from './types/support';

const FAQ_ITEMS = [
  {
    q: 'Gmail ilə göndərdikdə nə baş verir?',
    a: `Düyməyə basdıqda bütün məlumatlarınız (Ad və Soyad, Gmail və Mesaj) hazır formatda birbaşa ${TARGET_GMAIL} ünvanına yönləndirilir. Cihazınızda Gmail proqramı yoxdursa, avtomatik Gmail saytı açılır və yalnız "Göndər" düyməsinə basmağınız kifayət edir.`,
  },
  {
    q: 'Normal göndər ilə Gmail göndərişinin fərqi nədir?',
    a: 'Normal göndəriş mesajınızı birbaşa müəllimə panelinə çatdırır və cavab verilməsi 24–96 saat çəkə bilər. Daha tez cavab almaq üçün Gmail ilə müraciət etməyiniz tövsiyə olunur.',
  },
  {
    q: 'Şifrə dəyişdirmək üçün nələr lazımdır?',
    a: 'Şifrə dəyişdirmə bölməsində telefon nömrəniz (xx-xxx-xx-xx formatında), hesab adınız (6–20 simvol, boşluqsuz) və ad-soyadınız (maksimum 2 söz) tələb olunur.',
  },
];

export default function App() {
  const [heroMode, setHeroMode] = useState<'support' | 'password'>('support');
  const [gmailDraft, setGmailDraft] = useState<GmailDraft | null>(null);
  const [pendingNormal, setPendingNormal] = useState<{
    fullName: string;
    gmail: string;
    message: string;
  } | null>(null);
  const [normalSending, setNormalSending] = useState(false);
  const [normalError, setNormalError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    title: string;
    subtitle: string;
    code?: string;
  } | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [supportResetSignal, setSupportResetSignal] = useState(0);

  // Teacher auth state (token strictly in React memory)
  const [loginOpen, setLoginOpen] = useState(false);
  const [teacherToken, setTeacherToken] = useState<string | null>(null);
  const [teacherPanelOpen, setTeacherPanelOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const fireConfetti = useCallback(() => {
    setConfettiTrigger((c) => c + 1);
  }, []);

  const handleOpenGmail = useCallback((draft: GmailDraft) => {
    setGmailDraft(draft);
    fireConfetti();
  }, [fireConfetti]);

  const handleRequestNormalSend = useCallback(
    (payload: { fullName: string; gmail: string; message: string }) => {
      setNormalError(null);
      setPendingNormal(payload);
    },
    []
  );

  const handleSwitchPendingToGmail = () => {
    if (!pendingNormal) return;
    const draft = createSupportGmailDraft(
      pendingNormal.fullName,
      pendingNormal.gmail,
      pendingNormal.message
    );
    setPendingNormal(null);

    const link = document.createElement('a');
    link.href = draft.webUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();

    handleOpenGmail(draft);
  };

  const handleConfirmNormalSend = async () => {
    if (!pendingNormal || normalSending) return;
    setNormalSending(true);
    setNormalError(null);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingNormal),
      });
      const data = await res.json();
      if (!res.ok) {
        setNormalError(data?.error || 'Mesaj göndərilə bilmədi.');
        return;
      }
      setPendingNormal(null);
      setSupportResetSignal((s) => s + 1);
      fireConfetti();
      setSuccessInfo({
        title: 'Mesajınız göndərildi!',
        subtitle:
          'Müraciətiniz müəllimə panelinə çatdırıldı. Normal göndəriş üçün cavab müddəti 24–96 saat çəkə bilər.',
        code: data.id,
      });
    } catch {
      setNormalError('Serverlə əlaqə yaradıla bilmədi.');
    } finally {
      setNormalSending(false);
    }
  };

  const handlePasswordSubmit = async (payload: {
    fullName: string;
    username: string;
    phone: string;
  }) => {
    const res = await fetch('/api/password-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Sorğu göndərilə bilmədi.');
    }
    fireConfetti();
    setSuccessInfo({
      title: 'Şifrə sorğunuz qeydə alındı!',
      subtitle:
        'Şifrə dəyişdirmə müraciətiniz müəllimə Aynur Əhmədovanın panelinə göndərildi.',
      code: data.id,
    });
  };

  const handleProfileClick = () => {
    if (teacherToken) {
      setTeacherPanelOpen(true);
    } else {
      setLoginOpen(true);
    }
  };

  const handleTeacherLoginSuccess = (token: string) => {
    setTeacherToken(token);
    setLoginOpen(false);
    setTeacherPanelOpen(true);
    fireConfetti();
  };

  const handleTeacherLogout = async () => {
    if (teacherToken) {
      try {
        await fetch('/api/teacher/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${teacherToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setTeacherToken(null);
    setTeacherPanelOpen(false);
  };

  const handleUnauthorized = useCallback(() => {
    setTeacherToken(null);
    setTeacherPanelOpen(false);
    setLoginOpen(true);
  }, []);

  const jumpToPasswordSection = () => {
    setHeroMode('password');
    const el = document.getElementById('sifre-deyisdir');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const jumpToSupportSection = () => {
    setHeroMode('support');
    const el = document.getElementById('destek-merkezi');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip">
      <MathBackground />
      <ConfettiBurst trigger={confettiTrigger} />

      {/* Top Navigation Bar — clean single row, 3 zones */}
      <header className="sticky top-0 z-40 border-b border-sky-200/70 bg-white/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand mark */}
          <a
            href="#destek-merkezi"
            onClick={(e) => {
              e.preventDefault();
              jumpToSupportSection();
            }}
            className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 group"
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 36 36"
              fill="none"
              className="shrink-0 transition-transform duration-300 group-hover:rotate-12"
              aria-hidden="true"
            >
              <rect width="36" height="36" rx="10" fill="url(#brandGrad)" />
              <path d="M11 13H25M15 13V24M21 13V21.5C21 23 22 24 23.5 24" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              <defs>
                <linearGradient id="brandGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#0284c7" />
                  <stop offset="0.55" stopColor="#0ea5e9" />
                  <stop offset="1" stopColor="#4f46e5" />
                </linearGradient>
              </defs>
            </svg>
            <span>{SITE_NAME}</span>
          </a>

          {/* Zone 2: Clean single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#destek-merkezi"
              onClick={(e) => {
                e.preventDefault();
                jumpToSupportSection();
              }}
              className="relative py-1 hover:text-sky-700 transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-sky-500 after:transition-all hover:after:w-full"
            >
              Dəstək Mərkəzi
            </a>
            <a
              href="#sifre-deyisdir"
              onClick={(e) => {
                e.preventDefault();
                jumpToPasswordSection();
              }}
              className="relative py-1 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-indigo-500 after:transition-all hover:after:w-full"
            >
              Şifrə Dəyişdir
            </a>
            <a
              href="#nece-isleyir"
              className="relative py-1 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-teal-500 after:transition-all hover:after:w-full"
            >
              Necə İşləyir?
            </a>
          </nav>

          {/* Zone 3: Top-right Profile / Giriş et button */}
          <button
            type="button"
            onClick={handleProfileClick}
            className="btn-shimmer flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(2,132,199,0.55)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{teacherToken ? 'Profil Paneli' : 'Giriş et'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section
          id="destek-merkezi"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16 sm:pb-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left column — Identity, Kinetic Headline & Live Math Canvas */}
            <div className="lg:col-span-6 space-y-6 animate-rise-in">
              <div className="space-y-3">
                <p className="text-sm font-medium text-sky-700 flex flex-wrap items-center gap-2">
                  <span>Riyaziyyat Hazırlığı</span>
                  <span aria-hidden="true" className="text-sky-300">·</span>
                  <span>Müəllimə: {TEACHER_NAME}</span>
                </p>

                <h1
                  className="text-4xl sm:text-5xl lg:text-[3.4rem] font-display font-extrabold tracking-tight leading-[1.08] text-slate-900"
                  style={{ textWrap: 'balance' }}
                >
                  Suallarınız üçün{' '}
                  <span className="text-gradient-flow">sürətli və rahat</span>{' '}
                  dəstək mərkəzi
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  Müraciətinizi birbaşa Gmail ilə <span className="font-mono text-sm font-semibold text-sky-800">{TARGET_GMAIL}</span> ünvanına hazır şəkildə göndərin və ya normal göndərişlə müəllimə panelinə çatdırın.
                </p>
              </div>

              {/* Quick action links */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setHeroMode('support')}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    heroMode === 'support'
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'bg-white/85 border border-sky-200 text-sky-900 hover:bg-sky-50'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Dəstək Mesajı</span>
                </button>

                <button
                  type="button"
                  onClick={jumpToPasswordSection}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    heroMode === 'password'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-white/85 border border-indigo-200 text-indigo-900 hover:bg-indigo-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Şifrə Dəyişdir</span>
                </button>
              </div>

              {/* Live animated mathematical SVG visualization (no images) */}
              <div className="pt-1 animate-rise-in delay-200">
                <LiveMathHeroVisual />
              </div>

              {/* Quiet unboxed summary metrics */}
              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-sky-200/70 animate-rise-in delay-300">
                <div>
                  <p className="text-lg sm:text-xl font-display font-bold text-emerald-700 tabular-nums">
                    Gmail
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">Ən sürətli cavab</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-display font-bold text-amber-700 tabular-nums">
                    24–96 saat
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">Normal göndəriş</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-display font-bold text-sky-700 tabular-nums">
                    500 simvol
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">Maksimum mesaj</p>
                </div>
              </div>
            </div>

            {/* Right column — Animated Gradient-Bordered Form Card */}
            <div className="lg:col-span-6 animate-rise-in delay-100">
              <div className="relative p-[2px] rounded-[1.75rem] animated-gradient-border shadow-[0_26px_65px_-24px_rgba(2,132,199,0.36)]">
                <div className="rounded-[1.65rem] bg-white/95 backdrop-blur-xl p-5 sm:p-7">
                  {/* Segmented switcher inside form card */}
                  <div className="flex items-center gap-1 p-1 rounded-2xl bg-sky-50 border border-sky-100 mb-6">
                    <button
                      type="button"
                      onClick={() => setHeroMode('support')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        heroMode === 'support'
                          ? 'bg-white text-sky-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
                      <span>Dəstək Mesajı</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setHeroMode('password')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        heroMode === 'password'
                          ? 'bg-white text-indigo-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <KeyRound className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                      <span>Şifrə Dəyişdir</span>
                    </button>
                  </div>

                  {heroMode === 'support' ? (
                    <div key="tab-support" className="animate-fade-slide">
                      <div className="mb-5">
                        <h2 className="text-xl font-display font-bold text-slate-900">
                          Müəlliməyə mesaj göndər
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1">
                          Ad-soyad (maks. 2 söz), @gmail.com ünvanı və mesajınızı yazın.
                        </p>
                      </div>
                      <SupportForm
                        resetSignal={supportResetSignal}
                        onOpenGmail={handleOpenGmail}
                        onRequestNormalSend={handleRequestNormalSend}
                      />
                    </div>
                  ) : (
                    <div key="tab-password" className="animate-fade-slide">
                      <div className="mb-5">
                        <h2 className="text-xl font-display font-bold text-slate-900">
                          Şifrə dəyişdirmə müraciəti
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1">
                          Telefon nömrəsi, hesab adı və ad-soyad məlumatlarını doldurun.
                        </p>
                      </div>
                      <PasswordChangeForm
                        idPrefix="hero-pw"
                        onSubmitted={handlePasswordSubmit}
                        onOpenGmail={handleOpenGmail}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DEDICATED ŞİFRƏ DƏYİŞDİR SECTION */}
        <section
          id="sifre-deyisdir"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-sky-200/70"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-lg animate-float-gentle">
                <KeyRound className="w-7 h-7" aria-hidden="true" />
              </div>

              <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
                Şifrə dəyişdir bölməsi
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Hesab şifrənizi yeniləmək üçün aşağıdakı məlumatları düzgün formatda daxil edin. Bütün sahələr məcburidir.
              </p>

              <ul className="space-y-3 text-sm text-slate-700 pt-2">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-slate-900">Telefon nömrəsi:</strong> mütləq{' '}
                    <span className="font-mono text-indigo-700">xx-xxx-xx-xx</span> formatında
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4.5 h-4.5 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-slate-900">Hesab adı:</strong> minimum 6, maksimum 20 simvol, boşluqsuz
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4.5 h-4.5 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="text-slate-900">Ad və Soyad:</strong> bir sahədə maksimum 2 söz
                  </span>
                </li>
              </ul>

              {/* Pure animated geometric key-wave SVG graphic (no images) */}
              <svg
                viewBox="0 0 360 80"
                className="w-full max-w-sm h-20 overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M0 40 Q 45 8, 90 40 T 180 40 T 270 40 T 360 40"
                  fill="none"
                  stroke="#6366f1"
                  strokeOpacity="0.45"
                  strokeWidth="2.5"
                  className="animate-wave-dash"
                />
                <path
                  d="M0 40 Q 45 72, 90 40 T 180 40 T 270 40 T 360 40"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeOpacity="0.45"
                  strokeWidth="2.5"
                  className="animate-wave-dash"
                  style={{ animationDirection: 'reverse', animationDuration: '10s' }}
                />
              </svg>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-white/92 backdrop-blur-xl border border-indigo-200/80 p-6 sm:p-8 shadow-[0_22px_55px_-22px_rgba(79,70,229,0.28)]">
                <PasswordChangeForm
                  idPrefix="section-pw"
                  onSubmitted={handlePasswordSubmit}
                  onOpenGmail={handleOpenGmail}
                />
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS & FAQ */}
        <section
          id="nece-isleyir"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-t border-sky-200/70"
        >
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl font-display font-extrabold tracking-tight text-slate-900">
              Necə işləyir?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Hər iki göndəriş üsulu sadədir və bütün məlumatlar təhlükəsiz şəkildə müəlliməyə çatdırılır.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            <div className="group rounded-2xl bg-white/88 backdrop-blur-md border border-sky-200/80 p-6 hover:-translate-y-1 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                <MessageSquare className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 mb-1.5">
                01. Məlumatları doldurun
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Ad-soyad (maks. 2 söz), sonu @gmail.com olan ünvan və 500 simvola qədər mesajınızı yazın.
              </p>
            </div>

            <div className="group rounded-2xl bg-white/88 backdrop-blur-md border border-emerald-200/80 p-6 hover:-translate-y-1 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                <Mail className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 mb-1.5">
                02. Gmail ilə sürətli göndər
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Mesajınız hazır formada {TARGET_GMAIL} ünvanına açılır; Gmail proqramı yoxdursa saytı açılır.
              </p>
            </div>

            <div className="group rounded-2xl bg-white/88 backdrop-blur-md border border-amber-200/80 p-6 hover:-translate-y-1 transition-all duration-200">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 mb-1.5">
                03. Normal göndəriş
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Normal göndərdikdə müraciət müəllimə panelinə düşür və cavab müddəti 24–96 saat çəkə bilər.
              </p>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="max-w-3xl space-y-3">
            <h3 className="text-xl font-display font-bold text-slate-900 mb-3">
              Tez-tez verilən suallar
            </h3>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-white/90 border border-sky-200/80 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-semibold text-slate-900 hover:text-sky-800 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4.5 h-4.5 text-sky-600 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed animate-fade-slide">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-sky-200/70 bg-white/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-display font-bold text-slate-900">{SITE_NAME}</span>
            <span aria-hidden="true" className="text-sky-300">·</span>
            <span>Riyaziyyat Hazırlığı</span>
            <span aria-hidden="true" className="text-sky-300">·</span>
            <span>Müəllimə: {TEACHER_NAME}</span>
          </div>

          <a
            href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(TARGET_GMAIL)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono font-medium text-sky-700 hover:text-sky-900 transition-colors"
          >
            {TARGET_GMAIL}
          </a>
        </div>
      </footer>

      {/* Modals */}
      <NormalWarningModal
        open={Boolean(pendingNormal)}
        sending={normalSending}
        error={normalError}
        onClose={() => {
          if (!normalSending) {
            setPendingNormal(null);
            setNormalError(null);
          }
        }}
        onSwitchToGmail={handleSwitchPendingToGmail}
        onConfirmNormal={handleConfirmNormalSend}
      />

      <GmailComposeModal
        draft={gmailDraft}
        onClose={() => setGmailDraft(null)}
      />

      <SuccessModal
        info={successInfo}
        onClose={() => setSuccessInfo(null)}
      />

      <TeacherLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={handleTeacherLoginSuccess}
      />

      <TeacherPanel
        open={teacherPanelOpen && Boolean(teacherToken)}
        token={teacherToken || ''}
        onClose={() => setTeacherPanelOpen(false)}
        onLogout={handleTeacherLogout}
        onUnauthorized={handleUnauthorized}
      />
    </div>
  );
}
