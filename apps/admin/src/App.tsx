import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  redirect,
} from '@tanstack/react-router';
import { AdminLayout } from './routes/layout';
import { LoginPage } from './routes/login';
import { VendorsPage } from './routes/vendors';
import { VendorDetailPage } from './routes/vendor-detail';
import { BrandsPage } from './routes/brands';
import { AuditPage } from './routes/audit';
import { SettingsPage } from './routes/settings';
import { getAdminToken } from './lib/api';

const rootRoute = createRootRoute({ component: Outlet });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/vendors' });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
  beforeLoad: () => {
    if (getAdminToken()) throw redirect({ to: '/vendors' });
  },
});

// Pathless layout route: every child is guarded and rendered in the sidebar shell.
const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth',
  component: AdminLayout,
  beforeLoad: () => {
    if (!getAdminToken()) throw redirect({ to: '/login' });
  },
});

const vendorsRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/vendors',
  component: VendorsPage,
});

const vendorDetailRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/vendors/$vendorId',
  component: VendorDetailPage,
});

const brandsRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/brands',
  component: BrandsPage,
});

const auditRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/audit',
  component: AuditPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/settings',
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  authRoute.addChildren([vendorsRoute, vendorDetailRoute, brandsRoute, auditRoute, settingsRoute]),
]);

export const router = createRouter({ routeTree, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function App() {
  return <RouterProvider router={router} />;
}
