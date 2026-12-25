import { z } from 'zod';
import { todayInJakarta } from '@/lib/dates';

const optionalString = z
  .string()
  .nullish()
  .transform((value) => value ?? '');

function optionalDigits(pattern: RegExp, message: string) {
  return optionalString
    .transform((value) => value.trim())
    .refine((value) => value === '' || pattern.test(value), message)
    .transform((value) => value || null);
}

export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, '');

  return digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
}

export const patientSchema = z.object({
  full_name: z.string().trim().min(1, 'patients.errors.nameRequired').max(200, 'patients.errors.nameTooLong'),
  nik: optionalDigits(/^\d{16}$/, 'patients.errors.nik'),
  bpjs_number: optionalDigits(/^\d{13}$/, 'patients.errors.bpjs'),
  birth_date: z
    .string()
    .min(1, 'patients.errors.birthRequired')
    .pipe(z.iso.date('patients.errors.birthInvalid'))
    .refine((value) => value <= todayInJakarta(), 'patients.errors.birthFuture'),
  sex: z.enum(['male', 'female'], { error: 'patients.errors.sex' }),
  phone: optionalString
    .transform(normalizePhone)
    .refine((value) => value === '' || /^0\d{8,13}$/.test(value), 'patients.errors.phone')
    .transform((value) => value || null),
  address: optionalString
    .transform((value) => value.trim())
    .refine((value) => value.length <= 500, 'patients.errors.addressTooLong')
    .transform((value) => value || null),
});

export type PatientInput = z.input<typeof patientSchema>;
export type PatientValues = z.output<typeof patientSchema>;

export type PatientSearch = { kind: 'number'; digits: string; phone: string } | { kind: 'name'; text: string };

export function parsePatientSearch(input: string): PatientSearch | null {
  const text = input.trim();

  if (text.length < 2) return null;

  if (/^[\d\s+-]+$/.test(text)) {
    const digits = text.replace(/\D/g, '');

    return digits.length < 2 ? null : { kind: 'number', digits, phone: normalizePhone(text) };
  }

  return { kind: 'name', text };
}

export function formatPhone(phone: string) {
  return /^08\d{8,12}$/.test(phone) ? `${phone.slice(0, 4)}-${phone.slice(4, 8)}-${phone.slice(8)}` : phone;
}

export function formatIdNumber(value: string) {
  return /^\d{10,}$/.test(value) ? value.replace(/(\d{4})(?=\d)/g, '$1 ') : value;
}

export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function ageInYears(birthDate: string, today: string = todayInJakarta()) {
  const [by, bm, bd] = birthDate.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  const hadBirthday = tm > bm || (tm === bm && td >= bd);

  return ty - by - (hadBirthday ? 0 : 1);
}

export function patientWriteErrorMessage(error: { code?: string; message?: string }) {
  if (error.code === '23505') {
    if (error.message?.includes('patients_organization_nik_key')) {
      return 'patients.errors.nikTaken';
    }

    if (error.message?.includes('patients_organization_bpjs_key')) {
      return 'patients.errors.bpjsTaken';
    }
  }

  if (error.code === '42501') {
    return 'patients.errors.noAccess';
  }

  return 'patients.errors.failed';
}

export function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter((part) => /^[a-z]/i.test(part) && !part.endsWith('.'))
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

export const AGE_GROUPS = [
  { key: 'balita', range: '0–5', max: 5 },
  { key: 'anak', range: '6–17', max: 17 },
  { key: 'dewasa', range: '18–44', max: 44 },
  { key: 'pralansia', range: '45–59', max: 59 },
  { key: 'lansia', range: '60+', max: Infinity },
] as const;

export type PatientStats = {
  total: number;
  male: number;
  female: number;
  bpjs: number;
  newThisMonth: number;
  ages: Record<(typeof AGE_GROUPS)[number]['key'], number>;
  birthdays: { id: string; full_name: string; age: number }[];
  recent: {
    id: string;
    full_name: string;
    sex: string;
    birth_date: string;
    bpjs_number: string | null;
    created_at: string;
  }[];
};
