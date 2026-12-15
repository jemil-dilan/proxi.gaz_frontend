import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApiError, VendorSessionIdentityDTO } from '@proxigaz/api';
import { setVendorOpenStatus } from '@proxigaz/api';
import { toast } from 'sonner';
import { useI18n } from '@proxigaz/i18n';
import { api } from '../lib/api';
import { errorToMessage } from '../lib/error';

/**
 * The shop's master switch (ADR 0012): closed means nothing sells, whatever
 * the offers say. Optimistic — the toggle flips instantly and rolls back
 * with a toast if the backend refuses.
 */
export function OpenToggle({ isOpenNow }: { isOpenNow: boolean }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (isOpen: boolean) => setVendorOpenStatus(api, { isOpenNow: isOpen }),
    onMutate: async (isOpen) => {
      await queryClient.cancelQueries({ queryKey: ['vendor-session'] });
      const previous = queryClient.getQueryData<VendorSessionIdentityDTO>(['vendor-session']);
      if (previous) {
        queryClient.setQueryData<VendorSessionIdentityDTO>(['vendor-session'], { ...previous, isOpenNow: isOpen });
      }
      return { previous };
    },
    onSuccess: (_data, isOpen) => {
      toast.success(t(isOpen ? 'vendor.toastOpened' : 'vendor.toastClosed'));
    },
    onError: (error, _isOpen, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['vendor-session'], context.previous);
      }
      toast.error(errorToMessage(error as ApiError, t));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['vendor-session'] });
    },
  });

  return (
    <section className="rounded-[var(--pg-radius-lg)] border border-[var(--pg-anthracite)]/10 bg-[var(--pg-surface-card)] p-4 shadow-[var(--pg-shadow-1)]">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{t('vendor.openToggleTitle')}</h2>
          <p className="mt-0.5 text-xs text-[var(--pg-ink-muted)]">{t('vendor.openToggleHint')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isOpenNow}
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(!isOpenNow)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-[var(--pg-duration-fast)] ${
            isOpenNow ? 'bg-[var(--pg-green)]' : 'bg-[var(--pg-anthracite)]/25'
          } disabled:opacity-60`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-[var(--pg-shadow-1)] transition-transform duration-[var(--pg-duration-fast)] ${
              isOpenNow ? 'translate-x-7' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
      <p aria-live="polite" className="mt-2 text-xs font-medium">
        <span className={isOpenNow ? 'text-[var(--pg-green)]' : 'text-[var(--pg-ink-muted)]'}>
          {isOpenNow ? t('vendor.openNow') : t('vendor.closedNow')}
        </span>
      </p>
    </section>
  );
}
