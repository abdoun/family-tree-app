import type { I18n } from './i18n/i18n.service';

const FIELD_KEYS: Record<string, string> = {
  name: 'apiError.field.name',
  email: 'apiError.field.email',
  password: 'apiError.field.password',
  password_confirmation: 'apiError.field.password_confirmation',
  captcha_id: 'apiError.field.captcha_id',
  captcha_answer: 'apiError.field.captcha_answer',
  family_id: 'apiError.field.family_id',
  parent_id: 'apiError.field.parent_id',
  born_date: 'apiError.field.born_date',
  died_date: 'apiError.field.died_date',
  gender: 'apiError.field.gender',
  status: 'apiError.field.status',
  spouse_name: 'apiError.field.spouse_name',
  notes: 'apiError.field.notes',
  role: 'apiError.field.role',
  is_active: 'apiError.field.is_active',
};

interface ApiErrorBody {
  message?: unknown;
  errors?: Record<string, unknown>;
}

/** Converts HTTP/API errors into localized messages; never surfaces raw
 *  backend text (usually English) to the user. */
export function extractApiError(err: unknown, i18n: I18n): string {
  const t = (key: string, params?: Record<string, string | number>): string => i18n.t(key, params);
  const e = err as { status?: number; error?: unknown } | null;
  const status = typeof e?.status === 'number' ? e.status : undefined;
  const body: ApiErrorBody | null =
    e?.error && typeof e.error === 'object' ? (e.error as ApiErrorBody) : null;
  const raw = typeof body?.message === 'string' ? body.message.toLowerCase() : '';

  if (status === 0) return t('apiError.network');

  if (status === 401) {
    if (/credential|password|invalid.*login|these credentials/.test(raw)) {
      return t('apiError.invalidCredentials');
    }
    return t('apiError.unauthenticated');
  }
  if (status === 403) return t('apiError.unauthorized');
  if (status === 404) return t('apiError.notFound');
  if (status === 429) return t('apiError.tooManyRequests');
  if (status !== undefined && status >= 500) return t('apiError.serverError');

  if (status === 422 || body?.errors) {
    const messages = translateValidation(body?.errors, t);
    return messages.length ? messages.slice(0, 3).join(' ') : t('apiError.validation');
  }

  if (raw) return translateMessage(raw, t);
  return t('common.error');
}

function translateValidation(
  errors: Record<string, unknown> | undefined,
  t: (key: string, params?: Record<string, string | number>) => string,
): string[] {
  if (!errors || typeof errors !== 'object') return [];
  const out: string[] = [];
  for (const [field, value] of Object.entries(errors)) {
    const key = FIELD_KEYS[field];
    const label = key ? t(key) : null;
    const messages = Array.isArray(value) ? value : [value];
    for (const item of messages) {
      const text = String(item ?? '').toLowerCase();
      if (/captcha|security|verification/.test(text)) {
        out.push(t('apiError.captcha'));
      } else if (!label) {
        out.push(t('apiError.validation'));
      } else if (/confirmation|match/.test(text)) {
        out.push(t('userForm.passwordsMismatch'));
      } else if (/already been taken|unique|exists/.test(text)) {
        out.push(t('apiError.alreadyExists', { field: label }));
      } else if (/required/.test(text)) {
        out.push(t('apiError.fieldRequired', { field: label }));
      } else if (/at least|minimum|min:/.test(text)) {
        out.push(t('apiError.tooShort', { field: label }));
      } else {
        out.push(t('apiError.fieldInvalid', { field: label }));
      }
    }
  }
  return [...new Set(out)];
}

function translateMessage(
  raw: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (/captcha|security check|verification code/.test(raw)) return t('apiError.captcha');
  if (/credential|password|unauthenticated|token/.test(raw)) return t('apiError.invalidCredentials');
  if (/permission|unauthorized|forbidden|not allowed/.test(raw)) return t('apiError.unauthorized');
  if (/not found/.test(raw)) return t('apiError.notFound');
  if (/delete.*famil|famil.*delete|dependent|cannot delete|can't delete/.test(raw)) {
    return t('apiError.deleteBlocked');
  }
  if (/too many|rate limit/.test(raw)) return t('apiError.tooManyRequests');
  if (/validation|given data was invalid/.test(raw)) return t('apiError.validation');
  return t('common.error');
}
