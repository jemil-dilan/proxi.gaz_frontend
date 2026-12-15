import type { ApiClient } from './client';
import type {
  AdminLoginDTO,
  AdminProfileDTO,
  AuditLogPaginationDTO,
  AuditTargetType,
  BrandCreateDTO,
  BrandDTO,
  CreateVendorBrandDTO,
  CreateOrderRequestDTO,
  CreationResponseDTO,
  HandoverCodeRequestDTO,
  LoginResponseDTO,
  NearbySearchResultDTO,
  OrderCreatedDTO,
  QuoteDTO,
  QuoteRequestDTO,
  SettingsDTO,
  TrackingOrderDTO,
  VendorOrderPageDTO,
  VendorBrandAvailabilityDTO,
  VendorBrandDTO,
  VendorDTO,
  VendorOpenStatusDTO,
  VendorOnboardingResponseDTO,
  VendorPaginationDTO,
  VendorSessionIdentityDTO,
  VendorSessionTokenDTO,
  VendorSort,
  VendorStatusUpdateDTO,
  VendorWriteDTO,
} from './types';

// ---------------------------------------------------------------- Admin auth

export function adminLogin(client: ApiClient, body: AdminLoginDTO) {
  return client.request<LoginResponseDTO>('POST', '/admin/auth/login', { body });
}

export function getAdminProfile(client: ApiClient) {
  return client.request<AdminProfileDTO>('GET', '/admin/auth/me', { realm: 'admin' });
}

// ------------------------------------------------------------- Admin vendors

export type ListVendorsParams = {
  page?: number;
  size?: number;
  isActive?: boolean;
  name?: string;
  sort?: VendorSort;
}

export function listVendors(client: ApiClient, params: ListVendorsParams = {}) {
  return client.request<VendorPaginationDTO>('GET', '/admin/vendors', {
    realm: 'admin',
    query: params,
  });
}

export function createVendor(client: ApiClient, body: VendorWriteDTO) {
  return client.request<VendorOnboardingResponseDTO>('POST', '/admin/vendors', {
    realm: 'admin',
    body,
  });
}

export function getVendor(client: ApiClient, vendorId: string) {
  return client.request<VendorDTO>('GET', `/admin/vendors/${vendorId}`, { realm: 'admin' });
}

export function updateVendor(client: ApiClient, vendorId: string, body: VendorWriteDTO) {
  return client.request<void>('PUT', `/admin/vendors/${vendorId}`, { realm: 'admin', body });
}

export function setVendorStatus(client: ApiClient, vendorId: string, body: VendorStatusUpdateDTO) {
  return client.request<void>('PUT', `/admin/vendors/${vendorId}/status`, {
    realm: 'admin',
    body,
  });
}

export function rotateVendorSession(client: ApiClient, vendorId: string) {
  return client.request<VendorSessionTokenDTO>(
    'POST',
    `/admin/vendors/${vendorId}/session`,
    { realm: 'admin' },
  );
}

export function revokeVendorSession(client: ApiClient, vendorId: string) {
  return client.request<void>('DELETE', `/admin/vendors/${vendorId}/session`, {
    realm: 'admin',
  });
}

// -------------------------------------------------------------- Admin brands

export function listBrands(client: ApiClient, isActive?: boolean) {
  return client.request<BrandDTO[]>('GET', '/admin/brands', {
    realm: 'admin',
    query: { isActive },
  });
}

export function createBrand(client: ApiClient, body: BrandCreateDTO) {
  return client.request<BrandDTO>('POST', '/admin/brands', { realm: 'admin', body });
}

// ---------------------------------------------------------- Admin vendor brands

export function listVendorBrands(client: ApiClient, vendorId: string) {
  return client.request<VendorBrandDTO[]>(
    'GET',
    `/admin/vendors/${vendorId}/brands`,
    { realm: 'admin' },
  );
}

export function createVendorBrand(client: ApiClient, vendorId: string, body: CreateVendorBrandDTO) {
  return client.request<CreationResponseDTO>(
    'POST',
    `/admin/vendors/${vendorId}/brands`,
    { realm: 'admin', body },
  );
}

export function updateVendorBrand(
  client: ApiClient,
  vendorId: string,
  vendorBrandId: string,
  body: CreateVendorBrandDTO,
) {
  return client.request<void>(
    'PUT',
    `/admin/vendors/${vendorId}/brands/${vendorBrandId}`,
    { realm: 'admin', body },
  );
}

