import { Routes } from '@angular/router';
import { ModuleOptionsComponent, ModuleMenuItem } from '../hr-modules/module-options/module-options.component';
import { CrudPageComponent } from '../hr-modules/crud-page/crud-page.component';
import { ADVANCE_PAGE, COST_CENTER_PAGE, EXPENSE_CATEGORY_PAGE, EXPENSE_POLICY_PAGE, TRIP_PAGE } from './expense.config';

export const EXPENSE_MENU: ModuleMenuItem[] = [
  { path: 'home', label: 'Home', icon: 'home', selfService: true },
  { path: 'expenses', label: 'Expenses', icon: 'receipt_long', selfService: true },
  { path: 'reports', label: 'Reports', icon: 'request_quote', selfService: true },
  { path: 'trips', label: 'Trips', icon: 'flight_takeoff', selfService: true },
  { path: 'advances', label: 'Advances', icon: 'payments', selfService: true },
  { path: 'analytics', label: 'Analytics & Export', icon: 'insights', model: 'expensereport' },
  { path: 'categories', label: 'Categories', icon: 'category', model: 'expensecategory' },
  { path: 'policies', label: 'Policies', icon: 'policy', model: 'expensepolicy' },
  { path: 'cost-centers', label: 'Cost centres', icon: 'account_tree', model: 'costcenter' },
];

const page = (path: string, config: any) => ({ path, component: CrudPageComponent, data: { config } });

/** Add `...EXPENSE_ROUTES` to HR_MODULE_ROUTES (main-sidebar children). */
export const EXPENSE_ROUTES: Routes = [
  {
    path: 'expense-options',
    component: ModuleOptionsComponent,
    data: { title: 'Expense options', base: '/main-sidebar/expense-options', menu: EXPENSE_MENU },
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', loadComponent: () => import('./expense-home.component').then(m => m.ExpenseHomeComponent) },
      { path: 'expenses', loadComponent: () => import('./expense-list.component').then(m => m.ExpenseListComponent) },
      { path: 'reports', loadComponent: () => import('./expense-reports.component').then(m => m.ExpenseReportsComponent) },
      page('trips', TRIP_PAGE),
      page('advances', ADVANCE_PAGE),
      { path: 'analytics', loadComponent: () => import('./expense-analytics.component').then(m => m.ExpenseAnalyticsComponent) },
      page('categories', EXPENSE_CATEGORY_PAGE),
      page('policies', EXPENSE_POLICY_PAGE),
      page('cost-centers', COST_CENTER_PAGE),
    ],
  },
];
