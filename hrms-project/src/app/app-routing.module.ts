import { PROJECT_CONTROL_CHILDREN } from './project-control/project-control.routes';  // v1.11.0
import { ZWallComponent, ZMyOneOnOnesComponent } from './shared-ui/z-wall.component';   // v1.47.0
   // v1.52.0, v1.53.0
   // v1.53.0
import { menuRightsGuard } from './shared-ui/menu-rights.guard';      // v1.62.0 release checklist §37 menu by rights
import { moved } from './not-found/moved';   // v1.15.1 moved pages keep their query string
// v1.62.0 people: registers with stage / waiting for me (resignations, leave, overtime, late in / early out) and the leave balance grid
import { CrudPageComponent } from './hr-modules/crud-page/crud-page.component';
import { LATE_EARLY_APPROVALS_PAGE, LATE_EARLY_PAGE, LEAVE_APPROVALS62_PAGE, COMP_REQUESTS_PAGE, LEAVE_CANCEL_PAGE, LEAVE_REQUEST_PAGE, OVERTIME_PAGE,
  RESIGNATION_APPROVALS_PAGE, RESIGNATION_PAGE, GENERAL_REQUEST_PAGE, DOCUMENT_REQUEST_PAGE, GENERAL_APPROVALS62_PAGE, DOCUMENT_APPROVALS62_PAGE, SHIFT_OVERRIDE_PAGE, COMPANY_POLICY_PAGE, ANNOUNCEMENT_PAGE, GEOFENCE_PAGE } from './people62/people62.config';
import { NgModule } from '@angular/core';
// v1.106.17 (QA 10/16): standalone screens used only here load when first opened (loadComponent) – the first load was one 10.7 MB bundle
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { MainSidebarComponent } from './main-sidebar/main-sidebar.component';
import { SubSidebarComponent } from './sub-sidebar/sub-sidebar.component';
import { SubNavigationComponent } from './sub-navigation/sub-navigation.component';
import { CompanySelectionComponent } from './company-selection/company-selection.component';
import { BranchCreationComponent } from './branch-creation/branch-creation.component';
import { SettingsComponent } from './settings/settings.component';
import { AuthGuard } from './auth.guard';
import { CompanyMasterComponent } from './company-master/company-master.component';
import { BranchMasterComponent } from './branch-master/branch-master.component';
import { DepartmentMasterComponent } from './department-master/department-master.component';
import { DesignationMasterComponent } from './designation-master/designation-master.component';
import { CatogaryMasterComponent } from './catogary-master/catogary-master.component';
import { UserMasterComponent } from './user-master/user-master.component';
import { EmployeeMasterComponent } from './employee-master/employee-master.component';
import { EmployeeDetailsComponent } from './employee-details/employee-details.component';
import { CompanyDetailsComponent } from './company-details/company-details.component';
import { UserGroupingMasterComponent } from './user-grouping-master/user-grouping-master.component';
import { MainDashboardComponent } from './main-dashboard/main-dashboard.component';
import { roleGuard } from './shared/role.guard';
import { StateMasterComponent } from './state-master/state-master.component';
import { DocumentTypeMasterComponent } from './document-type-master/document-type-master.component';
import { DocumentExpiredComponent } from './document-expired/document-expired.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { SchemaSelectionComponent } from './schema-selection/schema-selection.component';
import { PermissionAssignedComponent } from './permission-assigned/permission-assigned.component';
import { LocationMasterComponent } from './location-master/location-master.component';
import { EmployeeSchemaSelectionComponent } from './employee-schema-selection/employee-schema-selection.component';
import { GeneralRequestComponent } from './general-request/general-request.component';
import { RequestTypeComponent } from './request-type/request-type.component';
import { DocumentNumberingComponent } from './document-numbering/document-numbering.component';
import { EmployeeDashboardComponent } from './employee-dashboard/employee-dashboard.component';
import { FiscalYearComponent } from './fiscal-year/fiscal-year.component';
import { EmployeeSctionComponent } from './employee-sction/employee-sction.component';
import { WeelcalendarComponent } from './weelcalendar/weelcalendar.component';
import { AssignWeekcalendarComponent } from './assign-weekcalendar/assign-weekcalendar.component';
import { HolidayCalendarComponent } from './holiday-calendar/holiday-calendar.component';
import { AssignweekCalendarDaysComponent } from './assignweek-calendar-days/assignweek-calendar-days.component';
import { AssignHolidayCalendarComponent } from './assign-holiday-calendar/assign-holiday-calendar.component';
import { LeaveOptionsComponent } from './leave-options/leave-options.component';
import { LeaveTypeComponent } from './leave-type/leave-type.component';
import { FromDesignerComponent } from './from-designer/from-designer.component';
import { ApprovalLevelComponent } from './approval-level/approval-level.component';
import { ApprovalsComponent } from './approvals/approvals.component';
import { AttendaceMarkingComponent } from './attendace-marking/attendace-marking.component';
import { LeaveRequestComponent } from './leave-request/leave-request.component';
import { LeaveApprovalLevelComponent } from './leave-approval-level/leave-approval-level.component';
import { LeaveTemplateComponent } from './leave-template/leave-template.component';
import { LeaveApprovalsComponent } from './leave-approvals/leave-approvals.component';
import { CompensatoryLeaveComponent } from './compensatory-leave/compensatory-leave.component';
import { EmailTemplateComponent } from './email-template/email-template.component';
import { CompanyPolicyComponent } from './company-policy/company-policy.component';
import { EmployeeApprovalsComponent } from './employee-approvals/employee-approvals.component';
import { EmployeeLeaveComponent } from './employee-leave/employee-leave.component';
import { DashboardContentsComponent } from './dashboard-contents/dashboard-contents.component';
import { PayRollComponent } from './pay-roll/pay-roll.component';
import { SalaryComponent } from './salary/salary.component';
import { PayrollDetailsComponent } from './payroll-details/payroll-details.component';
import { SalaryOptionsComponent } from './salary-options/salary-options.component';
import { LeaveBalanceComponent } from './leave-balance/leave-balance.component';
import { EmailConfigurationComponent } from './email-configuration/email-configuration.component';
import { ImmediateRejectionComponent } from './immediate-rejection/immediate-rejection.component';
import { EmployeeLeaveRejoinComponent } from './employee-leave-rejoin/employee-leave-rejoin.component';
import { DocExpEmailtemplateComponent } from './doc-exp-emailtemplate/doc-exp-emailtemplate.component';
import { NotificationSettingsComponent } from './notification-settings/notification-settings.component';
import { LeaveAccruvalComponent } from './leave-accruval/leave-accruval.component';
import { EmployeeOvertimeComponent } from './employee-overtime/employee-overtime.component';
import { LoanSidebarComponent } from './loan-sidebar/loan-sidebar.component';
import { LoanTypeComponent } from './loan-type/loan-type.component';
import { LoanApplicationComponent } from './loan-application/loan-application.component';
import { LoanRepaymentComponent } from './loan-repayment/loan-repayment.component';
import { LoanApprovelLevelComponent } from './loan-approvel-level/loan-approvel-level.component';
import { LoanApprovalComponent } from './loan-approval/loan-approval.component';
import { AnnouncementMasterComponent } from './announcement-master/announcement-master.component';
import { AssetOptionsComponent } from './asset-options/asset-options.component';
import { AssetTypesComponent } from './asset-types/asset-types.component';
import { AssetApprovelLevelComponent } from './asset-approvel-level/asset-approvel-level.component';
import { AssetRequestComponent } from './asset-request/asset-request.component';
import { AssetUdfComponent } from './asset-udf/asset-udf.component';
import { PayrollAppovalLevelComponent } from './payroll-appoval-level/payroll-appoval-level.component';
import { PayslipApprovalComponent } from './payslip-approval/payslip-approval.component';
import { WpsComponent } from './wps/wps.component';
import { DocumentRequestLevelComponent } from './document-request-level/document-request-level.component';
import { DocumentRequestComponent } from './document-request/document-request.component';
import { DocumentRequestApprovalsComponent } from './document-request-approvals/document-request-approvals.component';
import { AirTicketOptionsComponent } from './air-ticket-options/air-ticket-options.component';
import { AirTicketPolicyComponent } from './air-ticket-policy/air-ticket-policy.component';
import { AdvanceSalaryApprovalLevelComponent } from './advance-salary-approval-level/advance-salary-approval-level.component';
import { AdvanceSalaryRequestComponent } from './advance-salary-request/advance-salary-request.component';
import { AdvanceSalaryApprovalsComponent } from './advance-salary-approvals/advance-salary-approvals.component';
import { AirticketAllocationComponent } from './airticket-allocation/airticket-allocation.component';
import { AirticketRequestComponent } from './airticket-request/airticket-request.component';
import { EmpAttendanceComponent } from './emp-attendance/emp-attendance.component';
import { EmpAssetRequestComponent } from './emp-asset-request/emp-asset-request.component';
import { EmpLoanComponent } from './emp-loan/emp-loan.component';
import { ResignationApprovalLevelComponent } from './resignation-approval-level/resignation-approval-level.component';
import { ResignationRequestComponent } from './resignation-request/resignation-request.component';
import { ResignationApprovalsComponent } from './resignation-approvals/resignation-approvals.component';
import { ProjectOptionsComponent } from './project-options/project-options.component';
import { HR_MODULE_ROUTES } from './hr-modules/hr-modules.routes';
import { SETTINGS_HOME_ROUTES } from './settings-home/settings-home.routes';   // v1.15.1
import { SETTINGS_APPS_ROUTES } from './settings-apps/settings-apps.component';
import { SETTINGS_DIRECTORY_ROUTES } from './settings-apps/settings-directory.component';   // v1.67.3 (apps)
import { PERMISSION_GROUPS_ROUTES } from './settings-apps/permission-groups.component';   // v1.67.6 (setup) item 10
import { APP_SETUP_ROUTES } from './settings-apps/app-setup.component';   // v1.67.6 (setup) item 5
import { CLOUD_SETTINGS_ROUTES } from './zeo-cloud/cloud-settings.component';
import { CONTROL_ROUTES } from './zeo-cloud/console.component';
import { AI_SETTINGS_ROUTES } from './ai-settings/ai-settings.routes';   // v1.16.0
import { PRINT_TEMPLATES_ROUTES, PRINT_VIEW_ROUTE } from './print-templates/print-templates.routes';   // v1.62.0 print
import { COUNTRY_PACK_ROUTES } from './country-pack/country-pack.routes';   // v1.20.1
import { LANGUAGE_PACK_ROUTES } from './language-pack/language-pack.routes';   // v1.20.1
import { ProjectMasterComponent } from './project-master/project-master.component';
import { ProjectStagesComponent } from './project-stages/project-stages.component';
import { ProjectTasksComponent } from './project-tasks/project-tasks.component';
import { ProjectTimesheetComponent } from './project-timesheet/project-timesheet.component';
import { SalaryRegisterComponent } from './employee-salary/salary-register.component';   // v1.62.0 payroll
   // v1.49.0
   // v1.50.0
