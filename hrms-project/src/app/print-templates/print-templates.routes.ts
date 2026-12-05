import { Routes } from '@angular/router';

/**
 * v1.62.0 print – Settings › Print templates. `...PRINT_TEMPLATES_ROUTES` in the children of the `settings` route:
 *   /main-sidebar/settings/print-templates        gallery, branding, defaults
 *   /main-sidebar/settings/print-templates/:id    editor
 * The document viewer /main-sidebar/print-view/:docType/:id is a child of main-sidebar (PRINT_VIEW_ROUTE).
 */
export const PRINT_TEMPLATES_ROUTES: Routes = [
  { path: 'print-templates', loadComponent: () => import('./print-templates.component').then(m => m.PrintTemplatesComponent), data: { title: 'Print templates' } },
  { path: 'print-templates/:id', loadComponent: () => import('./print-template-editor.component').then(m => m.PrintTemplateEditorComponent), data: { title: 'Print template' } },
];
export const PRINT_VIEW_ROUTE: Routes = [
  { path: 'print-view/:docType/:id', loadComponent: () => import('./print-view.component').then(m => m.PrintViewComponent), data: { title: 'Document' } },
];
