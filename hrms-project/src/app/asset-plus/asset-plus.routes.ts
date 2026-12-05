import { Routes } from '@angular/router';
import { ModuleMenuItem } from '../hr-modules/module-options/module-options.component';
import { ZModuleShellComponent } from '../shared-ui/z-module-shell.component';

/** Sub-menu of the Assets app (v1.12.0). `model` = view_<model> right; selfService = every employee. */
export const ASSET_PLUS_MENU: ModuleMenuItem[] = [
  { path: 'home', label: 'Home', icon: 'home', model: 'asset' },
  { path: 'my-assets', label: 'My assets', icon: 'badge', selfService: true },
  { path: 'register', label: 'Asset register', icon: 'inventory_2', model: 'asset' },
  { path: 'allocations', label: 'Allocations', icon: 'assignment_ind', model: 'assetallocation' },
  { path: 'transfers', label: 'Transfers', icon: 'swap_horiz', model: 'assetallocation' },
  { path: 'returns', label: 'Returns', icon: 'keyboard_return', model: 'assetallocation' },
  { path: 'maintenance', label: 'Maintenance', icon: 'build', model: 'asset' },
  { path: 'damages', label: 'Damage', icon: 'report_problem', model: 'asset' },
  { path: 'losses', label: 'Lost / stolen', icon: 'location_off', model: 'asset' },
  { path: 'disposals', label: 'Disposals', icon: 'delete_sweep', model: 'asset' },
  { path: 'recoveries', label: 'Recoveries', icon: 'payments', model: 'asset' },
  { path: 'clearance', label: 'Exit clearance', icon: 'how_to_reg', model: 'assetallocation' },
  { path: 'settings', label: 'Settings', icon: 'tune', model: 'assettype' },
];

const queue = (path: string) => ({ path, loadComponent: () => import('./asset-queue.component').then(m => m.AssetQueueComponent), data: { kind: path } });

/** Add `...ASSET_PLUS_ROUTES` to HR_MODULE_ROUTES (main-sidebar children). */
export const ASSET_PLUS_ROUTES: Routes = [
  {
    path: 'asset-plus',
    component: ZModuleShellComponent,   // v1.37.1: the full Assets menu of shared-ui/menu-config.ts (requests, approvals, setup) – was a short list of its own
    data: { title: 'Assets', base: '/main-sidebar/asset-plus', menu: ASSET_PLUS_MENU },
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', loadComponent: () => import('./asset-home.component').then(m => m.AssetHomeComponent) },
      { path: 'my-assets', loadComponent: () => import('./my-assets.component').then(m => m.MyAssetsComponent) },
      { path: 'register', loadComponent: () => import('./asset-register.component').then(m => m.AssetRegisterComponent) },
      { path: 'register/:id', loadComponent: () => import('./asset-detail.component').then(m => m.AssetDetailComponent) },
      queue('allocations'), queue('transfers'), queue('returns'), queue('maintenance'), queue('damages'), queue('losses'), queue('disposals'), queue('recoveries'),
      { path: 'clearance', loadComponent: () => import('./asset-clearance.component').then(m => m.AssetClearanceComponent) },
      { path: 'settings', loadComponent: () => import('./asset-setup.component').then(m => m.AssetSetupComponent) },
    ],
  },
];