export function deleteVendorBrand(client: ApiClient, vendorId: string, vendorBrandId: string) {
  return client.request<void>(
    'DELETE',
    `/admin/vendors/${vendorId}/brands/${vendorBrandId}`,
    { realm: 'admin' },
  );
}

// -------------------------------------------------------- Admin settings & audit

export function getSettings(client: ApiClient) {
  return client.request<SettingsDTO>('GET', '/admin/settings', { realm: 'admin' });
}

export type ListAuditLogParams = {
  targetType?: AuditTargetType;
  targetId?: string;
  page?: number;
  size?: number;
}

export function listAuditLog(client: ApiClient, params: ListAuditLogParams = {}) {
  return client.request<AuditLogPaginationDTO>('GET', '/admin/audit-log', {
    realm: 'admin',
    query: params,
  });
}

// -------------------------------------------------------------- Vendor session

export function getVendorSession(client: ApiClient) {
  return client.request<VendorSessionIdentityDTO>('GET', '/vendor/session', {
    realm: 'vendor',
  });
}

export function listOwnVendorBrands(client: ApiClient) {
  return client.request<VendorBrandDTO[]>('GET', '/vendor/brands', { realm: 'vendor' });
}

export function setOwnVendorBrandAvailability(
  client: ApiClient,
  vendorBrandId: string,
  body: VendorBrandAvailabilityDTO,
) {
  return client.request<void>(
    'PUT',
    `/vendor/brands/${vendorBrandId}/availability`,
    { realm: 'vendor', body },
  );
}

export function setVendorOpenStatus(client: ApiClient, body: VendorOpenStatusDTO) {
  return client.request<void>('PUT', '/vendor/open-status', { realm: 'vendor', body });
}

// -------------------------------------------------------------- Public search

export type FindNearbyVendorsParams = {
  lat: number;
  lng: number;
  brand?: string;
  sizeKg?: number;
  radiusM?: number;
}

export function findNearbyVendors(client: ApiClient, params: FindNearbyVendorsParams) {
  return client.request<NearbySearchResultDTO>('GET', '/vendors/nearby', {
    realm: null,
    query: params,
  });
}

export function quoteOrder(client: ApiClient, body: QuoteRequestDTO) {
  return client.request<QuoteDTO>('POST', '/orders/quote', { realm: null, body });
}

export function createOrder(client: ApiClient, body: CreateOrderRequestDTO) {
  return client.request<OrderCreatedDTO>('POST', '/orders', { realm: null, body });
}

// -------------------------------------------------------------- Client orders

/**
 * Order tracking identifies the order by publicRef plus the one-time
 * tracking token from creation (header, never a query param). The two
 * resources are attached to the token holder, not to an account.
 */
export function trackOrder(client: ApiClient, publicRef: string, trackingToken: string) {
  return client.request<TrackingOrderDTO>('GET', `/orders/${encodeURIComponent(publicRef)}`, {
    realm: null,
    headers: { 'X-Tracking-Token': trackingToken },
  });
}

export function cancelOrder(client: ApiClient, publicRef: string, trackingToken: string) {
  return client.request<void>('POST', `/orders/${encodeURIComponent(publicRef)}/cancel`, {
    realm: null,
    headers: { 'X-Tracking-Token': trackingToken },
  });
}

export function confirmReception(client: ApiClient, publicRef: string, trackingToken: string) {
  return client.request<void>('POST', `/orders/${encodeURIComponent(publicRef)}/reception`, {
    realm: null,
    headers: { 'X-Tracking-Token': trackingToken },
  });
}

// -------------------------------------------------------------- Vendor orders

export type ListOwnVendorOrdersParams = { page?: number; size?: number };

export function listOwnVendorOrders(client: ApiClient, params: ListOwnVendorOrdersParams = {}) {
  return client.request<VendorOrderPageDTO>('GET', '/vendor/orders', {
    realm: 'vendor',
    query: params,
  });
}

export function acceptOwnVendorOrder(client: ApiClient, publicRef: string) {
  return client.request<void>('POST', `/vendor/orders/${encodeURIComponent(publicRef)}/accept`, { realm: 'vendor' });
}

export function startOwnVendorOrder(client: ApiClient, publicRef: string) {
  return client.request<void>('POST', `/vendor/orders/${encodeURIComponent(publicRef)}/start`, { realm: 'vendor' });
}

export function handOverOwnVendorOrder(client: ApiClient, publicRef: string, body: HandoverCodeRequestDTO) {
  return client.request<void>('POST', `/vendor/orders/${encodeURIComponent(publicRef)}/handover`, { realm: 'vendor', body });
}
