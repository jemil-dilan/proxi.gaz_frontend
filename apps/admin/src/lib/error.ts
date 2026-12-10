import type { ApiError } from '@proxigaz/api';
import type { Translator } from '@proxigaz/i18n';

/** Charter tone rule: never raw HTTP codes; a human action to perform. */
export function errorToMessage(error: ApiError, t: Translator): string {
  if (error.status === 401) return t('error.unauthorized');
  if (error.status === 403) return t('error.forbidden');
  if (error.status === 404) return t('error.notFound');
  if (error.status === 409 && error.code === 'PROXIGAZ-409-003') return t('brands.errorDuplicate');
  if (error.status === 429) return t('error.rateLimited');
  if (Array.isArray(error.fieldErrors) && error.fieldErrors.length > 0) return t('error.validation');
  return t('error.generic');
}
