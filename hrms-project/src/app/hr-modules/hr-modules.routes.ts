import { Routes } from '@angular/router';
import { moved } from '../not-found/moved';   // v1.15.1
import { ModuleOptionsComponent, ModuleMenuItem } from './module-options/module-options.component';
import { CrudPageComponent } from './crud-page/crud-page.component';
import { CYCLE_PAGE, KPI_PAGE, OUTCOME_PAGE, PIP_PAGE, TEMPLATE_PAGE } from './configs/performance.config';
import { APPROVAL_LEVEL_PAGE, CANDIDATE_PAGE, INTERVIEW_PAGE, JOB_PAGE, OFFER_PAGE, ONBOARDING_PAGE, REQUISITION_PAGE, TALENT_POOL_PAGE } from './configs/recruitment.config';
import { EssDashboardComponent } from './dashboards/ess-dashboard.component';
import { ManagerDashboardComponent } from './dashboards/manager-dashboard.component';
import { EXPENSE_ROUTES } from '../expense/expense.routes';   // v1.11.0
import { ORG_STRUCTURE_ROUTES } from '../org-structure/org-structure.routes';   // v1.12.0
import { SHIFT_PLANNER_ROUTES } from '../shift-planner/shift-planner.routes';   // v1.12.0
import { ZModuleShellComponent } from '../shared-ui/z-module-shell.component';   // v1.37.1 generic module frame (menu-config sidebar)
import { ATTENDANCE_PLUS_ROUTES } from '../attendance-plus/attendance-plus.routes';   // v1.12.0
import { ASSET_PLUS_ROUTES } from '../asset-plus/asset-plus.routes';   // v1.12.0
import { EMPLOYEE_PROFILE_ROUTES } from '../employee-profile/employee-profile.routes';   // v1.13.0
import { SELF_SERVICE_ROUTES } from '../self-service/self-service.routes';   // v1.13.0
import { CeoDashboardComponent } from '../ceo-dashboard/ceo-dashboard.component';
import { BUDGET_PAGE, CATEGORY_PAGE, EMPLOYEE_SKILL_PAGE, PROVIDER_PAGE, ROLE_SKILL_PAGE, SESSION_COST_PAGE, SKILL_LEVEL_PAGE, SKILL_PAGE, TRAINER_PAGE, VENUE_PAGE } from '../learning-plus/learning-plus.config';
import { BOND_PAGE, CERTIFICATE_PAGE, COURSE_PAGE, LEARNING_REPORT_PAGE, NEEDS_PAGE, NOMINATION_PAGE, RESULT_PAGE, SESSION_PAGE } from './configs/learning.config';

const PERFORMANCE_MENU: ModuleMenuItem[] = [
  { path: 'kpi-library', label: 'KPI & Competency', icon: 'tune', model: 'kpi' },
  { path: 'templates', label: 'Appraisal templates', icon: 'dashboard_customize', model: 'appraisaltemplate' },
  { path: 'cycles', label: 'Appraisal cycle', icon: 'event_repeat', model: 'appraisalcycle' },
  { path: 'goal-setting', label: 'Goal setting', icon: 'flag', selfService: true },
  { path: 'check-in', label: 'Mid-year check-in', icon: 'update', selfService: true },
  { path: 'self-appraisal', label: 'Self appraisal', icon: 'rate_review', selfService: true },
  { path: 'manager-review', label: 'Manager review', icon: 'supervisor_account', selfService: true },
  { path: 'calibration', label: 'Calibration', icon: 'balance', model: 'calibrationlog' },
  { path: 'outcomes', label: 'Appraisal outcome', icon: 'trending_up', model: 'appraisaloutcome' },
  { path: 'pip', label: 'PIP', icon: 'warning', model: 'performanceimprovementplan' },
  { path: 'compensation', label: 'Compensation cycles', icon: 'payments', model: 'appraisaloutcome' },   // v1.67.26 (item 234)
  { path: 'nine-box', label: 'Nine-box grid', icon: 'grid_view', model: 'goalsheet' },   // v1.67.27 (item 241)
];

