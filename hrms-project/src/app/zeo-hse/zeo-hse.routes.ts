import { Routes } from '@angular/router';
import { HseHomeComponent } from './hse-home.component';
import { HseActionsComponent } from './hse-actions.component';

/** v1.16.0 HSE – add `...ZEO_HSE_ROUTES` to HR_MODULE_ROUTES (main-sidebar children): /main-sidebar/zeo-hse/<page>.
 *  The module menu comes from shared-ui/menu-config.ts (app "hse"). Blueprint modules without their own page use the
 *  generic register page: /main-sidebar/zeo-hse/r/<kind>[/<id>]. */
export const ZEO_HSE_ROUTES: Routes = [
  {
    path: 'zeo-hse',
    loadComponent: () => import('./hse-shell.component').then(m => m.HseShellComponent),
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: HseHomeComponent },
      { path: 'activate', loadComponent: () => import('./hse-activate.component').then(m => m.HseActivateComponent) },   // v1.17.0 activation with the app's own industry
      { path: 'report/:report', component: HseHomeComponent },
      { path: 'incidents', loadComponent: () => import('./hse-incidents.component').then(m => m.HseIncidentsComponent) },
      { path: 'incidents/:id', loadComponent: () => import('./hse-incidents.component').then(m => m.HseIncidentsComponent) },
      { path: 'board', loadComponent: () => import('./hse-permits.component').then(m => m.HsePermitsComponent), data: { view: 'live' } },
      { path: 'permits', loadComponent: () => import('./hse-permits.component').then(m => m.HsePermitsComponent) },
      { path: 'permits/:id', loadComponent: () => import('./hse-permits.component').then(m => m.HsePermitsComponent) },
      { path: 'risks', loadComponent: () => import('./hse-risks.component').then(m => m.HseRisksComponent) },
      { path: 'risks/:id', loadComponent: () => import('./hse-risks.component').then(m => m.HseRisksComponent) },
      { path: 'inspections', loadComponent: () => import('./hse-ops.component').then(m => m.HseInspectionsComponent) },
      { path: 'inspections/:id', loadComponent: () => import('./hse-ops.component').then(m => m.HseInspectionsComponent) },
      { path: 'observations', loadComponent: () => import('./hse-ops.component').then(m => m.HseObservationsComponent) },
      { path: 'toolbox', loadComponent: () => import('./hse-ops.component').then(m => m.HseToolboxComponent) },
      { path: 'actions', component: HseActionsComponent },
      { path: 'r/:kind', loadComponent: () => import('./hse-register.component').then(m => m.HseRegisterComponent) },
      { path: 'r/:kind/:id', loadComponent: () => import('./hse-register.component').then(m => m.HseRegisterComponent) },
      { path: 'setup', loadComponent: () => import('./hse-setup.component').then(m => m.HseSetupComponent) },
      { path: 'setup/:tab', loadComponent: () => import('./hse-setup.component').then(m => m.HseSetupComponent) },
      { path: 'links/:page', loadComponent: () => import('./hse-links.component').then(m => m.HseLinksComponent) },   // v1.17.0 muster, handovers, HSE costs
    ],
  },
];

/** v1.21.0: loaded on first use – /main-sidebar/zeo-hse/… */
export const ZEO_HSE_LAZY: Routes = [{ ...ZEO_HSE_ROUTES[0], path: '' }];
