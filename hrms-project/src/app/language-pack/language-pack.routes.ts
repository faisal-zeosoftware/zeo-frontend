import { Routes } from '@angular/router';

/**
 * v1.15.0 – Settings → Languages. Add `...LANGUAGE_PACK_ROUTES` to HR_MODULE_ROUTES (main-sidebar children):
 *   /main-sidebar/languages                    languages of the company (activate, default)
 *   /main-sidebar/languages?tab=translations   translations (search, filter, edit, review, Excel export / import)
 */
export const LANGUAGE_PACK_ROUTES: Routes = [
  { path: 'languages', loadComponent: () => import('./language-settings.component').then(m => m.LanguageSettingsComponent), data: { title: 'Languages' } },
];