const RECRUITMENT_MENU: ModuleMenuItem[] = [
  { path: 'requisitions', label: 'Manpower requisition', icon: 'post_add', model: 'manpowerrequisition' },
  { path: 'job-openings', label: 'Job openings', icon: 'work', model: 'jobopening' },
  { path: 'pipeline', label: 'Candidate pipeline', icon: 'view_kanban', model: 'application' },
  { path: 'candidates', label: 'Candidates', icon: 'badge', model: 'candidate' },
  { path: 'talent-pools', label: 'Talent pools', icon: 'groups', model: 'talentpool' },          // v1.57.0
  { path: 'careers-page', label: 'Careers page', icon: 'public', model: 'jobopening' },            // v1.57.0
  { path: 'interviews', label: 'Interviews', icon: 'event', model: 'interview' },
  { path: 'offers', label: 'Offer letters', icon: 'description', model: 'offer' },
  { path: 'onboarding', label: 'Pre-Onboarding & Visa', icon: 'flight_land', model: 'visastep' },
  { path: 'approval-levels', label: 'Approval levels', icon: 'account_tree', model: 'requisitionapprovallevel' },
];

const LEARNING_MENU: ModuleMenuItem[] = [
  { path: 'my-learning', label: 'My learning', icon: 'school', selfService: true },   // v1.11.0
  { path: 'needs', label: 'Training needs', icon: 'psychology', model: 'trainingneed' },
  { path: 'courses', label: 'Course catalog', icon: 'menu_book', model: 'course' },
  { path: 'calendar', label: 'Training calendar', icon: 'calendar_month', model: 'trainingsession' },
  { path: 'nominations', label: 'Nominations', icon: 'group_add', model: 'nomination' },
  { path: 'results', label: 'Attendance & Assessment', icon: 'checklist', model: 'participantresult' },
  { path: 'certificates', label: 'Certificates', icon: 'workspace_premium', selfService: true },
  { path: 'bonds', label: 'Training bond', icon: 'handshake', selfService: true },
  { path: 'reports', label: 'Learning reports', icon: 'insights', model: 'trainingsession' },
  // v1.11.0
  { path: 'month', label: 'Calendar (month)', icon: 'event', selfService: true },
  { path: 'attendance-sheet', label: 'Attendance sheet', icon: 'fact_check', model: 'participantresult' },
  { path: 'history', label: 'Training history', icon: 'history', selfService: true },
  { path: 'skill-matrix', label: 'Skill matrix', icon: 'grid_on', model: 'course' },   // v1.73.1 (ESS test B16) HR page: its department / designation filters are refused to employees (their own skills: Employee skills)
  { path: 'employee-skills', label: 'Employee skills', icon: 'stars', selfService: true },
  { path: 'budget-vs-actual', label: 'Budget vs Actual', icon: 'bar_chart', model: 'trainingsession' },
  { path: 'budgets', label: 'Training budgets', icon: 'account_balance', model: 'trainingsession' },
  { path: 'session-costs', label: 'Session costs', icon: 'receipt_long', model: 'trainingsession' },
  { path: 'skills', label: 'Skills', icon: 'psychology_alt', model: 'course' },
  { path: 'skill-levels', label: 'Skill levels', icon: 'stairs', model: 'course' },   // v1.73.4
  { path: 'role-skills', label: 'Role skills', icon: 'assignment_ind', model: 'course' },
  { path: 'categories', label: 'Training categories', icon: 'category', model: 'course' },
  { path: 'providers', label: 'Training providers', icon: 'apartment', model: 'course' },
  { path: 'trainers', label: 'Trainers', icon: 'co_present', model: 'course' },
  { path: 'venues', label: 'Venues', icon: 'meeting_room', model: 'course' },
];

const page = (path: string, config: any) => ({ path, component: CrudPageComponent, data: { config } });

