import type { components, operations } from './schema';

export type Schemas = components['schemas'];

// Shared DTO aliases — never hand-written, always from the generated contract.
export type AdminLoginDTO = Schemas['AdminLoginDTO'];
export type LoginResponseDTO = Schemas['LoginResponseDTO'];
export type AdminProfileDTO = Schemas['AdminProfileDTO'];
export type VendorWriteDTO = Schemas['VendorWriteDTO'];
export type VendorOnboardingResponseDTO = Schemas['VendorOnboardingResponseDTO'];
export type VendorStatusUpdateDTO = Schemas['VendorStatusUpdateDTO'];
export type VendorDTO = Schemas['VendorDTO'];
export type VendorPaginationDTO = Schemas['VendorPaginationDTO'];
export type VendorSessionTokenDTO = Schemas['VendorSessionTokenDTO'];
export type VendorSessionIdentityDTO = Schemas['VendorSessionIdentityDTO'];
export type AuditLogEntryDTO = Schemas['AuditLogEntryDTO'];
export type AuditLogPaginationDTO = Schemas['AuditLogPaginationDTO'];
export type BrandDTO = Schemas['BrandDTO'];
export type BrandCreateDTO = Schemas['BrandCreateDTO'];
export type CreateVendorBrandDTO = Schemas['CreateVendorBrandDTO'];
export type VendorBrandDTO = Schemas['VendorBrandDTO'];
export type VendorBrandAvailabilityDTO = Schemas['VendorBrandAvailabilityDTO'];
export type VendorOpenStatusDTO = Schemas['VendorOpenStatusDTO'];
export type SettingsDTO = Schemas['SettingsDTO'];
export type NearbySearchResultDTO = Schemas['NearbySearchResultDTO'];
export type NearbyVendorDTO = Schemas['NearbyVendorDTO'];
export type NearbyBrandOfferDTO = Schemas['NearbyBrandOfferDTO'];
export type QuoteRequestDTO = Schemas['QuoteRequestDTO'];
export type QuoteDTO = Schemas['QuoteDTO'];
export type ProblemDTO = Schemas['ProblemDTO'];
export type MoneyDTO = Schemas['MoneyDTO'];
export type PhoneNumberDTO = Schemas['PhoneNumberDTO'];
export type CreationResponseDTO = Schemas['CreationResponseDTO'];
export type CreateOrderRequestDTO = Schemas['CreateOrderRequestDTO'];
export type OrderCreatedDTO = Schemas['OrderCreatedDTO'];
export type OrderStatusDTO = Schemas['OrderStatusDTO'];
export type TrackingOrderDTO = Schemas['TrackingOrderDTO'];
export type HandoverCodeRequestDTO = Schemas['HandoverCodeRequestDTO'];
export type VendorOrderDTO = Schemas['VendorOrderDTO'];
export type VendorOrderPageDTO = Schemas['VendorOrderPageDTO'];

export type VendorSort = NonNullable<
  operations['listVendors']['parameters']['query']
>['sort'];
export type AuditTargetType = Schemas['AuditTargetTypeDTO'];
