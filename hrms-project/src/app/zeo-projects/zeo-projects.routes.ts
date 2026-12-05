import { Routes } from '@angular/router';
import { ZpTicketsComponent } from './zp-tickets.component';
import { ZpServiceKpiComponent, ZpVanStockComponent } from './zp-field.component';   // v1.67.14
import { ZpEquipmentComponent, ZpEquipmentPageComponent, ZpServiceSetupComponent, ZpSitesComponent } from './zp-service.component';   // v1.67.13 (service)
import { ZpPlansPageComponent } from './zp-plans.component';

/** v1.14.0 Projects – add `...ZEO_PROJECTS_ROUTES` to HR_MODULE_ROUTES (main-sidebar children): /main-sidebar/zeo-projects/<page>.
 *  The module menu comes from shared-ui/menu-config.ts (app "projects"). */
export const ZEO_PROJECTS_ROUTES: Routes = [
  {
    path: 'zeo-projects',
    loadComponent: () => import('./zp-shell.component').then(m => m.ZpShellComponent),
    children: [
      { path: '', redirectTo: 'my-work', pathMatch: 'full' },
      { path: 'my-work', loadComponent: () => import('./zp-work.component').then(m => m.ZpMyWorkComponent) },
      { path: 'helpdesk', loadComponent: () => import('./zp-work.component').then(m => m.ZpHelpdeskComponent) },
      { path: 'dashboard', loadComponent: () => import('./zp-dashboard.component').then(m => m.ZpDashboardComponent) },
      { path: 'tickets', component: ZpTicketsComponent },
      { path: 'tickets/:id', loadComponent: () => import('./zp-ticket.component').then(m => m.ZpTicketComponent) },
      { path: 'dev-requests', loadComponent: () => import('./zp-work.component').then(m => m.ZpDevRequestsComponent) },
      { path: 'dev-requests/:id', loadComponent: () => import('./zp-work.component').then(m => m.ZpDevRequestsComponent) },
      { path: 'worklogs', loadComponent: () => import('./zp-work.component').then(m => m.ZpWorklogsComponent) },
      { path: 'customers', loadComponent: () => import('./zp-customers.component').then(m => m.ZpCustomersComponent) },
      { path: 'customers/:id', loadComponent: () => import('./zp-customers.component').then(m => m.ZpCustomerComponent) },
      { path: 'sites', component: ZpSitesComponent },                 // v1.67.13 (service)
      { path: 'equipment', component: ZpEquipmentComponent },
      { path: 'equipment/:id', component: ZpEquipmentPageComponent },
      { path: 'industry-packs', component: ZpServiceSetupComponent, data: { tab: 'industries' } },
      { path: 'equipment-categories', component: ZpServiceSetupComponent, data: { tab: 'categories' } },
      { path: 'amc-types', component: ZpServiceSetupComponent, data: { tab: 'types' } },
      { path: 'contracts', loadComponent: () => import('./zp-contracts.component').then(m => m.ZpContractsComponent) },
      { path: 'contracts/:id', loadComponent: () => import('./zp-contracts.component').then(m => m.ZpContractComponent) },
      { path: 'renewals', loadComponent: () => import('./zp-contracts.component').then(m => m.ZpContractsComponent), data: { view: 'renewals' } },
      { path: 'billing', loadComponent: () => import('./zp-billing.component').then(m => m.ZpCollectionsComponent) },
      { path: 'collection-planner', loadComponent: () => import('./zp-planners.component').then(m => m.ZpCollectionPlannerComponent) },   // v1.67.13 (collections)
      { path: 'support-planner', loadComponent: () => import('./zp-planners.component').then(m => m.ZpSupportPlannerComponent) },   // v1.67.13 (support planner)
      { path: 'my-support-jobs', loadComponent: () => import('./zp-planners.component').then(m => m.ZpSupportPlannerComponent), data: { mine: true } },   // v1.67.13 (billing) – was ZpBillingComponent
      { path: 'my-van', component: ZpVanStockComponent },   // v1.67.14 (field service)
      { path: 'van-stock', component: ZpVanStockComponent, data: { all: true } },
      { path: 'service-kpis', component: ZpServiceKpiComponent },
      { path: 'projects', loadComponent: () => import('./zp-projects.component').then(m => m.ZpProjectsComponent) },
      { path: 'projects/:id', loadComponent: () => import('./zp-projects.component').then(m => m.ZpProjectComponent) },
      { path: 'reports', loadComponent: () => import('./zp-reports.component').then(m => m.ZpReportsComponent) },
      { path: 'reports/:key', loadComponent: () => import('./zp-reports.component').then(m => m.ZpReportsComponent) },
      { path: 'setup', loadComponent: () => import('./zp-setup.component').then(m => m.ZpSetupComponent) },
      { path: 'plan-templates', component: ZpPlansPageComponent },   // v1.15.0
      { path: 'notifications', loadComponent: () => import('./zp-setup.component').then(m => m.ZpSetupComponent), data: { tab: 'notifications' } },
    ],
  },
];

/** v1.14.0 customer portal – add `...PORTAL_ROUTES` to the top-level routes in app-routing.module.ts (own login, no staff menu). */
export const PORTAL_ROUTES: Routes = [
  { path: 'portal/login', loadComponent: () => import('./portal/portal.component').then(m => m.PortalLoginComponent) },
  {
    path: 'portal',
    loadComponent: () => import('./portal/portal.component').then(m => m.PortalShellComponent),
    children: [
      { path: '', redirectTo: 'tickets', pathMatch: 'full' },
      { path: 'tickets', loadComponent: () => import('./portal/portal.component').then(m => m.PortalTicketsComponent) },
      { path: 'tickets/:id', loadComponent: () => import('./portal/portal.component').then(m => m.PortalTicketComponent) },
      { path: 'contracts', loadComponent: () => import('./portal/portal.component').then(m => m.PortalContractsComponent) },
      { path: 'projects', loadComponent: () => import('./portal/portal.component').then(m => m.PortalProjectsComponent) },
      { path: 'approvals', loadComponent: () => import('./portal/portal.component').then(m => m.PortalApprovalsComponent) },
      { path: 'invoices', loadComponent: () => import('./portal/portal.component').then(m => m.PortalInvoicesComponent) },
      { path: 'account', loadComponent: () => import('./portal/portal.component').then(m => m.PortalAccountComponent) },
    ],
  },
];

/** v1.20.0: loaded on first use (keeps the start-up bundle small) – /main-sidebar/zeo-projects/… and /portal/… */
export const ZEO_PROJECTS_LAZY: Routes = [{ ...ZEO_PROJECTS_ROUTES[0], path: '' }];
export const PORTAL_LAZY: Routes = [
  { ...PORTAL_ROUTES[0], path: 'login' },
  { ...PORTAL_ROUTES[1], path: '' },
];
