import { useState, type FormEvent } from 'react';
import { useI18n } from '@proxigaz/i18n';
import { Button } from '@proxigaz/ui';
import { Checkbox, Field, inputClass } from './ui';
import type { VendorDTO, VendorWriteDTO } from '@proxigaz/api';

export interface VendorFormValues {
  name: string;
  email: string;
  phone: string;
  latitude: number;
  longitude: number;
  addressText: string;
  isStation: boolean;
  deliveryFeeType: 'NONE' | 'FIXED';
  deliveryFeeAmount: number;
}

const PHONE_PATTERN = /^[26]\d{8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function valuesFromVendor(vendor: VendorDTO): VendorFormValues {
  return {
    name: vendor.name,
    email: vendor.email ?? '',
    phone: vendor.phone.number,
    latitude: vendor.latitude,
    longitude: vendor.longitude,
    addressText: vendor.addressText ?? '',
    isStation: vendor.isStation,
    deliveryFeeType: vendor.deliveryFeeType === 'FIXED' ? 'FIXED' : 'NONE',
    deliveryFeeAmount: vendor.deliveryFeeAmount?.value ?? 0,
  };
}

export function writeDTOFromValues(values: VendorFormValues): VendorWriteDTO {
  return {
    name: values.name,
    phone: { countryCode: '237', number: values.phone },
    latitude: values.latitude,
    longitude: values.longitude,
    addressText: values.addressText,
    isStation: values.isStation,
    // Contract: omitting email on PUT clears it — never send an empty string.
    ...(values.email.trim() === '' ? {} : { email: values.email.trim() }),
    deliveryFeeType: values.deliveryFeeType,
    ...(values.deliveryFeeType === 'FIXED'
      ? { deliveryFeeAmount: { value: values.deliveryFeeAmount, currency: 'XAF' as const } }
      : {}),
  };
}

export function VendorForm({
  initial,
  pending,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: VendorFormValues;
  pending: boolean;
  submitLabel: string;
  onSubmit: (values: VendorFormValues) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [values, setValues] = useState<VendorFormValues>(
    initial ?? {
      name: '',
      email: '',
      phone: '',
      latitude: 4.05,
      longitude: 9.7,
      addressText: '',
      isStation: false,
      deliveryFeeType: 'NONE',
      deliveryFeeAmount: 0,
    },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof VendorFormValues, string>>>({});

  const set = <K extends keyof VendorFormValues>(key: K, value: VendorFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof VendorFormValues, string>> = {};
    if (values.name.trim() === '') nextErrors.name = t('form.required');
    if (!PHONE_PATTERN.test(values.phone)) nextErrors.phone = t('form.invalidPhone');
    if (values.email.trim() !== '' && !EMAIL_PATTERN.test(values.email.trim())) {
      nextErrors.email = t('form.invalidEmail');
    }
    if (values.latitude < 1.6 || values.latitude > 13.1) nextErrors.latitude = t('form.latRange');
    if (values.longitude < 8.4 || values.longitude > 16.2) {
      nextErrors.longitude = t('form.lngRange');
    }
    if (values.addressText.trim() === '') nextErrors.addressText = t('form.required');
    if (values.deliveryFeeType === 'FIXED' && values.deliveryFeeAmount < 0) {
      nextErrors.deliveryFeeAmount = t('form.positiveAmount');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({ ...values, name: values.name.trim(), addressText: values.addressText.trim() });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field label={t('vendorForm.name')} error={errors.name}>
        <input
          type="text"
          required
          maxLength={255}
          value={values.name}
          onChange={(event) => set('name', event.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('vendorForm.phone')}
          hint={t('vendorForm.phoneHint')}
          error={errors.phone}
        >
          <div className="flex items-stretch gap-2">
            <span
              aria-hidden="true"
              className="flex min-h-[44px] items-center rounded-[var(--pg-radius-md)] border border-[var(--pg-anthracite)]/20 bg-[var(--pg-surface-sunken)] px-3 text-sm text-[var(--pg-ink-muted)]"
            >
              +237
            </span>
            <input
              type="tel"
              inputMode="numeric"
              required
              pattern="[26]\d{8}"
              maxLength={9}
              value={values.phone}
              onChange={(event) => set('phone', event.target.value.replace(/\D/g, ''))}
              className={`${inputClass} tabular-nums`}
            />
          </div>
        </Field>
        <Field label={t('vendorForm.email')} hint={t('vendorForm.emailHint')} error={errors.email}>
          <input
            type="email"
            maxLength={254}
            value={values.email}
            onChange={(event) => set('email', event.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label={t('vendorForm.address')} error={errors.addressText}>
        <input
          type="text"
          required
          maxLength={512}
          value={values.addressText}
          onChange={(event) => set('addressText', event.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('vendorForm.latitude')} error={errors.latitude}>
          <input
            type="number"
            step="0.0001"
            required
            value={values.latitude}
            onChange={(event) => set('latitude', Number(event.target.value))}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
        <Field label={t('vendorForm.longitude')} error={errors.longitude}>
          <input
            type="number"
            step="0.0001"
            required
            value={values.longitude}
            onChange={(event) => set('longitude', Number(event.target.value))}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
      </div>

      <Checkbox
        checked={values.isStation}
        onChange={(checked) => set('isStation', checked)}
        label={t('vendorForm.isStation')}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('vendorForm.deliveryFeeType')}>
          <select
            value={values.deliveryFeeType}
            onChange={(event) =>
              set('deliveryFeeType', event.target.value as 'NONE' | 'FIXED')
            }
            className={inputClass}
          >
            <option value="NONE">{t('vendorDetail.deliveryNone')}</option>
            <option value="FIXED">{t('vendorDetail.deliveryFixed')}</option>
          </select>
        </Field>
        {values.deliveryFeeType === 'FIXED' ? (
          <Field label={t('vendorForm.deliveryFeeAmount')} error={errors.deliveryFeeAmount}>
            <input
              type="number"
              min={0}
              step={1}
              value={values.deliveryFeeAmount}
              onChange={(event) => set('deliveryFeeAmount', Number(event.target.value))}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
        ) : null}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
