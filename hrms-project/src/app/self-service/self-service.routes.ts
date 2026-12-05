import { Routes } from '@angular/router';
import { ModuleOptionsComponent, ModuleMenuItem } from '../hr-modules/module-options/module-options.component';
import { LeaveStatementComponent } from '../hr169/leave-statement.component';   // v1.69.0
import { CrudPageComponent } from '../hr-modules/crud-page/crud-page.component';
import { LATE_EARLY_MY_PAGE } from '../people62/people62.config';   // v1.67.16 (bug list item 2)

/** v1.13.0 – sub-menu of the Self service app. Employee pages need no rights; HR pages need view_emp_master (server checks the real rights). */
export const SELF_SERVICE_MENU: ModuleMenuItem[] = [
  { path: 'home', label: 'Home', icon: 'home', selfService: true },
  { path: 'profile', label: 'My profile', icon: 'badge', selfService: true },
  { path: 'my-requests', label: 'My change requests', icon: 'pending_actions', selfService: true },
  { path: 'leave', label: 'My leave', icon: 'event_busy', selfService: true },
  { path: 'leave-statement', label: 'My leave statement', icon: 'receipt_long', selfService: true },   // v1.69.0
  { path: 'payslips', label: 'My payslips', icon: 'receipt', selfService: true },
  { path: '/main-sidebar/my-loans', label: 'My loans', icon: 'credit_score', selfService: true },   // v1.49.0
  { path: 'air-ticket', label: 'My air ticket', icon: 'flight', selfService: true, country: 'feat:hrms.air_tickets' },   // v1.62.0 air ticket
  { path: 'late-early', label: 'Late in / early out', icon: 'more_time', selfService: true },   // v1.67.16 (bug list item 2)
  { path: 'documents', label: 'My documents', icon: 'folder_shared', selfService: true },
  { path: 'requests', label: 'My requests', icon: 'request_quote', selfService: true },   // v1.67.16 (bug list item 12): every request in one place
  { path: 'letters', label: 'My letters', icon: 'description', selfService: true },
  { path: 'hr-help', label: 'Ask HR', icon: 'contact_support', selfService: true, country: 'feat:hrms.hr_ops' },   // v1.51.0 HR helpdesk
  { path: 'knowledge-base', label: 'HR knowledge base', icon: 'menu_book', selfService: true, country: 'feat:hrms.hr_ops' },   // v1.67.26 (item 236)
  { path: 'calendar-sync', label: 'Calendar sync', icon: 'event', selfService: true },   // v1.67.26 (item 236) Google / Outlook / phone
  { path: 'complaints', label: 'Complaints', icon: 'report', selfService: true, country: 'feat:hrms.complaints' },
  { path: 'announcements', label: 'Announcements', icon: 'campaign', selfService: true },
  { path: '/main-sidebar/my-one-on-ones', label: 'My 1:1s', icon: 'forum', selfService: true, country: 'feat:hrms.performance' },
  { path: '/main-sidebar/zeo-hr/my-cases', label: 'Notices and decisions', icon: 'gavel', selfService: true, country: 'feat:hrms.hr_ops' },   // v1.48.0 show-cause notices, decisions, appeals   // v1.47.0 the 1:1s my manager shared
  // v1.38.1: the People pages an employee uses (the People app is part of HRMS; shown while the app is on)
  { path: '/main-sidebar/zeo-people/home', label: 'My benefits and surveys', icon: 'diversity_3', selfService: true, app: 'people' },
  { path: '/main-sidebar/zeo-people/wall', label: 'Recognition wall', icon: 'emoji_events', selfService: true, app: 'people' },
  { path: '/main-sidebar/zeo-people/forms', label: 'Forms', icon: 'dynamic_form', selfService: true, app: 'people' },
  { path: '/main-sidebar/zeo-people/chat', label: 'Chat', icon: 'chat', selfService: true, app: 'people' },
  { path: 'hr-requests', label: 'Profile changes (HR)', icon: 'fact_check', model: 'emp_master' },
  { path: 'hr-letters', label: 'Letters to issue (HR)', icon: 'history_edu', model: 'emp_master' },
  { path: 'mail-merge', label: 'Mail merge (HR)', icon: 'forward_to_inbox', model: 'emp_master' },   // v1.67.26 (item 234)
  { path: 'hr-complaints', label: 'Complaints to handle', icon: 'gavel', model: 'grievance', country: 'feat:hrms.complaints' },
  { path: 'settings', label: 'Self-service settings', icon: 'tune', model: 'emp_master' },
];