import { LeaveStatementComponent } from './hr169/leave-statement.component';   // v1.69.0
import { ZModuleShellComponent } from './shared-ui/z-module-shell.component';   // v1.105.0 the Documents app menu
import { GratuityComponent } from './gratuity/gratuity.component';
import { DocumentRequestEmailTemplateComponent } from './document-request-email-template/document-request-email-template.component';
import { AdvanceSalaryEmailtemplateComponent } from './advance-salary-emailtemplate/advance-salary-emailtemplate.component';
import { LoanEmailtemplateEditComponent } from './loan-emailtemplate-edit/loan-emailtemplate-edit.component';
import { LoanEmailTemplateComponent } from './loan-email-template/loan-email-template.component';
import { AirticketRuleComponent } from './airticket-rule/airticket-rule.component';

import { ShiftOptionsComponent } from './shift-options/shift-options.component';
import { ShiftPatternComponent } from './shift-pattern/shift-pattern.component';
import { ShiftEmployeeComponent } from './shift-employee/shift-employee.component';
import { ShiftOverrideComponent } from './shift-override/shift-override.component';

import { DocumentRequestTypeComponent } from './document-request-type/document-request-type.component';
import { DocumentFoldersComponent } from './document-folders/document-folders.component';
import { DocumentFolderFilesComponent } from './document-folder-files/document-folder-files.component';
import { GeneralRequestEscalationComponent } from './general-request-escalation/general-request-escalation.component';
import { AssetApprovalComponent } from './asset-approval/asset-approval.component';
import { AirticketApprovalLevelComponent } from './airticket-approval-level/airticket-approval-level.component';
import { AirticketApprovalsComponent } from './airticket-approvals/airticket-approvals.component';
import { AssetEmailTemplateComponent } from './asset-email-template/asset-email-template.component';
import { AirticketEmailTemplateComponent } from './airticket-email-template/airticket-email-template.component';
import { AdvanceSalaryEscalationComponent } from './advance-salary-escalation/advance-salary-escalation.component';
import { LoanEscalationComponent } from './loan-escalation/loan-escalation.component';
import { AirticketEscalationComponent } from './airticket-escalation/airticket-escalation.component';
import { AssetEscalationComponent } from './asset-escalation/asset-escalation.component';
import { LeaveEscalationComponent } from './leave-escalation/leave-escalation.component';

import { ReportOptionsComponent } from './report-options/report-options.component';
import { ReportGenerateComponent } from './report-generate/report-generate.component';
import { DocumentReportComponent } from './document-report/document-report.component';
import { GeneralRequestReportComponent } from './general-request-report/general-request-report.component';
import { DepartmentReportComponent } from './department-report/department-report.component';
import { DesignationReportComponent } from './designation-report/designation-report.component';
import { LeaveReportComponent } from './leave-report/leave-report.component';
import { LeaveApprovalsReportComponent } from './leave-approvals-report/leave-approvals-report.component';
import { LeaveBalanceReportComponent } from './leave-balance-report/leave-balance-report.component';
import { AssetReportComponent } from './asset-report/asset-report.component';
import { AssetTransactionReportComponent } from './asset-transaction-report/asset-transaction-report.component';
import { EmployeeAttendanceComponent } from './employee-attendance/employee-attendance.component';
import { OvertimePolicyComponent } from './overtime-policy/overtime-policy.component';
import { AttendanceSidebarComponent } from './attendance-sidebar/attendance-sidebar.component';
import { EmployeeEarlyGoingComponent } from './employee-early-going/employee-early-going.component';
import { EmployeeRecheckComponent } from './employee-recheck/employee-recheck.component';
import { EmployeePunchingListComponent } from './employee-punching-list/employee-punching-list.component';
import { GeofenceComponent } from './geofence/geofence.component';
import { ResignationEmailTemplateComponent } from './resignation-email-template/resignation-email-template.component';
import { BranchPermissionsComponent } from './branch-permissions/branch-permissions.component';
import { OvertimeRuleComponent } from './overtime-rule/overtime-rule.component';
import { PayStructureComponent } from './pay-structure/pay-structure.component';
import { EmployeeFaceRegisterComponent } from './employee-face-register/employee-face-register.component';
import { ManualEntryComponent } from './manual-entry/manual-entry.component';
import { AttendancePolicyComponent } from './attendance-policy/attendance-policy.component';
import { AttendanceRequestComponent } from './attendance-request/attendance-request.component';
import { LateinEarlyoutApprovalLevelComponent } from './latein-earlyout-approval-level/latein-earlyout-approval-level.component';
import { LateinEarlyoutApprovalsComponent } from './latein-earlyout-approvals/latein-earlyout-approvals.component';
import { LateinEarlyoutEmailTemplateComponent } from './latein-earlyout-email-template/latein-earlyout-email-template.component';
import { EmployeeSalaryComponent } from './employee-salary/employee-salary.component';
import { CompensatoryTransactionComponent } from './compensatory-transaction/compensatory-transaction.component';
import { EmployeeFullAttendanceComponent } from './employee-full-attendance/employee-full-attendance.component';
import { GeneralSidebarComponent } from './general-sidebar/general-sidebar.component';
// v1.62.1: LeavePolicyComponent (old templates gallery) is no longer routed – leave-policy redirects to leave-policies
import { AttendanceValidationPolicyComponent } from './attendance-validation-policy/attendance-validation-policy.component';
import { LateComePolicyComponent } from './late-come-policy/late-come-policy.component';
import { EarlyExitPolicyComponent } from './early-exit-policy/early-exit-policy.component';
import { SalaryStructureComponent } from './salary-structure/salary-structure.component';
import { LeaveEncashmentComponent } from './leave-encashment/leave-encashment.component';
import { ATTENDANCE_KIOSK_ROUTE } from './attendance-plus/attendance-plus.routes';   // v1.12.0


