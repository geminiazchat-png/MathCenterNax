export const TARGET_GMAIL = 'wchatgmailglobal@gmail.com';
export const TEACHER_NAME = 'Aynur Əhmədova';
export const SITE_NAME = 'AynurMath Support';

export type MessageStatus = 'new' | 'read' | 'resolved';

export interface SupportMessage {
  id: string;
  fullName: string;
  gmail: string;
  message: string;
  status: MessageStatus;
  createdAt: string;
}

export interface PasswordRequest {
  id: string;
  fullName: string;
  username: string;
  phone: string;
  status: MessageStatus;
  createdAt: string;
}

export interface GmailDraft {
  to: string;
  subject: string;
  body: string;
  webUrl: string;
  mailtoUrl: string;
  kind: 'support' | 'password';
}

export function countWords(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Prevents entering more than 2 words while preserving smooth typing.
 */
export function sanitizeFullNameInput(raw: string): { value: string; blockedThirdWord: boolean } {
  // Collapse multiple consecutive spaces and disallow leading spaces
  const noLeading = raw.replace(/^\s+/, '').replace(/\s{2,}/g, ' ');
  const parts = noLeading.split(' ');
  const nonEmpty = parts.filter(Boolean);

  if (nonEmpty.length > 2) {
    return {
      value: nonEmpty.slice(0, 2).join(' '),
      blockedThirdWord: true,
    };
  }

  // Prevent trailing space after 2 complete words
  if (nonEmpty.length === 2 && noLeading.endsWith(' ')) {
    return {
      value: nonEmpty.join(' '),
      blockedThirdWord: true,
    };
  }

  return {
    value: noLeading.slice(0, 60),
    blockedThirdWord: false,
  };
}

export function validateFullName(value: string): string | null {
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return 'Ad və soyad daxil etmək mütləqdir.';
  }
  const words = cleaned.split(' ').filter(Boolean);
  if (words.length > 2) {
    return 'Ad və soyad sahəsində maksimum 2 söz ola bilər.';
  }
  if (cleaned.length < 2) {
    return 'Ad və soyad çox qısadır.';
  }
  return null;
}

export function validateGmail(value: string): string | null {
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) {
    return 'Gmail ünvanı daxil etmək mütləqdir.';
  }
  if (/\s/.test(cleaned)) {
    return 'Gmail ünvanında boşluq olmamalıdır.';
  }
  if (!cleaned.endsWith('@gmail.com')) {
    return 'Gmail ünvanının sonu mütləq @gmail.com olmalıdır.';
  }
  const local = cleaned.slice(0, -'@gmail.com'.length);
  if (!local || !/^[a-z0-9._%+-]+$/.test(local)) {
    return 'Zəhmət olmasa düzgün @gmail.com ünvanı yazın.';
  }
  return null;
}

export function validateMessage(value: string): string | null {
  const cleaned = value.trim();
  if (!cleaned) {
    return 'Mesajınızı yazın.';
  }
  if (cleaned.length > 500) {
    return 'Mesaj maksimum 500 simvol ola bilər.';
  }
  return null;
}

/**
 * Formats digits into exact xx-xxx-xx-xx phone pattern.
 */
export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 9);
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 2));
  if (digits.length > 2) parts.push(digits.slice(2, 5));
  if (digits.length > 5) parts.push(digits.slice(5, 7));
  if (digits.length > 7) parts.push(digits.slice(7, 9));
  return parts.join('-');
}

export function validatePhone(value: string): string | null {
  const cleaned = value.trim();
  if (!cleaned) {
    return 'Telefon nömrəsi daxil etmək mütləqdir.';
  }
  if (!/^\d{2}-\d{3}-\d{2}-\d{2}$/.test(cleaned)) {
    return 'Telefon nömrəsi xx-xxx-xx-xx formatında olmalıdır.';
  }
  return null;
}

export function validateUsername(value: string): string | null {
  if (!value) {
    return 'Hesab adı daxil etmək mütləqdir.';
  }
  if (/\s/.test(value)) {
    return 'Hesab adında boşluq qoymaq olmaz.';
  }
  if (value.length < 6) {
    return 'Hesab adı minimum 6 simvol olmalıdır.';
  }
  if (value.length > 20) {
    return 'Hesab adı maksimum 20 simvol ola bilər.';
  }
  return null;
}

export function buildGmailWebUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function createSupportGmailDraft(fullName: string, gmail: string, message: string): GmailDraft {
  const cleanName = fullName.trim().replace(/\s+/g, ' ');
  const cleanGmail = gmail.trim().toLowerCase();
  const cleanMessage = message.trim();
  const subject = `AynurMath Support — ${cleanName}`;
  const body = [
    `Salam Aynur müəllimə,`,
    ``,
    `Ad və Soyad: ${cleanName}`,
    `Gmail: ${cleanGmail}`,
    ``,
    `Mesaj:`,
    cleanMessage,
    ``,
    `— AynurMath Support vasitəsilə göndərildi`,
  ].join('\n');

  return {
    to: TARGET_GMAIL,
    subject,
    body,
    webUrl: buildGmailWebUrl(TARGET_GMAIL, subject, body),
    mailtoUrl: buildMailtoUrl(TARGET_GMAIL, subject, body),
    kind: 'support',
  };
}

export function createPasswordGmailDraft(fullName: string, username: string, phone: string): GmailDraft {
  const cleanName = fullName.trim().replace(/\s+/g, ' ');
  const subject = `AynurMath Şifrə Dəyişdirmə Sorğusu — ${cleanName}`;
  const body = [
    `Salam Aynur müəllimə,`,
    ``,
    `Şifrə dəyişdirmək üçün müraciət edirəm:`,
    `Ad və Soyad: ${cleanName}`,
    `Hesab adı: ${username}`,
    `Telefon nömrəsi: ${phone}`,
    ``,
    `— AynurMath Support vasitəsilə göndərildi`,
  ].join('\n');

  return {
    to: TARGET_GMAIL,
    subject,
    body,
    webUrl: buildGmailWebUrl(TARGET_GMAIL, subject, body),
    mailtoUrl: buildMailtoUrl(TARGET_GMAIL, subject, body),
    kind: 'password',
  };
}

export function formatAzDate(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString('az-AZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
