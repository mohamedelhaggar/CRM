import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ChannelType, ContactSource, CurrencyCode, DealStage } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEAL_STAGES: {
  key: DealStage;
  label: string;
  shortLabel: string;
  colorClass: string;
  dotClass: string;
}[] = [
  {
    key: 'new_inquiry',
    label: 'استفسار جديد',
    shortLabel: 'استفسار',
    colorClass: 'bg-slate-100 text-slate-800 border-slate-200',
    dotClass: 'bg-slate-500',
  },
  {
    key: 'awaiting_cod_confirmation',
    label: 'بانتظار تأكيد COD',
    shortLabel: 'تأكيد COD',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  {
    key: 'confirmed_for_shipping',
    label: 'مؤكد للشحن',
    shortLabel: 'مؤكد',
    colorClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  {
    key: 'in_transit',
    label: 'قيد الشحن',
    shortLabel: 'قيد الشحن',
    colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  {
    key: 'delivered',
    label: 'تم التسليم',
    shortLabel: 'تم التسليم',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  {
    key: 'rto_returned',
    label: 'مرتجع (RTO)',
    shortLabel: 'مرتجع',
    colorClass: 'bg-red-50 text-red-800 border-red-200',
    dotClass: 'bg-red-500',
  },
];

export const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  EGP: 'ج.م',
  SAR: 'ر.س',
  AED: 'د.إ',
};

export const CHANNEL_LABELS: Record<ChannelType, string> = {
  whatsapp: 'واتساب',
  instagram: 'إنستجرام',
  messenger: 'ماسنجر',
};

export const SOURCE_LABELS: Record<ContactSource, string> = {
  whatsapp: 'واتساب',
  instagram: 'إنستجرام',
  messenger: 'ماسنجر',
  store: 'متجر إلكتروني',
  manual: 'إدخال يدوي',
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'EGP'): string {
  const formatted = new Intl.NumberFormat('ar-EG', {
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
  return `${formatted} ${CURRENCY_LABELS[currency] || currency}`;
}

export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

export function normalizeArabicText(input: string): string {
  return normalizeArabicDigits(input)
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

export function normalizePhone(
  rawPhone: string,
  defaultCountryCode: string = '+20'
): { normalized: string; countryCode: string } {
  const ascii = normalizeArabicDigits(rawPhone).replace(/[\s\-().]/g, '');
  let cleaned = ascii.replace(/^00/, '+');

  if (cleaned.startsWith('+20')) {
    const rest = cleaned.slice(3).replace(/^0+/, '');
    return { normalized: `+20${rest}`, countryCode: '+20' };
  }
  if (cleaned.startsWith('+966')) {
    const rest = cleaned.slice(4).replace(/^0+/, '');
    return { normalized: `+966${rest}`, countryCode: '+966' };
  }
  if (cleaned.startsWith('+971')) {
    const rest = cleaned.slice(4).replace(/^0+/, '');
    return { normalized: `+971${rest}`, countryCode: '+971' };
  }
  if (cleaned.startsWith('+')) {
    return { normalized: cleaned, countryCode: defaultCountryCode };
  }

  // Handle numbers without + prefix
  if (cleaned.startsWith('20') && cleaned.length >= 12) {
    return { normalized: `+${cleaned}`, countryCode: '+20' };
  }
  if (cleaned.startsWith('966') && cleaned.length >= 12) {
    return { normalized: `+${cleaned}`, countryCode: '+966' };
  }
  if (cleaned.startsWith('971') && cleaned.length >= 12) {
    return { normalized: `+${cleaned}`, countryCode: '+971' };
  }

  const digitsOnly = cleaned.replace(/\D/g, '').replace(/^0+/, '');
  return {
    normalized: `${defaultCountryCode}${digitsOnly}`,
    countryCode: defaultCountryCode,
  };
}

export function getMinutesSince(isoDate: string): number {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
}

export function formatRelativeMinutes(isoDate: string): string {
  const mins = getMinutesSince(isoDate);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} يوم`;
}