/** Add `...SELF_SERVICE_ROUTES` to the main-sidebar children (HR_MODULE_ROUTES). */
export const SELF_SERVICE_ROUTES: Routes = [
  {
    path: 'self-service',
    component: ModuleOptionsComponent,
    data: { title: 'Self service', base: '/main-sidebar/self-service', menu: SELF_SERVICE_MENU },
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', loadComponent: () => import('./ess-home.component').then(m => m.EssHomeComponent) },
      { path: 'profile', loadComponent: () => import('./ess-profile.component').then(m => m.EssProfileComponent) },
      { path: 'my-requests', loadComponent: () => import('./ess-requests.component').then(m => m.EssRequestsComponent), data: { hr: false } },
      { path: 'leave', loadComponent: () => import('./ess-leave.component').then(m => m.EssLeaveComponent) },
      { path: 'leave-statement', component: LeaveStatementComponent, data: { mine: true } },   // v1.69.0
      { path: 'payslips', loadComponent: () => import('./ess-payslips.component').then(m => m.EssPayslipsComponent) },
      { path: 'documents', loadComponent: () => import('./ess-documents.component').then(m => m.EssDocumentsComponent) },
      { path: 'requests', loadComponent: () => import('./ess-claims.component').then(m => m.EssClaimsComponent) },   // v1.67.16 (bug list item 12)
      { path: 'claims', redirectTo: 'requests', pathMatch: 'full' },
      { path: 'air-ticket', loadComponent: () => import('../air-ticket-ui/my-air-ticket.component').then(m => m.MyAirTicketComponent) },   // v1.62.0 air ticket
      { path: 'late-early', component: CrudPageComponent, data: { config: LATE_EARLY_MY_PAGE } },   // v1.67.16 (bug list item 2)
      { path: 'letters', loadComponent: () => import('./ess-letters.component').then(m => m.EssLettersComponent), data: { hr: false } },
      { path: 'complaints', loadComponent: () => import('./ess-complaints.component').then(m => m.EssComplaintsComponent), data: { handler: false } },
      { path: 'hr-help', loadComponent: () => import('./ess-hr-help.component').then(m => m.EssHrHelpComponent) },   // v1.51.0
      { path: 'knowledge-base', loadComponent: () => import('../hr26/people26.component').then(m => m.KbComponent) },   // v1.67.26
      { path: 'knowledge-base/:id', loadComponent: () => import('../hr26/people26.component').then(m => m.KbComponent) },
      { path: 'calendar-sync', loadComponent: () => import('../hr26/people26.component').then(m => m.CalendarSyncComponent) },
      { path: 'mail-merge', loadComponent: () => import('../hr26/comp26.component').then(m => m.MailMergeComponent) },
      { path: 'announcements', loadComponent: () => import('./ess-announcements.component').then(m => m.EssAnnouncementsComponent) },
      { path: 'hr-requests', loadComponent: () => import('./ess-requests.component').then(m => m.EssRequestsComponent), data: { hr: true } },
      { path: 'hr-letters', loadComponent: () => import('./ess-letters.component').then(m => m.EssLettersComponent), data: { hr: true } },
      { path: 'hr-complaints', loadComponent: () => import('./ess-complaints.component').then(m => m.EssComplaintsComponent), data: { handler: true } },
      { path: 'settings', loadComponent: () => import('./ess-settings.component').then(m => m.EssSettingsComponent) },
    ],
  },
];
