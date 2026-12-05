import { Routes } from '@angular/router';
import { ZaAssetLabelsComponent, ZaAssetScanComponent, ZaAuditCountComponent, ZaFloorPlanComponent } from './za-assets.component';

const pages: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', loadComponent: () => import('./za-pages.component').then(m => m.ZaHomeComponent) },
  { path: 'capture', loadComponent: () => import('../doc-capture/z-capture.component').then(m => m.ZCaptureComponent) },   // v1.79.4 read a document (Sales, Purchase)
  { path: 'capture/:kind', loadComponent: () => import('../doc-capture/z-capture.component').then(m => m.ZCaptureComponent) },
  { path: 'activate', loadComponent: () => import('./za-pages.component').then(m => m.ZaActivateComponent) },
  { path: 'setup', loadComponent: () => import('./za-pages.component').then(m => m.ZaSetupComponent) },
  { path: 'setup/:tab', loadComponent: () => import('./za-pages.component').then(m => m.ZaSetupComponent) },
  { path: 'r/:kind', loadComponent: () => import('./za-register.component').then(m => m.ZaRegisterComponent) },
  { path: 'r/:kind/:id', loadComponent: () => import('./za-register.component').then(m => m.ZaRegisterComponent) },
  { path: 'industry-reports', loadComponent: () => import('./za-industry.component').then(m => m.ZaIndustryReportsComponent) },   // v1.67.27 (CRM)
];

/** v1.44.0 Masters: the kit pages plus the statement of account of a partner and the stock valuation of the items. */
const masterPages: Routes = [
  { path: 'r/partner/:id/statement', loadComponent: () => import('./zm-pages.component').then(m => m.ZmStatementComponent) },   // under the partner: the page keeps the menu it was opened from
  ...pages,
  { path: 'valuation', loadComponent: () => import('./zm-pages.component').then(m => m.ZmValuationComponent) },
];
export const ZEO_MASTERS_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: masterPages }];

/** v1.33.0 Asset Management: the kit pages plus scan, labels, the count screen and floor plans. */
const assetPages: Routes = [
  ...pages,
  { path: 'scan', component: ZaAssetScanComponent },
  { path: 'labels', component: ZaAssetLabelsComponent },
  { path: 'audit/:id/count', component: ZaAuditCountComponent },
  { path: 'floor-plan/:id', component: ZaFloorPlanComponent },
  { path: 'calendar', loadComponent: () => import('./za-assets2.component').then(m => m.ZaMaintCalendarComponent) },   // v1.34.0 release 2
  { path: 'field', loadComponent: () => import('./za-assets2.component').then(m => m.ZaFieldComponent) },
  { path: 'import', loadComponent: () => import('./za-assets2.component').then(m => m.ZaAssetImportComponent) },
];

/** v1.36.0 People: the kit pages plus signing, surveys, forms, the recognition wall, chat and the 360° reviewer sheet. */
const peoplePages: Routes = [
  ...pages,
  { path: 'sign/:id', loadComponent: () => import('./zp-pages.component').then(m => m.ZpSignComponent) },
  { path: 'survey/:id', loadComponent: () => import('./zp-pages.component').then(m => m.ZpSurveyComponent) },
  { path: 'survey/:id/results', loadComponent: () => import('./zp-pages.component').then(m => m.ZpSurveyResultsComponent) },
  { path: 'forms', loadComponent: () => import('./zp-pages.component').then(m => m.ZpFormsComponent) },
  { path: 'wall', loadComponent: () => import('./zp-pages.component').then(m => m.ZpWallComponent) },
  { path: 'chat', loadComponent: () => import('./zp-pages.component').then(m => m.ZpChatComponent) },
  { path: 'review/:id', loadComponent: () => import('./zp-pages.component').then(m => m.ZpReviewComponent) },
  { path: 'insurer-file', loadComponent: () => import('./zp-pages.component').then(m => m.ZpInsurerFileComponent) },   // v1.61.0
  { path: 'okr-tree', loadComponent: () => import('../hr26/people26.component').then(m => m.OkrTreeComponent) },   // v1.67.26 (item 235)
];
export const ZEO_PEOPLE_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: peoplePages }];

