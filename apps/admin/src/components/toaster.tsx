import { Toaster as SonnerToaster } from 'sonner';

/** One Toaster at the root, per sonner guidance. Brand-styled via inline
 *  toastOptions (sonner's injected styles win over classes). */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      richColors
      toastOptions={{
        style: {
          fontFamily: 'var(--pg-font-ui)',
          borderRadius: 'var(--pg-radius-md)',
          border: '1px solid rgb(41 51 47 / 0.12)',
        },
      }}
    />
  );
}
