import { Routes } from '@angular/router';
import { ZpShellComponent } from './zp-shell.component';
import { ZpDashboardComponent } from './zp-dashboard.component';
import { ZpTicketsComponent } from './zp-tickets.component';
import { ZpTicketComponent } from './zp-ticket.component';
import { ZpCustomerComponent, ZpCustomersComponent } from './zp-customers.component';
import { ZpContractComponent, ZpContractsComponent } from './zp-contracts.component';
import { ZpCollectionsComponent } from './zp-billing.component';
import { ZpCollectionPlannerComponent, ZpSupportPlannerComponent } from './zp-planners.component';
import { ZpServiceKpiComponent, ZpVanStockComponent } from './zp-field.component';   // v1.67.14
import { ZpDevRequestsComponent, ZpHelpdeskComponent, ZpMyWorkComponent, ZpWorklogsComponent } from './zp-work.component';
import { ZpProjectComponent, ZpProjectsComponent } from './zp-projects.component';
import { ZpSetupComponent } from './zp-setup.component';
import { ZpReportsComponent } from './zp-reports.component';
import { ZpEquipmentComponent, ZpEquipmentPageComponent, ZpServiceSetupComponent, ZpSitesComponent } from './zp-service.component';   // v1.67.13 (service)
import { ZpPlansPageComponent } from './zp-plans.component';
import {
  PortalAccountComponent, PortalApprovalsComponent, PortalContractsComponent, PortalInvoicesComponent, PortalLoginComponent,
  PortalProjectsComponent, PortalShellComponent, PortalTicketComponent, PortalTicketsComponent,
} from './portal/portal.component';

/** v1.14.0 Projects – add `...ZEO_PROJECTS_ROUTES` to HR_MODULE_ROUTES (main-sidebar children): /main-sidebar/zeo-projects/<page>.
 *  The module menu comes from shared-ui/menu-config.ts (app "projects"). */
export const ZEO_PROJECTS_ROUTES: Routes = [
  {
    path: 'zeo-projects',
    component: ZpShellComponent,
    children: [
      { path: '', redirectTo: 'my-work', pathMatch: 'full' },
      { path: 'my-work', component: ZpMyWorkComponent },
      { path: 'helpdesk', component: ZpHelpdeskComponent },
      { path: 'dashboard', component: ZpDashboardComponent },
      { path: 'tickets', component: ZpTicketsComponent },
      { path: 'tickets/:id', component: ZpTicketComponent },
      { path: 'dev-requests', component: ZpDevRequestsComponent },
      { path: 'dev-requests/:id', component: ZpDevRequestsComponent },
      { path: 'worklogs', component: ZpWorklogsComponent },
      { path: 'customers', component: ZpCustomersComponent },
      { path: 'customers/:id', component: ZpCustomerComponent },
      { path: 'sites', component: ZpSitesComponent },                 // v1.67.13 (service)
      { path: 'equipment', component: ZpEquipmentComponent },
      { path: 'equipment/:id', component: ZpEquipmentPageComponent },
      { path: 'industry-packs', component: ZpServiceSetupComponent, data: { tab: 'industries' } },
      { path: 'equipment-categories', component: ZpServiceSetupComponent, data: { tab: 'categories' } },
      { path: 'amc-types', component: ZpServiceSetupComponent, data: { tab: 'types' } },
      { path: 'contracts', component: ZpContractsComponent },
      { path: 'contracts/:id', component: ZpContractComponent },
      { path: 'renewals', component: ZpContractsComponent, data: { view: 'renewals' } },
      { path: 'billing', component: ZpCollectionsComponent },
      { path: 'collection-planner', component: ZpCollectionPlannerComponent },   // v1.67.13 (collections)
      { path: 'support-planner', component: ZpSupportPlannerComponent },   // v1.67.13 (support planner)
      { path: 'my-support-jobs', component: ZpSupportPlannerComponent, data: { mine: true } },   // v1.67.13 (billing) – was ZpBillingComponent
      { path: 'my-van', component: ZpVanStockComponent },   // v1.67.14 (field service)
      { path: 'van-stock', component: ZpVanStockComponent, data: { all: true } },
      { path: 'service-kpis', component: ZpServiceKpiComponent },
      { path: 'projects', component: ZpProjectsComponent },
      { path: 'projects/:id', component: ZpProjectComponent },
      { path: 'reports', component: ZpReportsComponent },
      { path: 'reports/:key', component: ZpReportsComponent },
      { path: 'setup', component: ZpSetupComponent },
      { path: 'plan-templates', component: ZpPlansPageComponent },   // v1.15.0
      { path: 'notifications', component: ZpSetupComponent, data: { tab: 'notifications' } },
    ],
  },
];

/** v1.14.0 customer portal – add `...PORTAL_ROUTES` to the top-level routes in app-routing.module.ts (own login, no staff menu). */
export const PORTAL_ROUTES: Routes = [
  { path: 'portal/login', component: PortalLoginComponent },
  {
    path: 'portal',
    component: PortalShellComponent,
    children: [
      { path: '', redirectTo: 'tickets', pathMatch: 'full' },
      { path: 'tickets', component: PortalTicketsComponent },
      { path: 'tickets/:id', component: PortalTicketComponent },
      { path: 'contracts', component: PortalContractsComponent },
      { path: 'projects', component: PortalProjectsComponent },
      { path: 'approvals', component: PortalApprovalsComponent },
      { path: 'invoices', component: PortalInvoicesComponent },
      { path: 'account', component: PortalAccountComponent },
    ],
  },
];

/** v1.20.0: loaded on first use (keeps the start-up bundle small) – /main-sidebar/zeo-projects/… and /portal/… */
export const ZEO_PROJECTS_LAZY: Routes = [{ ...ZEO_PROJECTS_ROUTES[0], path: '' }];
export const PORTAL_LAZY: Routes = [
  { ...PORTAL_ROUTES[0], path: 'login' },
  { ...PORTAL_ROUTES[1], path: '' },
];