/** v1.48.0 HR operations: the kit pages plus the document expiry hub, signing a handover, the exit interview and my notices. */
const hrPages: Routes = [
  ...pages,
  { path: 'hub', loadComponent: () => import('./zh-pages.component').then(m => m.ZhHubComponent) },
  { path: 'sign/:id', loadComponent: () => import('./zp-pages.component').then(m => m.ZpSignComponent), data: { app: 'zeo-hr' } },
  { path: 'exit/:id', loadComponent: () => import('./zh-pages.component').then(m => m.ZhExitComponent) },
  { path: 'my-cases', loadComponent: () => import('./zh-pages.component').then(m => m.ZhMyCasesComponent) },
  { path: 'assignments', loadComponent: () => import('./zh-pages.component').then(m => m.ZhAssignmentsComponent) },   // v1.58.0
];
export const ZEO_HR_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: hrPages }];

/** v1.97.0 Manufacturing: the kit pages plus the shop floor screen and the resource planning Gantt. */
const mfgPages: Routes = [
  ...pages,
  { path: 'shop-floor', loadComponent: () => import('./zf-pages.component').then(m => m.ZfFloorComponent) },
  { path: 'planning', loadComponent: () => import('./zf-pages.component').then(m => m.ZfPlanningComponent) },
];
export const ZEO_MFG_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: mfgPages }];

/** v1.18.0 CRM, Property and Maintenance (each a separate app on the ZEO app kit) – add `...ZEO_APPS_ROUTES` to HR_MODULE_ROUTES
 *  (main-sidebar children). Remove the entry of an app that is not installed. Menus: shared-ui/menu-config.ts (crm, property, maintenance). */
export const ZEO_APPS_ROUTES: Routes = [
  { path: 'zeo-crm', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },
  { path: 'zeo-property', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },
  { path: 'zeo-maintenance', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },
  { path: 'zeo-inventory', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: [...pages, { path: 'scan', loadComponent: () => import('./zi-pages.component').then(m => m.ZiScanComponent) }, { path: 'import', loadComponent: () => import('./zi-pages.component').then(m => m.ZiImportComponent) }] },   // v1.75.0
  { path: 'zeo-ledger', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },   // v1.76.0 Accounting
  { path: 'zeo-sales', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },   // v1.77.0 Sales
  { path: 'zeo-purchase', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },   // v1.78.0 Purchase
  { path: 'zeo-manufacturing', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: mfgPages },   // v1.79.0 Manufacturing (v1.97.0 shop floor, planning)
  { path: 'zeo-garage', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },   // v1.83.0 Garage
  { path: 'zeo-pos', loadChildren: () => import('./zeo-apps.routes').then(m => m.ZEO_POS_LAZY) },   // v1.94.0 POS
  { path: 'zeo-job-costing', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages },   // v1.94.0 Job Costing
  { path: 'zeo-assets', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: assetPages },
  { path: 'zeo-people', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: peoplePages },
  { path: 'zeo-masters', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: masterPages },   // v1.41.0 (v1.44.0 statement, valuation)
];


/** v1.21.0: each app loaded on first use (main-sidebar children: zeo-crm / zeo-property / zeo-maintenance). */
export const ZEO_APP_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: pages }];
/** v1.94.0 POS: the kit pages plus the till (full screen), the kitchen screen and the shelf labels. */
export const ZEO_POS_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: [...pages,
  { path: 'till', loadComponent: () => import('../zeo-pos/pos-till.component').then(m => m.PosTillComponent) },
  { path: 'kds', loadComponent: () => import('../zeo-pos/pos-kds.component').then(m => m.PosKdsComponent) },
  { path: 'labels', loadComponent: () => import('../zeo-pos/pos-labels.component').then(m => m.PosLabelsComponent) },
  { path: 'handheld', loadComponent: () => import('../zeo-pos/pos-handheld.component').then(m => m.PosHandheldComponent) },
  { path: 'drive', loadComponent: () => import('../zeo-pos/pos-drive.component').then(m => m.PosDriveComponent) }] }];
/** v1.75.0 Inventory: the kit pages plus scan / print and the opening stock import. */
export const ZEO_INVENTORY_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: [...pages, { path: 'scan', loadComponent: () => import('./zi-pages.component').then(m => m.ZiScanComponent) }, { path: 'import', loadComponent: () => import('./zi-pages.component').then(m => m.ZiImportComponent) }] }];

/** v1.33.0: Asset Management loaded on first use (main-sidebar child zeo-assets). */
export const ZEO_ASSETS_LAZY: Routes = [{ path: '', loadComponent: () => import('./za-pages.component').then(m => m.ZaShellComponent), children: assetPages }];