const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full', },
  { path: 'login', component: LoginComponent, },
  ATTENDANCE_KIOSK_ROUTE,   // v1.12.0 attendance kiosk tablet (the kiosk token identifies it – no login)
  { path: 'portal', loadChildren: () => import('./zeo-projects/zeo-projects.routes').then(m => m.PORTAL_LAZY) },   // v1.20.0 customer portal (own login, own layout)
  { path: 'prop-portal', loadChildren: () => import('./zeo-apps/portal/prop-portal.component').then(m => m.PROP_PORTAL_LAZY) },   // v1.21.0 tenant / owner / buyer portal
  { path: 'trade-portal', loadChildren: () => import('./zeo-apps/portal/trade-portal.component').then(m => m.TRADE_PORTAL_LAZY) },   // v1.96.0 (#241) customer / supplier portal


  { path: 'company-selection', component: CompanySelectionComponent },
  { path: 'main-dashboard', component: MainDashboardComponent },
  { path: 'schema-selection', component: SchemaSelectionComponent, canActivate: [AuthGuard], },
  { path: 'control', canActivate: [AuthGuard], children: CONTROL_ROUTES },   // v1.23.0 ZEO Cloud – Adept control console
  { path: 'group', canActivate: [AuthGuard], loadComponent: () => import('./zeo-group/group.component').then(m => m.GroupComponent) },        // v1.27.0 group view
  { path: 'group/:key', canActivate: [AuthGuard], loadComponent: () => import('./zeo-group/group.component').then(m => m.GroupComponent) },
  { path: 'signup', loadComponent: () => import('./zeo-cloud/signup.component').then(m => m.CloudSignupComponent) },                       // v1.23.0 ZEO Cloud – sign-up (14-day trial)
  // v1.107.0 Refer & Earn and the Partner Program (public pages; the portal needs a partner login)
  { path: 'refer', loadComponent: () => import('./zeo-cloud/programs-public.component').then(m => m.CloudProgramsComponent), data: { mode: 'refer' } },
  { path: 'partners/apply', loadComponent: () => import('./zeo-cloud/programs-public.component').then(m => m.CloudProgramsComponent), data: { mode: 'apply' } },
  { path: 'partner', canActivate: [AuthGuard], loadComponent: () => import('./zeo-cloud/programs-public.component').then(m => m.CloudProgramsComponent), data: { mode: 'portal' } },
  { path: 'pos-order/:company/:token', loadComponent: () => import('./zeo-pos/pos-order.component').then(m => m.PosOrderComponent) },   // v1.96.0 QR ordering at the table (no sign-in)
  { path: 'pos-shop/:company/:token', loadComponent: () => import('./zeo-pos/pos-shop.component').then(m => m.PosShopComponent) },   // v1.98.0 the store's online ordering page
  { path: 'pos-board/:company/:token', loadComponent: () => import('./zeo-pos/pos-board.component').then(m => m.PosBoardComponent) },   // v1.98.0 the pickup screen
  { path: 'pos-invoice/:company/:token', loadComponent: () => import('./zeo-pos/pos-invoice.component').then(m => m.PosInvoiceComponent) },   // v1.98.0 tax invoice request
  { path: 'pos-display', loadComponent: () => import('./zeo-pos/pos-display.component').then(m => m.PosDisplayComponent) },   // v1.99.0 the customer display (second monitor)
  { path: 'pos-display/:company/:token', loadComponent: () => import('./zeo-pos/pos-display.component').then(m => m.PosDisplayComponent) },   // v1.99.0 a separate customer screen
  { path: 'pos-go/:company/:token', loadComponent: () => import('./zeo-pos/pos-go.component').then(m => m.PosGoComponent) },   // v1.99.0 Scan & Go on the customer's phone
  { path: 'careers', loadChildren: () => import('./careers/careers-public.component').then(m => m.CAREERS_ROUTES) },   // v1.57.0 public careers page (no login)
  { path: 'welcome/:company/:token', loadComponent: () => import('./hr26/preonboarding.component').then(m => m.WelcomePublicComponent) },   // v1.67.26 (item 233) pre-onboarding (no login)
  { path: 'set-password', loadComponent: () => import('./shared-ui/z-set-password.component').then(m => m.ZSetPasswordComponent) },   // v1.56.0 sign-in link
  { path: 'activate', loadComponent: () => import('./shared-ui/z-security62.component').then(m => m.ZActivateComponent) },   // v1.62.0 activation without e-mail
  { path: 'm', loadChildren: () => import('./zeo-mobile/m.routes').then(m => m.MOBILE_ROUTES) },   // v1.25.0 mobile app
  { path: 'employee-schema-selection', component: EmployeeSchemaSelectionComponent, canActivate: [AuthGuard], },




  {
    path: 'main-sidebar',
    component: MainSidebarComponent, canActivate: [AuthGuard],
    canActivateChild: [menuRightsGuard],   // v1.62.0: an address whose menu entry the user may not see shows "No access"
    children: [
      // v1.15.1: /main-sidebar alone opens the dashboard (with the '**' below it would show "Page not found")
      { path: '', redirectTo: 'home', pathMatch: 'full' },   // v1.17.0: Home (was dashboard-contents)
      ...PRINT_VIEW_ROUTE,   // v1.62.0 print: a document printed with the company's design
      // v1.17.0: one Home menu entry – the right view per role, tabs for several; the old dashboard addresses open their tab
      { path: 'home', loadComponent: () => import('./dashboard-home/dashboard-home.component').then(m => m.DashboardHomeComponent) },
      // v1.70.1 Document Center (central folders, rights, versions, approvals); v1.105.0 the Documents app – its own menu (the module shell),
      // each tab has its own address
      { path: 'documents', component: ZModuleShellComponent, data: { title: 'Documents' }, children: [
        { path: '', loadComponent: () => import('./hr1701/document-center.component').then(m => m.DocumentCenterComponent) }, { path: ':tab', loadComponent: () => import('./hr1701/document-center.component').then(m => m.DocumentCenterComponent) }] },
      { path: 'ceo-dashboard', redirectTo: '/main-sidebar/home?tab=management', pathMatch: 'full' },
      { path: 'manager-dashboard', redirectTo: '/main-sidebar/home?tab=team', pathMatch: 'full' },
      { path: 'my-dashboard', redirectTo: '/main-sidebar/home?tab=my', pathMatch: 'full' },
      // v1.7.0: My To-do (activities on every screen) and the organisation chart
      { path: 'todo', loadComponent: () => import('./shared-ui/z-todo.component').then(m => m.ZTodoComponent) },
      { path: 'ask-zeo', loadComponent: () => import('./ask-zeo/ask-zeo.component').then(m => m.AskZeoComponent), data: { title: 'Ask ZEO' } },   // v1.71.0 Ask ZEO
      { path: 'inbox', loadComponent: () => import('./shared-ui/z-inbox.component').then(m => m.ZInboxComponent) },   // v1.45.0 Discuss inbox
      { path: 'my-team', loadComponent: () => import('./shared-ui/z-my-team.component').then(m => m.ZMyTeamComponent) },   // v1.47.0 the manager's hub
      { path: 'support', loadComponent: () => import('./shared-ui/z-support.component').then(m => m.ZSupportComponent), data: { title: 'Help & support' } },   // v1.106.17 ZEO Books support tickets
      { path: 'wall', component: ZWallComponent },   // v1.47.0 company wall
      { path: 'my-one-on-ones', component: ZMyOneOnOnesComponent },   // v1.47.0 the 1:1s shared with me
      { path: 'my-loans', loadComponent: () => import('./payroll-plus/pp-v149.component').then(m => m.LoansComponent), data: { mine: true } },   // v1.49.0
      { path: 'my-air-ticket', redirectTo: '/main-sidebar/self-service/air-ticket', pathMatch: 'full' },   // v1.62.0 air ticket
      { path: 'my-final-settlement', loadComponent: () => import('./leavers/leaver-case.component').then(m => m.LeaverCaseComponent), data: { mine: true } },   // v1.62.0 EOS: the leaver's own statement
      { path: 'org-chart', loadComponent: () => import('./shared-ui/z-org-chart.component').then(m => m.ZOrgChartComponent) },
      { path: 'custom', loadComponent: () => import('./hr26/custom26.component').then(m => m.CustomRecordsComponent) },   // v1.67.26 (item 237) custom modules
      { path: 'custom/:key', loadComponent: () => import('./hr26/custom26.component').then(m => m.CustomRecordsComponent) },
      { path: 'custom/:key/:id', loadComponent: () => import('./hr26/custom26.component').then(m => m.CustomRecordsComponent) },

      // Performance, Recruitment and Learning Management (hr-modules)
      ...HR_MODULE_ROUTES,

      {
        path: 'sub-sidebar',
        component: SubSidebarComponent,
        children: [
          {
            path: 'department-master',
            component: DepartmentMasterComponent,
          },
          {
            path: 'designation-master',
            component: DesignationMasterComponent
          },
          { path: 'category-master', component: CatogaryMasterComponent },   // v1.15.1 (was catogary-master)
          { path: 'catogary-master', redirectTo: 'category-master', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
          { path: 'employee-master', loadComponent: () => import('./employee-record/employee-list.component').then(m => m.EmployeeListComponent) },              // v1.19.0 new list
          moved('employee-master-classic', '/main-sidebar/sub-sidebar/employee-master'),   // v1.62.10 (item 179) old classic list → the employee list (was EmployeeMasterComponent)
          { path: 'employee-transfer', loadComponent: () => import('./hr-actions/employee-transfer.component').then(m => m.EmployeeTransferComponent) },   // v1.11.0
          { path: 'employee-details/:id/details', loadComponent: () => import('./employee-record/employee-record.component').then(m => m.EmployeeRecordComponent) },   // v1.19.0 new employee page
          { path: 'employee-details/:id/classic', redirectTo: 'employee-details/:id/details', pathMatch: 'full' },  // v1.62.10 (item 169) old tabs (EmployeeDetailsComponent) → the employee page


          // v1.15.1: attendance marking lives in Time & Attendance (one registration, correct spelling)
          moved('attendace-marking', '/main-sidebar/attendance-sidebar/attendance-marking'),


          {
            path: 'document-expired',
            component: DocumentExpiredComponent
          },
          // {
          //   path:'employee-overtime',
          //   component:EmployeeOvertimeComponent
          // },

          {
            path: 'resignation-approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'resignation' }   // v1.62.10 (item 174) new design (was ResignationApprovalLevelComponent)
          },

          // v1.62.0 people: one Resignations register (stage, waiting for me, names, link to Leavers); approvals = filtered "Waiting for me"
          { path: 'resignation-request', component: CrudPageComponent, data: { config: RESIGNATION_PAGE } },
          { path: 'resignation-approvals', component: CrudPageComponent, data: { config: RESIGNATION_APPROVALS_PAGE } },
          // v1.62.0 EOS: one Leavers workspace replaces Approved resignations, End of service and Final settlement (old addresses open it)
          { path: 'leavers', loadComponent: () => import('./leavers/leavers.component').then(m => m.LeaversComponent) },
          { path: 'leavers/:id', loadComponent: () => import('./leavers/leaver-case.component').then(m => m.LeaverCaseComponent) },
          { path: 'bulk-final-settlement', loadComponent: () => import('./leavers/bulk-settlement.component').then(m => m.BulkSettlementComponent) },   // v1.62.11 (item 230)
          { path: 'resignation-approved-list', redirectTo: 'leavers', pathMatch: 'full' },
          { path: 'end-of-service', redirectTo: 'leavers', pathMatch: 'full' },
          { path: 'final-settlement', redirectTo: 'leavers', pathMatch: 'full' },
          { path: 'gratuity', component: GratuityComponent },   // v1.15.1 (was gratyuity)
          { path: 'gratyuity', redirectTo: 'gratuity', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks



          // v1.15.1: one report generator – the one under Reports
          moved('report-generate', '/main-sidebar/report-options/report-generate'),

        ],
      },
      {
        path: 'settings',
        component: SettingsComponent,
        children: [
          ...SETTINGS_HOME_ROUTES,   // v1.15.1: Settings home (the Settings gear opens it)
          ...SETTINGS_APPS_ROUTES,   // v1.21.0: Settings → Apps (activate apps, industry per app)
          ...SETTINGS_DIRECTORY_ROUTES,   // v1.67.3 (apps): Settings › Company › Employee directory (company core)
          ...CLOUD_SETTINGS_ROUTES,   // v1.23.0 ZEO Cloud: Subscription and Security (account owner)
          { path: 'licence', loadComponent: () => import('./zeo-licence/licence.component').then(m => m.LicenceComponent), data: { title: 'Licence' } },   // v1.28.0 Enterprise licence
          ...AI_SETTINGS_ROUTES,   // v1.16.0: Settings → AI settings
          { path: 'ask-zeo', loadComponent: () => import('./ask-zeo/ask-zeo-settings.component').then(m => m.AskZeoSettingsComponent), data: { title: 'Ask ZEO' } },   // v1.71.0 Settings › Ask ZEO
          { path: 'field-access', loadComponent: () => import('./field-access/field-access.component').then(m => m.FieldAccessComponent), data: { title: 'Field access' } },   // v1.105.2 Settings › Field access
          ...PRINT_TEMPLATES_ROUTES,   // v1.62.0 print: Settings → Print templates (gallery, editor)
          ...COUNTRY_PACK_ROUTES,   // v1.20.1: Settings → Country settings (was /main-sidebar/country-settings)
          ...LANGUAGE_PACK_ROUTES,   // v1.20.1: Settings → Languages (was /main-sidebar/languages)
          { path: 'field-help', loadChildren: () => import('./field-help/field-help-settings.component').then(m => m.FIELD_HELP_ROUTES) },   // v1.16.0
          moved('company-master', '/main-sidebar/settings/location-master'),   // v1.62.10 (item 179) old company master → Company (was CompanyMasterComponent)
          {
            path: 'branch-master',
            component: BranchMasterComponent
          },
          {
            path: 'user-master',
            component: UserMasterComponent
          },
          { path: 'company-details/:id/details', redirectTo: '/main-sidebar/settings/location-master' },   // v1.62.10 (item 179) old company page → Company (was CompanyDetailsComponent)
          ...PERMISSION_GROUPS_ROUTES,   // v1.67.6 (setup) item 10: Permission groups in the new design (was UserGroupingMasterComponent)
          ...APP_SETUP_ROUTES,   // v1.67.6 (setup) item 5: the setup wizard of every app
          {
            path: 'branch-permissions',   // v1.62.10 (item 178) new design (was BranchPermissionsComponent)
            loadComponent: () => import('./settings-rights/z-rights-pages.component').then(m => m.ZBranchPermissionsComponent)
          },
          {
            path: 'state-master',
            component: StateMasterComponent
          },
          {
            path: 'document-type-master',
            component: DocumentTypeMasterComponent
          },


          {
            path: 'user-details/:id/details',   // v1.62.10 (item 178) new design (was UserDetailsComponent)
            loadComponent: () => import('./settings-rights/z-rights-pages.component').then(m => m.ZUserDetailsComponent)
          },
          {
            path: 'permission-assigned',   // v1.62.10 (item 178) new design (was PermissionAssignedComponent)
            loadComponent: () => import('./settings-rights/z-rights-pages.component').then(m => m.ZAssignPermissionsComponent)
          },

          {
            path: 'location-master',
            component: LocationMasterComponent
          },
          {
            path: 'document-numbering',
            component: DocumentNumberingComponent
          },

          { path: 'weekcalendar', loadComponent: () => import('./time62/weekend-calendars.component').then(m => m.T62WeekendCalendarsComponent) },   // v1.62.10 (item 176) new design (was WeelcalendarComponent; v1.15.1 was weelcalendar)
          { path: 'weekcalendar-classic', component: WeelcalendarComponent },   // v1.62.10 (item 176): the old screen, by address only
          { path: 'weekend-change', loadComponent: () => import('./leave-policy/weekend-change.component').then(m => m.WeekendChangeComponent) },   // v1.62.6 (item 22)
          { path: 'weelcalendar', redirectTo: 'weekcalendar', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
          {
            path: 'assign-weekcalendar',
            loadComponent: () => import('./time62/assign-calendar.component').then(m => m.T62AssignCalendarComponent), data: { kind: 'weekend' }   // v1.62.10 (item 176) new design (was AssignWeekcalendarComponent)
          },
          {
            path: 'assignweek-calendar-days',
            component: AssignweekCalendarDaysComponent
          },
          {
            path: 'holiday-calendar',
            loadComponent: () => import('./time62/holiday-calendars.component').then(m => m.T62HolidayCalendarsComponent)   // v1.62.10 (item 176) new design (was HolidayCalendarComponent)
          },
          {
            path: 'assign-holiday-calendar',
            loadComponent: () => import('./time62/assign-calendar.component').then(m => m.T62AssignCalendarComponent), data: { kind: 'holiday' }   // v1.62.10 (item 176) new design (was AssignHolidayCalendarComponent)
          },

          // v1.15.1: shifts are kept in Shift Planner → Shift master (same calendars.Shift table, plus the shift rules)
          moved('shifts', '/main-sidebar/shift-planner/shifts'),

          // {
          //   path:'report-generate',
          //   component:ReportGenerateComponent,
          // },
          // {
          //   path:'document-report',
          //   component:DocumentReportComponent,
          // },
          // {
          //   path:'general-request-report',
          //   component:GeneralRequestReportComponent
          // },
          // {
          //   path:'department-report',
          //   component:DepartmentReportComponent
          // },
          // {
          //   path:'designation-report',
          //   component:DesignationReportComponent
          // },
          // {
          //   path:'leave-approvals-report',
          //   component:LeaveApprovalsReportComponent
          // },
          // {
          //   path:'leave-balance-report',
          //   component:LeaveBalanceReportComponent
          // },
          // {
          //   path:'employee-attendance',
          //   component:EmployeeAttendanceComponent
          // },
          // {
          //   path:'asset-report',
          //   component:AssetReportComponent
          // },
          // {
          //   path:'asset-transaction-report',
          //   component:AssetTransactionReportComponent
          // },
          { path: 'hr-features', loadComponent: () => import('./settings-rights/hr-features.component').then(m => m.HrFeaturesComponent) },   // v1.75.1 HR features (advanced features off for a new company)
          { path: 'features', loadComponent: () => import('./settings-apps/z-features-hub.component').then(m => m.ZFeaturesHubComponent) },   // v1.106.13 the features of every app in one place
          { path: 'form-designer', loadComponent: () => import('./settings-rights/z-form-designer-page.component').then(m => m.ZFormDesignerPageComponent), data: { mode: 'employee' } },   // v1.62.10 (item 177) new design (was FromDesignerComponent)
          { path: 'from-designer', redirectTo: 'form-designer', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
          {
            path: 'asset-udf',   // v1.62.10 (item 177) new design (was AssetUdfComponent)
            loadComponent: () => import('./settings-rights/z-form-designer-page.component').then(m => m.ZFormDesignerPageComponent), data: { mode: 'asset' }
          },
          {
            path: 'email-template',
            component: EmailTemplateComponent
          },
          {
            path: 'email-configuration',
            component: EmailConfigurationComponent
          },
          { path: 'messages-and-tags', loadComponent: () => import('./shared-ui/z-collab-settings.component').then(m => m.ZCollabSettingsComponent) },   // v1.45.0 reply mailbox, tags
          { path: 'whatsapp-sms-push', loadComponent: () => import('./shared-ui/z-messaging-settings.component').then(m => m.ZMessagingSettingsComponent) },   // v1.51.0
          { path: 'my-account', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZMyAccountComponent) },   // v1.52.0 authenticator app, sign-ins, out of office
          { path: 'out-of-office', loadComponent: () => import('./shared-ui/z-ooo-settings.component').then(m => m.ZOooSettingsComponent) },   // v1.62.11 (item 95)
          { path: 'sign-in-security', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZSignInSecurityComponent) },   // v1.52.0
          { path: 'single-sign-on', loadComponent: () => import('./shared-ui/z-sso-settings.component').then(m => m.ZSsoSettingsComponent) },   // v1.54.0
          { path: 'api-keys-webhooks', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZIntegrationsComponent) },
          { path: 'integrations', loadComponent: () => import('./shared-ui/z-connect.component').then(m => m.ZConnectComponent), data: { title: 'Integrations' } },   // v1.102.0 ZEO Connect
          { path: 'import-history', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZImportHistoryComponent) },
          { path: 'data-workbook', loadComponent: () => import('./shared-ui/z-data-workbook.component').then(m => m.ZDataWorkbookComponent) },   // v1.62.0 workbook
          { path: 'teams-slack', loadComponent: () => import('./hr26/people26.component').then(m => m.ChatWebhooksComponent) },   // v1.67.26 (item 237)
          { path: 'custom-domain', loadComponent: () => import('./hr26/people26.component').then(m => m.CustomDomainComponent) },   // v1.67.26 (item 237)
          { path: 'custom-modules', loadComponent: () => import('./hr26/custom26.component').then(m => m.CustomModulesComponent) },   // v1.67.26 (item 237)
          { path: 'developer-mode', loadComponent: () => import('./zeo-developer/developer.component').then(m => m.ZdDevModeComponent) },   // v1.74.0 ZEO Developer
          { path: 'developer', loadComponent: () => import('./zeo-developer/developer.component').then(m => m.ZdDeveloperComponent) },
          { path: 'developer/script/:id', loadComponent: () => import('./zeo-developer/script-editor.component').then(m => m.ZdScriptEditorComponent) },
          { path: 'system-health', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZHealthComponent) },
          { path: 'data-retention', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZPrivacyComponent) },   // v1.53.0
          { path: 'security-dashboard', loadComponent: () => import('./shared-ui/z-security62.component').then(m => m.ZSecurityDashboardComponent) },   // v1.62.0
          { path: 'give-access', loadComponent: () => import('./shared-ui/z-security62.component').then(m => m.ZGiveAccessComponent) },   // v1.62.0
          { path: 'bank-changes', loadComponent: () => import('./shared-ui/z-security62.component').then(m => m.ZBankChangesComponent) },   // v1.62.0
          { path: 'history-retention', data: { page: true }, loadComponent: () => import('./shared-ui/z-security62.component').then(m => m.ZHistoryCleaningComponent) },   // v1.62.0
          { path: 'archive', loadComponent: () => import('./shared-ui/z-archive.component').then(m => m.ZArchiveComponent) },   // v1.105.7 archive first, delete later
          { path: 'test-company', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZTestCompanyComponent) },
          { path: 'setup-guide', loadComponent: () => import('./shared-ui/z-setup-guide.component').then(m => m.ZSetupGuideComponent) },   // v1.56.0
          { path: 'audit-log', loadComponent: () => import('./shared-ui/z-audit.component').then(m => m.ZAuditComponent) },   // v1.46.0 company-wide audit log
          {
            path: 'notification-settings',
            component: NotificationSettingsComponent
          },

          {
            path: 'document-request-email-template',
            component: DocumentRequestEmailTemplateComponent
          },
          {
            path: 'advance-salary-emailtemplate',
            component: AdvanceSalaryEmailtemplateComponent
          },
          {
            path: 'loan-email-template',
            component: LoanEmailTemplateComponent
          },

          {
            path: 'asset-email-template',
            component: AssetEmailTemplateComponent
          },

          {
            path: 'airticket-email-template',
            component: AirticketEmailTemplateComponent
          },

          {
            path: 'resignation-email-template',
            component: ResignationEmailTemplateComponent
          },

          {
            path: 'latein-earlyout-email-template',
            component: LateinEarlyoutEmailTemplateComponent
          },

          {
            path: 'leave-template',
            component: LeaveTemplateComponent,
          },
          {
            path: 'doc-exp-emailtemplate',
            component: DocExpEmailtemplateComponent
          },
          {
            path: 'company-policy', component: CrudPageComponent, data: { config: COMPANY_POLICY_PAGE }   // v1.62.0 people register
          },
          moved('company-policy-edit', '/main-sidebar/settings/company-policy'),   // v1.62.10 (item 172) old edit page (CompanyPolicyComponent) → the register; Edit / new version opens the shared form there

        ],
      },
      {
        path: 'leave-options',
        component: LeaveOptionsComponent,
        children: [
          { path: 'leave-policies', loadComponent: () => import('./leave-policy/leave-policies.component').then(m => m.LeavePoliciesComponent) },          // v1.10.0
          { path: 'leave-planner', loadComponent: () => import('./leave-policy/leave-planner.component').then(m => m.LeavePlannerComponent) },            // v1.10.0
          { path: 'leave-conflicts', loadComponent: () => import('./leave-policy/leave-conflicts.component').then(m => m.LeaveConflictsComponent) },        // v1.51.0
          moved('leave-rules', '/main-sidebar/leave-options/leave-policies', { tab: 'rules' }),   // v1.87.0 (#201) merged into Leave policies (was LeaveRulesComponent, v1.65.0)
          moved('leave-categories', '/main-sidebar/leave-options/leave-setup'),   // v1.87.0 (#201) a category is picked / added on the leave type (was ZCategoriesComponent kind leave, v1.73.7)
          { path: 'leave-categories-list', loadComponent: () => import('./categories/z-categories.component').then(m => m.ZCategoriesComponent), data: { kind: 'leave' } },   // v1.87.0 kept for renaming a category (linked from Leave types)
          { path: 'leave-setup', loadComponent: () => import('./leave-setup/leave-setup.component').then(m => m.LeaveSetupComponent) },   // v1.73.8
          { path: 'leave-grants', loadComponent: () => import('./leave-setup/leave-grants.component').then(m => m.LeaveGrantsComponent) },   // v1.73.8
          { path: 'encashment-approvals', loadComponent: () => import('./leave-policy/encashment-approvals.component').then(m => m.EncashmentApprovalsComponent) }, // v1.10.0
          { path: 'rejoining', loadComponent: () => import('./hr-actions/rejoining.component').then(m => m.RejoiningComponent) },                  // v1.11.0
          moved('leave-type', '/main-sidebar/leave-options/leave-master'),   // v1.62.10 (item 179) old leave type page → Leave types (was LeaveTypeComponent)

          moved('leave-master', '/main-sidebar/leave-options/leave-setup'),   // v1.87.0 (#201) Leave types = the one-page setup (was LeaveMasterComponent)
          // v1.62.0 people: one encashment register (all statuses, New encashment) – Encashment approvals is the same, filtered
          { path: 'leave-encashment', loadComponent: () => import('./leave-policy/encashment-approvals.component').then(m => m.EncashmentApprovalsComponent), data: { title: 'Leave encashment', status: '', create: true } },   // v1.67.16 (item 7): made here only
          { path: 'leave-request', component: CrudPageComponent, data: { config: LEAVE_REQUEST_PAGE } },   // v1.62.0 people register
          {
            path: 'leave-approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'leave' },   // v1.62.10 (item 174) new design (was LeaveApprovalLevelComponent)
          },
          { path: 'leave-balance', loadComponent: () => import('./people62/leave-balance-grid.component').then(m => m.LeaveBalanceGridComponent) },   // v1.62.0 people: employee × leave type grid with history
          { path: 'leave-balance-list', component: LeaveBalanceComponent },  // v1.62.0 people: the balance list (adjust / import balances)


          { path: 'leave-approvals', component: CrudPageComponent, data: { config: LEAVE_APPROVALS62_PAGE } },   // v1.62.0 people
          {
            path: 'compensatory-leave',
            component: CompensatoryLeaveComponent,
          },
          { path: 'compensatory-requests', component: CrudPageComponent, data: { config: COMP_REQUESTS_PAGE } },   // v1.73.4

          {
            path: 'compensatory-transaction',
            component: CompensatoryTransactionComponent,
          },

          { path: 'immediate-rejection', component: CrudPageComponent, data: { config: LEAVE_CANCEL_PAGE } },   // v1.62.0 people: approved leave + Cancel leave
          moved('leave-accrual', '/main-sidebar/leave-options/leave-policies'),   // v1.62.10 (item 179) old accrual page → Leave policies (accrual and leave year end; was LeaveAccruvalComponent)
          { path: 'leave-accruval', redirectTo: 'leave-accrual', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
          moved('employee-leave-rejoin', '/main-sidebar/leave-options/rejoining'),   // v1.62.10 (item 179) old rejoin page → Return from leave (was EmployeeLeaveRejoinComponent)
          {
            path: 'leave-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'leave' }   // v1.62.10 (item 174) new design (was LeaveEscalationComponent)
          },

          // v1.62.1: the old "Leave policy templates gallery" (per-leave-type entitlement rules) opens Leave policies; the per-type
          // rules for a type no policy covers are edited on the leave type (Leave types › Entitlement) – Leave policies links there
          moved('leave-policy', '/main-sidebar/leave-options/leave-policies'),
        ]

      },

      {
        path: 'salary-options',
        component: SalaryOptionsComponent,
        children: [
          {
            path: 'salary',
            component: SalaryComponent,
          },

          {
            path: 'employee-salary',
            component: SalaryRegisterComponent,   // v1.62.0 payroll: monthly salaries + the assign screen as a tab
          },

          // v1.62.0 payroll: the run-centred workspace; the previous screen stays as "Classic pay sheets"
          { path: 'pay-roll', loadComponent: () => import('./payroll-plus/payroll-runs.component').then(m => m.PayrollRunsComponent) },
          { path: 'payroll-run/:id', loadComponent: () => import('./payroll-plus/payroll-run.component').then(m => m.PayrollRunComponent) },
          moved('pay-roll-classic', '/main-sidebar/salary-options/pay-roll'),   // v1.62.10 (item 173) Classic pay sheets (PayRollComponent) → Payroll runs

          { path: 'pay-structure', loadComponent: () => import('./payroll-plus/z-payrules.component').then(m => m.ZPayRulesComponent) },   // v1.79.8 (#209) Payroll rules in the new interface
          { path: 'pay-structure-classic', component: PayStructureComponent },
          { path: 'salary-structure', loadComponent: () => import('./payroll-plus/z-templates.component').then(m => m.ZTemplatesComponent) },   // v1.79.9 (#208) Salary templates in the new look
          { path: 'salary-structure-classic', component: SalaryStructureComponent },
          {
            path: 'payroll-details/:id',
            component: PayrollDetailsComponent
          },

          { path: 'payroll-approval-level', loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'payslip' } },   // v1.62.10 (item 174) new design (was PayrollAppovalLevelComponent)   // v1.15.1 (was payroll-appoval-level)
          { path: 'payroll-appoval-level', redirectTo: 'payroll-approval-level', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks

          // v1.62.0 payroll: approvals grouped by run; the previous list stays as "Show as one list"
          { path: 'payslip-approval', loadComponent: () => import('./payroll-plus/payslip-approvals.component').then(m => m.PayslipApprovalsComponent) },
          moved('payslip-approval-list', '/main-sidebar/salary-options/payslip-approval'),   // v1.62.10 (item 173) "Show as one list" (PayslipApprovalComponent) → Payslip approvals
          {
            path: 'wps',
            component: WpsComponent,
          },
          { path: 'payroll-controls', loadComponent: () => import('./payroll-plus/payroll-controls.component').then(m => m.PayrollControlsComponent) },   // v1.18.0
          { path: 'provisions', loadComponent: () => import('./payroll-plus/pp-v149.component').then(m => m.ProvisionsComponent) },   // v1.49.0
          { path: 'loans', loadComponent: () => import('./payroll-plus/pp-v149.component').then(m => m.LoansComponent) },
          { path: 'what-if', loadComponent: () => import('./payroll-plus/pp-v150.component').then(m => m.WhatIfComponent) },   // v1.50.0
          { path: 'cost-allocation', loadComponent: () => import('./payroll-plus/pp-v150.component').then(m => m.CostAllocationComponent) },
          { path: 'pay-calendars', loadComponent: () => import('./payroll-plus/pp-v155.component').then(m => m.PayCalendarsComponent) },   // v1.55.0
          { path: 'off-cycle', loadComponent: () => import('./payroll-plus/pp-v155.component').then(m => m.OffCycleComponent) },
          { path: 'arrears', loadComponent: () => import('./payroll-plus/pp-v155.component').then(m => m.ArrearsComponent) },
          { path: 'statutory-schemes', loadComponent: () => import('./payroll-plus/statutory-schemes.component').then(m => m.StatutorySchemesComponent) },   // v1.31.0
          { path: 'legal-rates', loadComponent: () => import('./payroll-plus/legal-rates.component').then(m => m.LegalRatesComponent) },   // v1.59.0
          { path: 'branch-pension-schemes', loadComponent: () => import('./payroll-plus/branch-schemes.component').then(m => m.BranchSchemesComponent) },   // v1.62.11 (item 229)
          { path: 'eos-settings', loadComponent: () => import('./leavers/eos-settings.component').then(m => m.EosSettingsComponent) },   // v1.62.11 (EOS settings)
          { path: 'loan-settings', loadComponent: () => import('./payroll-plus/loan-settings.component').then(m => m.LoanSettingsComponent) },   // v1.67.11 (loans)
          { path: 'payroll-categories', loadComponent: () => import('./categories/z-categories.component').then(m => m.ZCategoriesComponent), data: { kind: 'payroll' } },   // v1.73.7
          { path: 'payroll-health', loadComponent: () => import('./categories/payroll-health.component').then(m => m.PayrollHealthComponent) },   // v1.73.7
          { path: 'accrue-pay-later', loadComponent: () => import('./payroll-plus/accrue-pay-later.component').then(m => m.AccruePayLaterComponent) },   // v1.62.7 (item 18)
          { path: 'monthly-inputs', loadComponent: () => import('./payroll-plus/monthly-inputs.component').then(m => m.MonthlyInputsComponent) },   // v1.62.11 (item 18b)
          { path: 'bank-files', loadComponent: () => import('./payroll-plus/bank-files.component').then(m => m.BankFilesComponent) },   // v1.62.11 (item 227)
          { path: 'run-payments', loadComponent: () => import('./payroll-plus/run-payments.component').then(m => m.RunPaymentsComponent) },   // v1.62.11 (item 227)
          { path: 'payment-layouts', loadComponent: () => import('./payroll-plus/payment-layouts.component').then(m => m.PaymentLayoutsComponent) },   // v1.62.11 (item 227)
          ...['holds', 'locks', 'revise', 'rehire', 'import', 'settings'].map(tab => ({ path: 'payctl-' + tab, data: { tab },   // v1.62.11 (items 228, 231)
            loadComponent: () => import('./payctl62/payctl.component').then(m => m.PayctlComponent) })),
          ...[['recoveries', 'recoveries'], ['recoveries-import', 'rec-import'], ['pay-splits', 'splits'], ['pay-splits-import', 'split-import']].map(([path, tab]) => ({ path, data: { tab },   // v1.63.0 (items 27, 28)
            loadComponent: () => import('./pay163/pay163.component').then(m => m.Pay163Component) })),
          { path: 'accounting', loadComponent: () => import('./payroll-plus/accounting.component').then(m => m.AccountingComponent) },   // v1.35.0 accounting integration
          { path: 'payroll-extras', loadComponent: () => import('./hr168/payroll-extras.component').then(m => m.PayrollExtrasComponent) },   // v1.68.0 commission, retention bonus, service charge, ILOE, Emiratisation …

          {
            path: 'advance-salary-approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'advance' },   // v1.62.10 (item 174) new design (was AdvanceSalaryApprovalLevelComponent)
          },
          {
            path: 'advance-salary-request',   // v1.15.1: was registered twice
            component: AdvanceSalaryRequestComponent,
          },
          {
            path: 'advance-salary-approvals',
            component: AdvanceSalaryApprovalsComponent,
          },
          {
            path: 'advance-salary-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'advance' },   // v1.62.10 (item 174) new design (was AdvanceSalaryEscalationComponent)
          },

        ]

      },


      {
        path: 'loan-sidebar',
        component: LoanSidebarComponent,
        children: [
          {
            path: 'loan-type',
            component: LoanTypeComponent,
          },
          {
            path: 'loan-application',
            component: LoanApplicationComponent,
          },
          {
            path: 'loan-repayment',
            component: LoanRepaymentComponent,
          },
          { path: 'loan-approval-level', loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'loan' } },   // v1.62.10 (item 174) new design (was LoanApprovelLevelComponent)   // v1.15.1 (was loan-approvel-level)
          { path: 'loan-approvel-level', redirectTo: 'loan-approval-level', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks

          {
            path: 'loan-approval',
            component: LoanApprovalComponent,
          },

          {
            path: 'loan-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'loan' },   // v1.62.10 (item 174) new design (was LoanEscalationComponent)
          },


        ]

      },


      {
        path: 'asset-options',
        component: AssetOptionsComponent,
        children: [
          // v1.15.1: the asset register and allocations are in Assets (asset-plus, same OrganisationManager tables);
          // asset types, asset requests, their approvals, levels and escalation stay here (no new screen for them).
          moved('', '/main-sidebar/asset-plus'),
          moved('asset-master', '/main-sidebar/asset-plus/register'),
          moved('asset-allocation', '/main-sidebar/asset-plus/allocations'),
          { path: 'asset-approvel-level', redirectTo: 'asset-approval-level', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks

          {
            path: 'asset-type',
            component: AssetTypesComponent,
          },

          {
            path: 'asset-request',
            component: AssetRequestComponent,
          },
          { path: 'asset-approval-level', loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'asset' } },   // v1.62.10 (item 174) new design (was AssetApprovelLevelComponent)   // v1.15.1 (was asset-approvel-level)
          {
            path: 'asset-approval',
            component: AssetApprovalComponent,
          },
          {
            path: 'asset-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'asset' },   // v1.62.10 (item 174) new design (was AssetEscalationComponent)
          },


        ]

      },

      {
        path: 'attendance-sidebar',
        component: AttendanceSidebarComponent,
        children: [
          // v1.15.1: the attendance app is Attendance (attendance-plus); the screens below have no new equivalent yet and stay
          moved('', '/main-sidebar/attendance-plus'),
          // v1.62.0 people: the old daily screens are retired – their addresses open the Attendance screens that do the same job
          moved('attendance-marking', '/main-sidebar/attendance-plus/punches'),
          { path: 'attendace-marking', redirectTo: 'attendance-marking', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
          // v1.15.1: two older copies of other screens of this module
          { path: 'attendance-punching', redirectTo: 'employee-face-register', pathMatch: 'full' },        // same face / barcode registration
          { path: 'employee-punching-details', redirectTo: 'employee-punching-list', pathMatch: 'full' },  // same attendance rows, without filters

          moved('employee-early-going', '/main-sidebar/attendance-plus/days'),   // v1.62.0 people (Daily attendance › Early out filter)
          {
            path: 'employee-recheck',
            loadComponent: () => import('./time62/recheck.component').then(m => m.T62RecheckComponent),   // v1.62.10 (item 171) new design (was EmployeeRecheckComponent)
          },

          moved('employee-punching-list', '/main-sidebar/attendance-plus/punches'),   // v1.62.0 people

          { path: 'geofence', component: CrudPageComponent, data: { config: GEOFENCE_PAGE } },   // v1.62.0 people: site list with radius
          { path: 'punch-map', loadComponent: () => import('./hr169/punch-map.component').then(m => m.PunchMapComponent) },   // v1.69.0 geofences and the punches of a day on a map

          {
            path: 'employee-face-register',
            loadComponent: () => import('./time62/face-register.component').then(m => m.T62FaceRegisterComponent),   // v1.62.10 (item 171) new design (was EmployeeFaceRegisterComponent)
          },

          moved('manual-entry', '/main-sidebar/attendance-plus/punches'),   // v1.62.0 people (Punches › add punch, Corrections)


          {
            path: 'attendance-policy',
            component: AttendancePolicyComponent,
          },

          { path: 'attendance-attendance-request', component: CrudPageComponent, data: { config: LATE_EARLY_PAGE } },   // v1.62.0 people

          {
            path: 'latein-earlyout-approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'latein' },   // v1.62.10 (item 174) new design (was LateinEarlyoutApprovalLevelComponent)
          },

          { path: 'latein-earlyout-approvals', component: CrudPageComponent, data: { config: LATE_EARLY_APPROVALS_PAGE } },   // v1.62.0 people

          moved('employee-full-attendance', '/main-sidebar/attendance-plus/days'),   // v1.62.0 people

          moved('attendance-validation-policy', '/main-sidebar/attendance-plus/rules'),   // v1.62.0 people: GPS / geofence / selfie / IP are in Attendance rules

          {
            path: 'late-come-policy',
            component: LateComePolicyComponent
          },

          {
            path: 'early-exit-policy',
            component: EarlyExitPolicyComponent
          },



        ]

      },

      {
        path: 'general-sidebar',
        component: GeneralSidebarComponent,
        children: [

          {
            path: 'announcement-master', component: CrudPageComponent, data: { config: ANNOUNCEMENT_PAGE }   // v1.62.0 people register
          },
          moved('announcement-edit', '/main-sidebar/general-sidebar/announcement-master'),   // v1.62.10 (item 172) old edit page (AnnouncementMasterComponent) → the register; Edit opens the shared form there

          {
            path: 'document-request-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'document' }   // v1.62.10 (item 174) new design (was DocumentRequestLevelComponent)
          },

          {

            path: 'document-request-type',
            component: DocumentRequestTypeComponent

          },

          {
            path: 'document-request', component: CrudPageComponent, data: { config: DOCUMENT_REQUEST_PAGE }   // v1.62.0 people register
          },

          {
            path: 'document-request-approval', component: CrudPageComponent, data: { config: DOCUMENT_APPROVALS62_PAGE }   // v1.62.0 people
          },

          {
            path: 'general-request', component: CrudPageComponent, data: { config: GENERAL_REQUEST_PAGE },   // v1.62.0 people register
          },
          {
            path: 'general-request-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'general' },   // v1.62.10 (item 174) new design (was GeneralRequestEscalationComponent)
          },

          {
            path: 'request-type',
            component: RequestTypeComponent,
          },
          {
            path: 'approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'general' },   // v1.62.10 (item 174) new design (was ApprovalLevelComponent)
          },
          {
            path: 'approvals', component: CrudPageComponent, data: { config: GENERAL_APPROVALS62_PAGE },   // v1.62.0 people: one row per request
          },





        ]

      },

      {
        path: 'air-ticket-options',
        component: AirTicketOptionsComponent,
        children: [

          {
            path: 'air-ticket-policy',
            component: AirTicketPolicyComponent,
          },


          {
            path: 'airticket-allocation',
            component: AirticketAllocationComponent,
          },


          {
            path: 'airticket-request',
            component: AirticketRequestComponent,
          },
          {
            path: 'airticket-rule',
            component: AirticketRuleComponent,
          },
          { path: 'air-ticket-rules', loadComponent: () => import('./air-ticket-ui/at-rules.component').then(m => m.AtRulesComponent) },   // v1.66.0 (items 118–123) air ticket rules

          {
            path: 'airticket-approval-level',
            loadComponent: () => import('./approvals62/ap62-levels.component').then(m => m.Ap62LevelsComponent), data: { kind: 'airticket' },   // v1.62.10 (item 174) new design (was AirticketApprovalLevelComponent)
          },

          {
            path: 'airticket-approvals',
            component: AirticketApprovalsComponent,
          },

          {
            path: 'airticket-escalation',
            loadComponent: () => import('./approvals62/ap62-escalation.component').then(m => m.Ap62EscalationComponent), data: { kind: 'airticket' },   // v1.62.10 (item 174) new design (was AirticketEscalationComponent)
          },


        ]

      },



      {
        path: 'project-options',
        component: ProjectOptionsComponent,
        children: [

          {
            path: 'project-master',
            component: ProjectMasterComponent,
          },
          {
            path: 'project-stages',
            component: ProjectStagesComponent,
          },


          {
            path: 'project-tasks',
            component: ProjectTasksComponent,
          },

          {
            path: 'project-timesheet',
            component: ProjectTimesheetComponent,
          },
          ...PROJECT_CONTROL_CHILDREN,   // v1.11.0


        ]

      },

      {
        path: 'shift-options',
        component: ShiftOptionsComponent,
        children: [
          // v1.15.1: shifts are kept in Shift Planner → Shift master (same calendars.Shift table, plus the shift rules)
          moved('', '/main-sidebar/shift-planner'),
          moved('shifts', '/main-sidebar/shift-planner/shifts'),

          // v1.62.1 (tester 30-10 item 199): shift patterns, employee shifts and shift override are Shift planner pages now
          moved('shift-pattern', '/main-sidebar/shift-planner/patterns'),
          moved('shift-employee', '/main-sidebar/shift-planner/employee-shifts'),
          moved('shift-override', '/main-sidebar/shift-planner/override'),

          { path: 'employee-overtime', component: CrudPageComponent, data: { config: OVERTIME_PAGE } },   // v1.62.0 people: overtime register with approval

          {
            path: 'overtime-policy',
            component: OvertimePolicyComponent,
          },

          {
            path: 'overtime-rule',
            component: OvertimeRuleComponent,
          },



        ]

      },

      {
        path: 'report-options',
        component: ReportOptionsComponent,
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'home' },   // v1.62.0 reports: the report home
          { path: 'home', loadComponent: () => import('./report-options/z-report-home.component').then(m => m.ZReportHomeComponent) },   // v1.62.0 reports
          { path: 'home/:suite', loadComponent: () => import('./report-options/z-report-home.component').then(m => m.ZReportHomeComponent) },   // v1.105.4 the Reports home of every app
          { path: 'r/:key', loadComponent: () => import('./z-report/z-report.component').then(m => m.ZReportComponent) },   // v1.8.0 report centre
          { path: 'employee-leave-statement', component: LeaveStatementComponent },   // v1.69.0 one employee's leave statement
          { path: 'scheduled', loadComponent: () => import('./shared-ui/z-admin-pages.component').then(m => m.ZScheduledReportsComponent) },   // v1.52.0
          { path: 'builder', loadComponent: () => import('./shared-ui/z-insights.component').then(m => m.ZReportBuilderComponent) },   // v1.53.0
          { path: 'dashboards', loadComponent: () => import('./shared-ui/z-insights.component').then(m => m.ZDashboardsComponent) },
          { path: 'dashboards/:suite', loadComponent: () => import('./shared-ui/z-insights.component').then(m => m.ZDashboardsComponent) },   // v1.105.4 an app's dashboards (its Reports menu)
          { path: 'rec/:label/:id', loadComponent: () => import('./z-report/z-record-view.component').then(m => m.ZRecordViewComponent) },   // v1.8.1 drill-down to the record

          // v1.62.10 (item 179): the 11 old report pages (URL only) open their report in the report centre
          moved('report-generate', '/main-sidebar/report-options/builder'),   // was ReportGenerateComponent
          moved('document-report', '/main-sidebar/report-options/r/documents'),   // was DocumentReportComponent
          moved('general-request-report', '/main-sidebar/report-options/r/general-requests'),   // was GeneralRequestReportComponent
          moved('department-report', '/main-sidebar/report-options/r/employees'),   // was DepartmentReportComponent (group by department there)
          moved('designation-report', '/main-sidebar/report-options/r/employees'),   // was DesignationReportComponent (group by designation there)
          moved('leave-report', '/main-sidebar/report-options/r/leave'),   // was LeaveReportComponent
          moved('leave-approvals-report', '/main-sidebar/report-options/r/leave-approvals'),   // was LeaveApprovalsReportComponent
          moved('leave-balance-report', '/main-sidebar/report-options/r/leave-balance'),   // was LeaveBalanceReportComponent
          moved('employee-attendance', '/main-sidebar/report-options/r/attendance'),   // was EmployeeAttendanceComponent
          moved('asset-report', '/main-sidebar/report-options/r/asset-register'),   // was AssetReportComponent
          moved('asset-transaction-report', '/main-sidebar/report-options/r/asset-transactions'),   // was AssetTransactionReportComponent



        ]

      },

      // v1.70.1: the old Document library moved into the Document Center (its folders are under General)
      { path: 'document-folders', redirectTo: '/main-sidebar/documents', pathMatch: 'prefix' },


      // v1.17.0: the old Company dashboard address (also where the login lands) opens Home on the view of the user's role
      { path: 'dashboard-contents', redirectTo: '/main-sidebar/home', pathMatch: 'full' },
      { path: 'attendace-marking', redirectTo: 'attendance-sidebar/attendance-marking', pathMatch: 'full' },   // v1.15.1 one registration


      moved('fiscal-year', '/main-sidebar/settings/home'),   // v1.62.10 (item 179) the old fiscal-year page was an empty heading → Settings home

      { path: 'automation', component: SettingsComponent, loadChildren: () => import('./zeo-flow/zeo-flow.routes').then(m => m.FLOW_ROUTES) },   // v1.29.0 workflow automation (Settings shell = sub-sidebar with the Automation menu)
      { path: '_reload', children: [] },   // v1.28.1: blank stop used to re-open the current page after a company / branch change
      { path: 'no-access', loadComponent: () => import('./not-found/no-access.component').then(m => m.NoAccessComponent) },   // v1.62.0 (menu-rights.guard.ts)
      // v1.15.1: unknown addresses under /main-sidebar/ show "Page not found" inside the app (menu stays)
      { path: '**', loadComponent: () => import('./not-found/not-found.component').then(m => m.NotFoundComponent) },
    ]
  },
  {
    path: 'sub-navigation',
    component: SubNavigationComponent
  },

  {
    path: 'employee-dashboard',
    component: EmployeeDashboardComponent, canActivate: [AuthGuard],   // v1.13.0: the portal needs a login
    children: [
      // v1.62.10 (item 179): the old portal's sub-pages (URL only) open their Self service page; the portal itself
      // (/employee-dashboard?tab=…) stays – Claims and My air ticket still open its advance / loan / air ticket requests
      moved('employee-section', '/main-sidebar/self-service/home'),   // was EmployeeSctionComponent
      { path: 'employee-sction', redirectTo: 'employee-section', pathMatch: 'full' },   // v1.15.1 old spelling kept for bookmarks
      moved('employee-approvals', '/main-sidebar/automation/approvals'),   // was EmployeeApprovalsComponent
      moved('employee-leave', '/main-sidebar/self-service/leave'),   // was EmployeeLeaveComponent
      moved('emp-attendance', '/main-sidebar/attendance-plus/my-attendance'),   // was EmpAttendanceComponent
      moved('emp-asset-request', '/main-sidebar/asset-plus/my-assets'),   // was EmpAssetRequestComponent
      moved('emp-loan', '/main-sidebar/my-loans'),   // was EmpLoanComponent
    ]
  },

  {
    path: 'branch-creation',
    component: BranchCreationComponent
  },
  // v1.15.1: every other address → "Page not found" (was a redirect to /main-content, which does not exist → blank page)
  { path: '**', loadComponent: () => import('./not-found/not-found.component').then(m => m.NotFoundComponent) },
  // { path: '', redirectTo: '/login', pathMatch: 'full' },
  // { path: 'login', component: LoginComponent },
  // { path: 'dashboard', component: DashboardComponent },


  //   { path: '', redirectTo: '/login', pathMatch: 'full' },
  //   { path: 'login', component: LoginComponent },

  //  {
  //    path: 'main-sidebar', 
  //    component: MainSidebarComponent,
  //    children: [
  //      { path: 'sub-sidebar', component: SubSidebarComponent },

  //    ],
  //  },
  //  { path: 'sub-sidebar/:subNavId', component: SubNavigationComponent },

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