/** Added to the 'main-sidebar' children in app-routing.module.ts */
export const HR_MODULE_ROUTES: Routes = [
  { path: 'manager-dashboard', component: ManagerDashboardComponent },
  { path: 'ceo-dashboard', component: CeoDashboardComponent },          // v1.11.0
  { path: 'unified-calendar', component: ZModuleShellComponent, data: { title: 'Calendar' }, children: [{ path: '', loadComponent: () => import('../unified-calendar/unified-calendar.component').then(m => m.UnifiedCalendarComponent) }] },    // v1.11.0; v1.37.1: with the Calendars menu (weekend / holiday calendars)
  ...EXPENSE_ROUTES,                                                    // v1.11.0
  // v1.15.1: one "My policies" page – /main-sidebar/my-policies (the copy inside Organisation redirects there)
  moved('org-structure/my-policies', '/main-sidebar/my-policies'),
  ...ORG_STRUCTURE_ROUTES,                                              // v1.12.0
  ...SHIFT_PLANNER_ROUTES,                                              // v1.12.0
  ...ATTENDANCE_PLUS_ROUTES,                                            // v1.12.0
  ...ASSET_PLUS_ROUTES,                                                 // v1.12.0
  { path: 'zeo-projects', loadChildren: () => import('../zeo-projects/zeo-projects.routes').then(m => m.ZEO_PROJECTS_LAZY) },   // v1.20.0 Projects app (loaded on first use)
  // v1.21.0 CRM, Property, Maintenance (ZEO app kit) and HSE apps, each loaded on first use
  { path: 'zeo-crm', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },
  { path: 'zeo-property', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },
  { path: 'zeo-maintenance', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },
  { path: 'zeo-inventory', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_INVENTORY_LAZY) },   // v1.75.0 Inventory
  { path: 'zeo-ledger', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },   // v1.76.0 Accounting
  { path: 'zeo-sales', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },   // v1.77.0 Sales
  { path: 'zeo-purchase', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },   // v1.78.0 Purchase
  { path: 'zeo-manufacturing', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_MFG_LAZY) },   // v1.79.0 Manufacturing (v1.97.0 shop floor, planning)
  { path: 'zeo-pos', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_POS_LAZY) },   // v1.94.0 POS
  { path: 'zeo-garage', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },   // v1.83.0 Garage
  { path: 'zeo-job-costing', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_APP_LAZY) },   // v1.94.0 Job Costing
  { path: 'zeo-assets', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_ASSETS_LAZY) },   // v1.33.0
  { path: 'zeo-people', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_PEOPLE_LAZY) },   // v1.36.0
  { path: 'zeo-hr', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_HR_LAZY) },   // v1.48.0 HR operations
  { path: 'zeo-masters', loadChildren: () => import('../zeo-apps/zeo-apps.routes').then(m => m.ZEO_MASTERS_LAZY) },   // v1.41.0 business partners (v1.44.0 statement, valuation)
  { path: 'zeo-ai', component: ZModuleShellComponent, data: { title: 'AI assistants' }, children: [{ path: '', redirectTo: 'payroll', pathMatch: 'full' }, { path: ':tab', loadComponent: () => import('../zeo-ai/zeo-ai.component').then(m => m.ZeoAiComponent) }] },   // v1.37.0 AI assistants
  { path: 'zeo-hse', loadChildren: () => import('../zeo-hse/zeo-hse.routes').then(m => m.ZEO_HSE_LAZY) },
  ...EMPLOYEE_PROFILE_ROUTES,                                           // v1.13.0
  ...SELF_SERVICE_ROUTES,                                               // v1.13.0
  // v1.20.1: Country settings and Languages open inside Settings (with the Settings menu); the old addresses still work
  { path: 'country-settings', redirectTo: 'settings/country-settings', pathMatch: 'full' },
  { path: 'languages', redirectTo: 'settings/languages', pathMatch: 'full' },
  { path: 'my-dashboard', component: EssDashboardComponent },
  {
    path: 'performance-options',
    component: ModuleOptionsComponent,
    data: { title: 'Performance options', base: '/main-sidebar/performance-options', menu: PERFORMANCE_MENU },
    children: [
      { path: '', redirectTo: 'goal-setting', pathMatch: 'full' },
      page('kpi-library', KPI_PAGE),
      page('templates', TEMPLATE_PAGE),
      page('cycles', CYCLE_PAGE),
      { path: 'goal-setting', loadComponent: () => import('./goal-workspace/goal-workspace.component').then(m => m.GoalWorkspaceComponent), data: { mode: 'goals' } },
      { path: 'check-in', loadComponent: () => import('./goal-workspace/goal-workspace.component').then(m => m.GoalWorkspaceComponent), data: { mode: 'checkin' } },
      { path: 'self-appraisal', loadComponent: () => import('./goal-workspace/goal-workspace.component').then(m => m.GoalWorkspaceComponent), data: { mode: 'self' } },
      { path: 'manager-review', loadComponent: () => import('./goal-workspace/goal-workspace.component').then(m => m.GoalWorkspaceComponent), data: { mode: 'review' } },
      { path: 'calibration', loadComponent: () => import('./calibration/calibration.component').then(m => m.CalibrationComponent) },
      page('outcomes', OUTCOME_PAGE),
      page('pip', PIP_PAGE),
      { path: 'compensation', loadComponent: () => import('../hr26/comp26.component').then(m => m.CompensationComponent) },   // v1.67.26 (item 234)
      { path: 'compensation/:id', loadComponent: () => import('../hr26/comp26.component').then(m => m.CompensationComponent) },
      { path: 'nine-box', loadComponent: () => import('../hr27/ninebox.component').then(m => m.NineBoxComponent) },   // v1.67.27 (item 241)
    ],
  },
  {
    path: 'recruitment-options',
    component: ModuleOptionsComponent,
    data: { title: 'Recruitment options', base: '/main-sidebar/recruitment-options', menu: RECRUITMENT_MENU },
    children: [
      { path: '', redirectTo: 'job-openings', pathMatch: 'full' },
      page('requisitions', REQUISITION_PAGE),
      page('job-openings', JOB_PAGE),
      { path: 'pipeline', loadComponent: () => import('./pipeline-board/pipeline-board.component').then(m => m.PipelineBoardComponent) },
      page('candidates', CANDIDATE_PAGE),
      page('talent-pools', TALENT_POOL_PAGE),
      { path: 'careers-page', loadComponent: () => import('../careers/careers-settings.component').then(m => m.ZCareersSettingsComponent) },
      page('interviews', INTERVIEW_PAGE),
      page('offers', OFFER_PAGE),
      page('onboarding', ONBOARDING_PAGE),
      { path: 'preonboarding/:id', loadComponent: () => import('../hr26/preonboarding.component').then(m => m.PreOnboardingComponent) },   // v1.67.26 (item 233)
      page('approval-levels', APPROVAL_LEVEL_PAGE),
    ],
  },
  {
    path: 'learning-options',
    component: ModuleOptionsComponent,
    data: { title: 'Learning options', base: '/main-sidebar/learning-options', menu: LEARNING_MENU },
    children: [
      { path: '', loadComponent: () => import('./hub-landing.component').then(m => m.HubLandingComponent), pathMatch: 'full', data: { model: 'trainingsession', base: '/main-sidebar/learning-options', hr: 'reports', self: 'my-learning' } },   // v1.62.0 talent-ops: HR lands on the reports
      page('needs', NEEDS_PAGE),
      page('courses', COURSE_PAGE),
      page('calendar', SESSION_PAGE),
      page('nominations', NOMINATION_PAGE),
      page('results', RESULT_PAGE),
      page('certificates', CERTIFICATE_PAGE),
      page('bonds', BOND_PAGE),
      page('reports', LEARNING_REPORT_PAGE),
      // v1.11.0
      { path: 'my-learning', loadComponent: () => import('../learning-plus/my-learning.component').then(m => m.MyLearningComponent) },
      { path: 'month', loadComponent: () => import('../learning-plus/training-calendar.component').then(m => m.TrainingMonthComponent) },
      { path: 'attendance-sheet', loadComponent: () => import('../learning-plus/attendance-sheet.component').then(m => m.AttendanceSheetComponent) },
      { path: 'history', loadComponent: () => import('../learning-plus/training-history.component').then(m => m.TrainingHistoryComponent) },
      { path: 'skill-matrix', loadComponent: () => import('../learning-plus/skill-matrix.component').then(m => m.SkillMatrixComponent) },
      { path: 'budget-vs-actual', loadComponent: () => import('../learning-plus/budget.component').then(m => m.LearningBudgetComponent) },
      page('employee-skills', EMPLOYEE_SKILL_PAGE),
      page('skills', SKILL_PAGE),
      page('skill-levels', SKILL_LEVEL_PAGE),   // v1.73.4
      page('role-skills', ROLE_SKILL_PAGE),
      page('categories', CATEGORY_PAGE),
      page('providers', PROVIDER_PAGE),
      page('trainers', TRAINER_PAGE),
      page('venues', VENUE_PAGE),
      page('budgets', BUDGET_PAGE),
      page('session-costs', SESSION_COST_PAGE),
    ],
  },
];
