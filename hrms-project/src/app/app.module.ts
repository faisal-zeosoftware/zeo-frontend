import { ZFormulaAskComponent } from './payroll-plus/z-formula-ask.component';   // v1.80.1 (#211)
import { ZEmpSalaryFieldsComponent } from './org-structure/z-emp-salary-fields.component';
import { ZOrgFiltersComponent } from './shared-ui/z-org-filters.component';
import { ZImpBannerComponent } from './shared-ui/z-admin-pages.component';   // v1.52.0 viewing as another user
import { ZCloudBannerComponent } from './zeo-cloud/z-cloud-banner.component';
import { NO_ERRORS_SCHEMA, NgModule  } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';


import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { FormsModule   } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import { LoginComponent } from './login/login.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ReactiveFormsModule } from '@angular/forms';
import { FormGroup } from '@angular/forms';
import { MainSidebarComponent } from './main-sidebar/main-sidebar.component';
import { SubSidebarComponent } from './sub-sidebar/sub-sidebar.component';
import { SubNavigationComponent } from './sub-navigation/sub-navigation.component';
import {MatDatepickerModule} from '@angular/material/datepicker';


import {MatIconModule} from '@angular/material/icon';
import {MatSidenavModule} from '@angular/material/sidenav';
import {MatExpansionModule} from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { ClickOutsideDirective } from './click-outside.directive';
import { ActiveHighlightDirective } from './active-highlight.directive';
import { CompanySelectionComponent } from './company-selection/company-selection.component';
import {MatTabsModule} from '@angular/material/tabs';
import { HttpClientModule } from '@angular/common/http';
import { CompanyRegistrationService } from './company-registration.service';
import { BranchCreationComponent } from './branch-creation/branch-creation.component';
import { SettingsComponent } from './settings/settings.component';
import { ToastrModule } from 'ngx-toastr';
import { AuthGuard } from './auth.guard';
import { AuthenticationService } from './login/authentication.service';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ZJobInterceptor } from './shared-ui/z-job.interceptor';
import { ZLegacyUploadInterceptor } from './shared-ui/z-legacy-upload.interceptor';   // v1.105.2
import { ZImportCheckComponent } from './shared-ui/z-import-check';
import { ErrorHandler } from '@angular/core';
import { ZStaleBuildHandler } from './shared-ui/z-stale-build.handler';   // v1.32.1: reload once after a deploy
import { ZBusyInterceptor } from './shared-ui/z-busy.interceptor';   // v1.28.1
import { ZHttpErrorInterceptor } from './shared-ui/z-http-error.interceptor';   // v1.28.1
import { ZLocationInterceptor } from './shared-ui/z-location.service';   // v1.30.0
import { ZBranchProfileComponent, ZCompanyProfileComponent } from './shared-ui/z-profile-extras.component';   // v1.31.0
import { AuthInterceptor } from './auth-interceptor.service';
import { CompanyMasterComponent } from './company-master/company-master.component';
import {MatDialogModule} from '@angular/material/dialog';
import { BranchMasterComponent } from './branch-master/branch-master.component';
import { CompanyEditComponent } from './company-edit/company-edit.component';
import { DepartmentMasterComponent } from './department-master/department-master.component';
import { DepartmentCreationComponent } from './department-creation/department-creation.component';
import { DesignationMasterComponent } from './designation-master/designation-master.component';
import { DesignationCreationComponent } from './designation-creation/designation-creation.component';
import { CatogaryMasterComponent } from './catogary-master/catogary-master.component';
import { CatogaryCrationComponent } from './catogary-cration/catogary-cration.component';
import { UserMasterComponent } from './user-master/user-master.component';
import { UserCreationComponent } from './user-creation/user-creation.component';
import { EmployeeMasterComponent } from './employee-master/employee-master.component';
import { EmployeeDetailsComponent } from './employee-details/employee-details.component';
import { CreateEmployeeComponent } from './create-employee/create-employee.component';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatRadioModule} from '@angular/material/radio';
import { EmployeeEditComponent } from './employee-edit/employee-edit.component';
import { CatogaryEditComponent } from './catogary-edit/catogary-edit.component';
import { EmployeeFamilyComponent } from './employee-family/employee-family.component';
import { SuccesModalComponent } from './succes-modal/succes-modal.component';
import { MatNativeDateModule } from '@angular/material/core';
import { DepartmentEditComponent } from './department-edit/department-edit.component';
import { DesignationEditComponent } from './designation-edit/designation-edit.component';
import { BranchEditComponent } from './branch-edit/branch-edit.component';
import { UserEditComponent } from './user-edit/user-edit.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { CompanyDetailsComponent } from './company-details/company-details.component';

import { MatSelectModule } from '@angular/material/select';
import { UserGroupingMasterComponent } from './user-grouping-master/user-grouping-master.component';
import { NgSlimScrollModule } from 'ngx-slimscroll';
import {MatTableModule} from '@angular/material/table';
import { UserRoleGroupingCreateComponent } from './user-role-grouping-create/user-role-grouping-create.component';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatTreeModule} from '@angular/material/tree';
import { MainDashboardComponent } from './main-dashboard/main-dashboard.component';
import { PermissionDirective } from './catogary-master/permission.directive';
import { UserGroupingEditComponent } from './user-grouping-edit/user-grouping-edit.component';
import { StateMasterComponent } from './state-master/state-master.component';
import { DocumentTypeMasterComponent } from './document-type-master/document-type-master.component';
 
import { NotificationServiceService } from './notification-service.service';

import { DocumentExpiredComponent } from './document-expired/document-expired.component';
import { DocumentEditComponent } from './document-edit/document-edit.component';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import { SchemaSelectionComponent } from './schema-selection/schema-selection.component';
import { ZCloudDatabasesComponent } from './zeo-cloud/databases.component';   // v1.106.16 Create database on Choose a company
import {MatMenuModule} from '@angular/material/menu';
import { SchemaCreationComponent } from './schema-creation/schema-creation.component';

import { PermissionAssignedComponent } from './permission-assigned/permission-assigned.component';
import { LocationMasterComponent } from './location-master/location-master.component';
import { EmployeeUploadedDetailsComponent } from './employee-uploaded-details/employee-uploaded-details.component';
import { EmployeeSchemaSelectionComponent } from './employee-schema-selection/employee-schema-selection.component';
import { EmployeeCreateLanguageComponent } from './employee-create-language/employee-create-language.component';
import { GeneralRequestComponent } from './general-request/general-request.component';
import { RequestTypeComponent } from './request-type/request-type.component';
import { DocumentNumberingComponent } from './document-numbering/document-numbering.component';
import { BranchChooseComponent } from './branch-choose/branch-choose.component';
import { WeelcalendarComponent } from './weelcalendar/weelcalendar.component';
import { EmployeeSctionComponent } from './employee-sction/employee-sction.component';
import { AssignWeekcalendarComponent } from './assign-weekcalendar/assign-weekcalendar.component';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { EmployeeDashboardComponent } from './employee-dashboard/employee-dashboard.component';
import { EssDashboardComponent } from './hr-modules/dashboards/ess-dashboard.component';
import { ZListDirective } from './shared-ui/z-list.directive';
import { ZMultiAllDirective } from './shared-ui/z-multi-all.directive';   // v1.73.20 Select all / Unselect all in every multi-choice list
import { ZImportButtonComponent } from './shared-ui/z-import-button.component';   // v1.67.17
import { ZAskComponent } from './shared-ui/z-ask.component';
import { ZAppLauncherComponent } from './shared-ui/z-app-launcher.component';   // v1.20.0
import { ZPaletteComponent } from './shared-ui/z-palette.component';   // v1.47.0
import { ZTopbarToolsComponent } from './shared-ui/z-topbar-tools.component';
import { ZWhatsNewComponent } from './shared-ui/z-whats-new.component';
import { ZAppWizardComponent } from './shared-ui/z-app-wizard.component';   // v1.102.0 the setup wizard of the app opened
import { ZTourComponent } from './shared-ui/z-tour.component';
import { ZOrgPickDirective } from './shared-ui/z-org-pick.directive';
import { ZModuleMenuComponent, ZAppTitleComponent } from './shared-ui/z-module-menu.component';
import { ZDashDesignerComponent, ZDashOverviewComponent } from './shared-ui/z-dash.component';
import { ZFieldDesignerComponent } from './shared-ui/z-field-designer.component';
import { ZFieldInputComponent } from './shared-ui/z-field-input.component';
import { ZEmpFieldsComponent } from './shared-ui/z-emp-fields.component';
import { ZEmpPickComponent } from './shared-ui/z-emp-pick.component';   // v1.40.1
import { COUNTRY_PACK_UI } from './shared-ui/country-pack.service';   // v1.14.0 country packs
import { ZJobProgressComponent } from './shared-ui/z-job-progress.component';   // v1.62.1
import { I18N_UI, I18nInterceptor, I18nService, startI18n } from './shared-ui/i18n.service';   // v1.15.0 language packs
import { ZQuickSourceInterceptor, zqcHookFetch } from './shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
zqcHookFetch();
import { startA11y } from './shared-ui/z-a11y';   // v1.106.13 (QA 2/16) a name for every field and icon button
startA11y();
import { ZTranslateComponent } from './shared-ui/z-translate.component';   // v1.15.0 translated master data (Translate button)
import { ZEmpOrgFieldsComponent } from './org-structure/z-emp-org-fields.component';   // v1.12.0 organisation fields
import { ZIfOrgDirective } from './org-structure/z-if-org.directive';                     // v1.12.0
import { EMPLOYEE_PROFILE_COMPONENTS } from './employee-profile/employee-profile.components';   // v1.13.0 employee master tabs / fields
import { ZRecordService } from './shared-ui/z-record.service';
import { ZRecordServiceToken } from './shared-ui/z-list.service';
import { ZListRecorderInterceptor } from './shared-ui/z-list.service';
import { FormSettingsService } from './shared-ui/form-settings.service';
import { APP_INITIALIZER, ApplicationRef, EnvironmentInjector, NgZone } from '@angular/core';
import { setZFormHost } from './shared-ui/z-form.component';   // v1.62.1
import { startDateInputs } from './shared-ui/z-date-input';   // v1.62.0 ui

/** Load the company's form designer settings before the first screen opens (max 3 s). */
export function loadFormSettings(fs: FormSettingsService) {
  return () => Promise.race([fs.pull(), new Promise(r => setTimeout(r, 3000))]);
}
import { HolidayCalendarComponent } from './holiday-calendar/holiday-calendar.component';
import { AssignweekCalendarDaysComponent } from './assignweek-calendar-days/assignweek-calendar-days.component';
import { AssignHolidayCalendarComponent } from './assign-holiday-calendar/assign-holiday-calendar.component';
import { LeaveOptionsComponent } from './leave-options/leave-options.component';
import { LeaveTypeComponent } from './leave-type/leave-type.component';
import { LeaveMasterComponent } from './leave-master/leave-master.component';
import { GeneralRequestReportComponent } from './general-request-report/general-request-report.component';
import { DepartmentReportComponent } from './department-report/department-report.component';
import { DesignationReportComponent } from './designation-report/designation-report.component';
import { DocumentReportComponent } from './document-report/document-report.component';
import { MatSortModule } from '@angular/material/sort';
import { DatePipe, DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { MAT_DATE_LOCALE } from '@angular/material/core';   // v1.19.0
import { ReportGenerateComponent } from './report-generate/report-generate.component';
import { EmployeeAddMoreFieldComponent } from './employee-add-more-field/employee-add-more-field.component';
import { UesrEmployeeComponent } from './uesr-employee/uesr-employee.component';
import { DocumentDialogComponent } from './document-report/document-dialog/document-dialog.component';
import { ReportDialogComponent } from './report-generate/report-dialog/report-dialog.component';
import { GeneralDialogComponent } from './general-request-report/general-dialog/general-dialog.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { FromDesignerComponent } from './from-designer/from-designer.component';
import { ApprovalLevelComponent } from './approval-level/approval-level.component';
import { ApprovalsComponent } from './approvals/approvals.component';
import { AttendaceMarkingComponent } from './attendace-marking/attendace-marking.component';
import { CompensatoryLeaveComponent } from './compensatory-leave/compensatory-leave.component';
import { EmployeeLeaveComponent } from './employee-leave/employee-leave.component';
import { LeaveApprovalsComponent } from './leave-approvals/leave-approvals.component';
import { LeaveApprovalLevelComponent } from './leave-approval-level/leave-approval-level.component';
import { LeaveRequestComponent } from './leave-request/leave-request.component';
import { LeaveTemplateComponent } from './leave-template/leave-template.component';
import { EmailTemplateEditComponent } from './email-template-edit/email-template-edit.component';
import { EmailTemplateComponent } from './email-template/email-template.component';
import { CompanyPolicyComponent } from './company-policy/company-policy.component';
import { LeaveReportComponent } from './leave-report/leave-report.component';
import { LeaveDialogComponent } from './leave-report/leave-dialog/leave-dialog.component';
import { EmployeeApprovalsComponent } from './employee-approvals/employee-approvals.component';
import { DashboardContentsComponent } from './dashboard-contents/dashboard-contents.component';
import { MatStepperModule } from '@angular/material/stepper';  
import { ShiftsComponent } from './shifts/shifts.component';
import { PayRollComponent } from './pay-roll/pay-roll.component';
import { SalaryComponent } from './salary/salary.component';
import { CreateLeavetypeComponent } from './create-leavetype/create-leavetype.component';
import { PayrollDetailsComponent } from './payroll-details/payroll-details.component';
import { NotificationSettingsComponent } from './notification-settings/notification-settings.component';
import { SalaryOptionsComponent } from './salary-options/salary-options.component';
import { LeaveBalanceComponent } from './leave-balance/leave-balance.component';
import { EmailConfigurationComponent } from './email-configuration/email-configuration.component';
import { ZCompanyEmailComponent } from './shared-ui/z-company-email.component';   // v1.79.5
import { ImmediateRejectionComponent } from './immediate-rejection/immediate-rejection.component';
import { LeaveApprovalsReportComponent } from './leave-approvals-report/leave-approvals-report.component';
import { EmployeeLeaveRejoinComponent } from './employee-leave-rejoin/employee-leave-rejoin.component';
import { DocExpEmailtemplateComponent } from './doc-exp-emailtemplate/doc-exp-emailtemplate.component';
import { LeaveAccruvalComponent } from './leave-accruval/leave-accruval.component';
import { EmployeeOvertimeComponent } from './employee-overtime/employee-overtime.component';
import { EmployeeAttendanceComponent } from './employee-attendance/employee-attendance.component';
import { LoanSidebarComponent } from './loan-sidebar/loan-sidebar.component';
import { LoanTypeComponent } from './loan-type/loan-type.component';
import { LoanApplicationComponent } from './loan-application/loan-application.component';
import { LoanRepaymentComponent } from './loan-repayment/loan-repayment.component';
import { LoanApprovelLevelComponent } from './loan-approvel-level/loan-approvel-level.component';
import { LoanApprovalComponent } from './loan-approval/loan-approval.component';
import { LeaveBalanceReportComponent } from './leave-balance-report/leave-balance-report.component';
import { AnnouncementMasterComponent } from './announcement-master/announcement-master.component';
import { AssetOptionsComponent } from './asset-options/asset-options.component';
import { AssetTypesComponent } from './asset-types/asset-types.component';
import { AssetMasterComponent } from './asset-master/asset-master.component';
import { AssetAllocationComponent } from './asset-allocation/asset-allocation.component';
import { AssetRequestComponent } from './asset-request/asset-request.component';
import { AssetUdfComponent } from './asset-udf/asset-udf.component';
import { PayrollAppovalLevelComponent } from './payroll-appoval-level/payroll-appoval-level.component';
import { PayslipApprovalComponent } from './payslip-approval/payslip-approval.component';
import { WpsComponent } from './wps/wps.component';
import { AssetReportComponent } from './asset-report/asset-report.component';
import { AssetTransactionReportComponent } from './asset-transaction-report/asset-transaction-report.component';
import { AdvanceSalaryRequestComponent } from './advance-salary-request/advance-salary-request.component';
import { DocumentRequestComponent } from './document-request/document-request.component';
import { DocumentRequestLevelComponent } from './document-request-level/document-request-level.component';
import { DocumentRequestApprovalsComponent } from './document-request-approvals/document-request-approvals.component';
import { AirTicketOptionsComponent } from './air-ticket-options/air-ticket-options.component';
import { AirTicketPolicyComponent } from './air-ticket-policy/air-ticket-policy.component';
import { AdvanceSalaryApprovalLevelComponent } from './advance-salary-approval-level/advance-salary-approval-level.component';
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
import { ProjectMasterComponent } from './project-master/project-master.component';
import { ProjectStagesComponent } from './project-stages/project-stages.component';
import { ProjectTasksComponent } from './project-tasks/project-tasks.component';
import { ProjectTimesheetComponent } from './project-timesheet/project-timesheet.component';
import { ResignationApprovedListComponent } from './resignation-approved-list/resignation-approved-list.component';
import { EndOfServiceComponent } from './end-of-service/end-of-service.component';
import { GratuityComponent } from './gratuity/gratuity.component';
import { DocumentRequestEmailTemplateComponent } from './document-request-email-template/document-request-email-template.component';
import { DocReqEmailtemplateEditComponent } from './doc-req-emailtemplate-edit/doc-req-emailtemplate-edit.component';
import { AdvanceSalaryEmailtemplateComponent } from './advance-salary-emailtemplate/advance-salary-emailtemplate.component';
import { AdvanceSalaryEmailtemplateEditComponent } from './advance-salary-emailtemplate-edit/advance-salary-emailtemplate-edit.component';
import { LoanEmailTemplateComponent } from './loan-email-template/loan-email-template.component';
import { LoanEmailtemplateEditComponent } from './loan-emailtemplate-edit/loan-emailtemplate-edit.component';
import { AirticketRuleComponent } from './airticket-rule/airticket-rule.component';
import { ShiftOptionsComponent } from './shift-options/shift-options.component';
import { ShiftPatternComponent } from './shift-pattern/shift-pattern.component';
import { ShiftEmployeeComponent } from './shift-employee/shift-employee.component';
import { ShiftOverrideComponent } from './shift-override/shift-override.component';
import { DocumentRequestTypeComponent } from './document-request-type/document-request-type.component';
import { DocumentFoldersComponent } from './document-folders/document-folders.component';
import { DocumentFolderFilesComponent } from './document-folder-files/document-folder-files.component';
import { GeneralRequestEscalationComponent } from './general-request-escalation/general-request-escalation.component';
import { LeaveTemplateEditComponent } from './leave-template-edit/leave-template-edit.component';
import { DocExpEmailtemplateEditComponent } from './doc-exp-emailtemplate-edit/doc-exp-emailtemplate-edit.component';
import { AssetApprovelLevelComponent } from './asset-approvel-level/asset-approvel-level.component';
import { AssetApprovalComponent } from './asset-approval/asset-approval.component';
import { AirticketApprovalLevelComponent } from './airticket-approval-level/airticket-approval-level.component';
import { AirticketApprovalsComponent } from './airticket-approvals/airticket-approvals.component';
import { AssetEmailTemplateComponent } from './asset-email-template/asset-email-template.component';
import { AssetEmailTemplateEditComponent } from './asset-email-template-edit/asset-email-template-edit.component';
import { AirticketEmailTemplateComponent } from './airticket-email-template/airticket-email-template.component';
import { AirticketEmailTemplateEditComponent } from './airticket-email-template-edit/airticket-email-template-edit.component';
import { AdvanceSalaryEscalationComponent } from './advance-salary-escalation/advance-salary-escalation.component';
import { LoanEscalationComponent } from './loan-escalation/loan-escalation.component';
import { AirticketEscalationComponent } from './airticket-escalation/airticket-escalation.component';
import { AssetEscalationComponent } from './asset-escalation/asset-escalation.component';
import { LeaveEscalationComponent } from './leave-escalation/leave-escalation.component';
import { ReportOptionsComponent } from './report-options/report-options.component';
import { OvertimePolicyComponent } from './overtime-policy/overtime-policy.component';
import { AttendanceSidebarComponent } from './attendance-sidebar/attendance-sidebar.component';
import { EmployeeEarlyGoingComponent } from './employee-early-going/employee-early-going.component';
import { EmployeeRecheckComponent } from './employee-recheck/employee-recheck.component';
import { EmployeePunchingListComponent } from './employee-punching-list/employee-punching-list.component';
import { GeofenceComponent } from './geofence/geofence.component';
import { ResignationEmailTemplateComponent } from './resignation-email-template/resignation-email-template.component';
import { ResignationEmailTemplateEditComponent } from './resignation-email-template-edit/resignation-email-template-edit.component';
import { BranchPermissionsComponent } from './branch-permissions/branch-permissions.component';
import { OvertimeRuleComponent } from './overtime-rule/overtime-rule.component';
import { PayStructureComponent } from './pay-structure/pay-structure.component';
import { AttendancePunchingComponent } from './attendance-punching/attendance-punching.component';
import { EmployeeFaceRegisterComponent } from './employee-face-register/employee-face-register.component';
import { ManualEntryComponent } from './manual-entry/manual-entry.component';
import { EmployeePunchingDetailsComponent } from './employee-punching-details/employee-punching-details.component';
import { AttendancePolicyComponent } from './attendance-policy/attendance-policy.component';
import { AttendanceRequestComponent } from './attendance-request/attendance-request.component';
import { LateinEarlyoutApprovalLevelComponent } from './latein-earlyout-approval-level/latein-earlyout-approval-level.component';
import { LateinEarlyoutApprovalsComponent } from './latein-earlyout-approvals/latein-earlyout-approvals.component';
import { LateinEarlyoutEmailTemplateComponent } from './latein-earlyout-email-template/latein-earlyout-email-template.component';
import { LateinEarlyoutEmailTemplateEditComponent } from './latein-earlyout-email-template-edit/latein-earlyout-email-template-edit.component';
import { EmployeeSalaryComponent } from './employee-salary/employee-salary.component';
import { SalaryRegisterComponent } from './employee-salary/salary-register.component';   // v1.62.0 payroll
import { CompensatoryTransactionComponent } from './compensatory-transaction/compensatory-transaction.component';
import { EmployeeFullAttendanceComponent } from './employee-full-attendance/employee-full-attendance.component';
import { FullCalendarModule } from '@fullcalendar/angular';
import { GeneralSidebarComponent } from './general-sidebar/general-sidebar.component';
import { LeavePolicyComponent } from './leave-policy/leave-policy.component';
import { CreateleavepolicymodalComponent } from './createleavepolicymodal/createleavepolicymodal.component';
import { EmployeeUserComponent } from './employee-user/employee-user.component';
import { AttendanceValidationPolicyComponent } from './attendance-validation-policy/attendance-validation-policy.component';
import { LateComePolicyComponent } from './late-come-policy/late-come-policy.component';
import { EarlyExitPolicyComponent } from './early-exit-policy/early-exit-policy.component';
import { SalaryStructureComponent } from './salary-structure/salary-structure.component';
import { LeaveEncashmentComponent } from './leave-encashment/leave-encashment.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    DashboardComponent,
    MainSidebarComponent,
    SubSidebarComponent,
    SubNavigationComponent,
    ClickOutsideDirective,
    ActiveHighlightDirective,
    CompanySelectionComponent,
    BranchCreationComponent,
    SettingsComponent,
    CompanyMasterComponent,
    BranchMasterComponent,
    CompanyEditComponent,
    DepartmentMasterComponent,
    DepartmentCreationComponent,
    DesignationMasterComponent,
    DesignationCreationComponent,
    CatogaryMasterComponent,
    CatogaryCrationComponent,
    UserMasterComponent,
    UserCreationComponent,
    EmployeeMasterComponent,
    EmployeeDetailsComponent,
    CreateEmployeeComponent,
    EmployeeEditComponent,
    CatogaryEditComponent,
    EmployeeFamilyComponent,
    SuccesModalComponent,
    DepartmentEditComponent,
    DesignationEditComponent,
    BranchEditComponent,
    UserEditComponent,
    UserDetailsComponent,
    CompanyDetailsComponent,
    UserGroupingMasterComponent,
    UserRoleGroupingCreateComponent,
    MainDashboardComponent,
    PermissionDirective,
    UserGroupingEditComponent,
    StateMasterComponent,
    DocumentTypeMasterComponent,
    DocumentExpiredComponent,
    DocumentEditComponent,
    SchemaSelectionComponent,
    SchemaCreationComponent,
    PermissionAssignedComponent,
    LocationMasterComponent,
    EmployeeUploadedDetailsComponent,
    EmployeeSchemaSelectionComponent,
    EmployeeCreateLanguageComponent,
    GeneralRequestComponent,
    RequestTypeComponent,
    DocumentNumberingComponent,
    BranchChooseComponent,
    WeelcalendarComponent,
    AssignWeekcalendarComponent,
    EmployeeSctionComponent,
    EmployeeDashboardComponent,
    HolidayCalendarComponent,
    AssignweekCalendarDaysComponent,
    AssignHolidayCalendarComponent,
    LeaveOptionsComponent,
    LeaveTypeComponent,
    LeaveMasterComponent,
    ReportGenerateComponent,
    GeneralRequestReportComponent,
    DepartmentReportComponent,
    DesignationReportComponent,
    DocumentReportComponent,
    EmployeeAddMoreFieldComponent,
    UesrEmployeeComponent,
    DocumentDialogComponent,
    ReportDialogComponent,
    GeneralDialogComponent,
    FromDesignerComponent,
    ApprovalLevelComponent,
    ApprovalsComponent,
    AttendaceMarkingComponent,
    CompensatoryLeaveComponent,
    EmployeeLeaveComponent,
    LeaveApprovalsComponent,
     LeaveApprovalLevelComponent,
     LeaveRequestComponent,
     LeaveTemplateComponent,
     EmailTemplateEditComponent,
     EmailTemplateComponent,
     CompanyPolicyComponent,
     LeaveReportComponent,
     LeaveDialogComponent,
     EmployeeLeaveComponent,
     EmployeeApprovalsComponent,
     DashboardContentsComponent,
     ShiftsComponent,
     PayRollComponent,
     SalaryComponent,
     CreateLeavetypeComponent,
     PayrollDetailsComponent,
     NotificationSettingsComponent,
     SalaryOptionsComponent,
     LeaveBalanceComponent,
     EmailConfigurationComponent,
     ImmediateRejectionComponent,
     LeaveApprovalsReportComponent,
     EmployeeLeaveRejoinComponent,
     DocExpEmailtemplateComponent,
     LeaveAccruvalComponent,
     EmployeeOvertimeComponent,
     EmployeeAttendanceComponent,
     LoanSidebarComponent,
     LoanTypeComponent,
     LoanApplicationComponent,
     LoanRepaymentComponent,
     LoanApprovelLevelComponent,
     LoanApprovalComponent,
     LeaveBalanceReportComponent,
     AnnouncementMasterComponent,
     AssetOptionsComponent,
     AssetTypesComponent,
     AssetMasterComponent,
     AssetAllocationComponent,
     AssetRequestComponent,
     AssetUdfComponent,
     PayrollAppovalLevelComponent,
     PayslipApprovalComponent,
     WpsComponent,
     AssetReportComponent,
     AssetTransactionReportComponent,
     AdvanceSalaryRequestComponent,
     DocumentRequestComponent,
     DocumentRequestLevelComponent,
     DocumentRequestApprovalsComponent,
     AirTicketOptionsComponent,
     AirTicketPolicyComponent,
     AdvanceSalaryApprovalLevelComponent,
     AdvanceSalaryApprovalsComponent,
     AirticketAllocationComponent,
     AirticketRequestComponent,
     EmpAttendanceComponent,
     EmpAssetRequestComponent,
     EmpLoanComponent,
     ResignationApprovalLevelComponent,
     ResignationRequestComponent,
     ResignationApprovalsComponent,
     ProjectOptionsComponent,
     ProjectMasterComponent,
     ProjectStagesComponent,
     ProjectTasksComponent,
     ProjectTimesheetComponent,
     ResignationApprovedListComponent,
     EndOfServiceComponent,
     GratuityComponent,
     DocumentRequestEmailTemplateComponent,
     DocReqEmailtemplateEditComponent,
     AdvanceSalaryEmailtemplateComponent,
     AdvanceSalaryEmailtemplateEditComponent,
     LoanEmailTemplateComponent,
     LoanEmailtemplateEditComponent,
     AirticketRuleComponent,
     ShiftOptionsComponent,
     ShiftPatternComponent,
     ShiftEmployeeComponent,
     ShiftOverrideComponent,
     DocumentRequestTypeComponent,
     DocumentFoldersComponent,
     DocumentFolderFilesComponent,
     GeneralRequestEscalationComponent,
     LeaveTemplateEditComponent,
     DocExpEmailtemplateEditComponent,
     AssetApprovelLevelComponent,
     AssetApprovalComponent,
     AirticketApprovalLevelComponent,
     AirticketApprovalsComponent,
     AssetEmailTemplateComponent,
     AssetEmailTemplateEditComponent,
     AirticketEmailTemplateComponent,
     AirticketEmailTemplateEditComponent,
     AdvanceSalaryEscalationComponent,
     LoanEscalationComponent,
     AirticketEscalationComponent,
     AssetEscalationComponent,
     LeaveEscalationComponent,
     ReportOptionsComponent,
     OvertimePolicyComponent,
     AttendanceSidebarComponent,
     EmployeeEarlyGoingComponent,
     EmployeeRecheckComponent,
     EmployeePunchingListComponent,
     GeofenceComponent,
     ResignationEmailTemplateComponent,
     ResignationEmailTemplateEditComponent,
     BranchPermissionsComponent,
     OvertimeRuleComponent,
     PayStructureComponent,
     AttendancePunchingComponent,
     EmployeeFaceRegisterComponent,
     ManualEntryComponent,
     EmployeePunchingDetailsComponent,
     AttendancePolicyComponent,
     AttendanceRequestComponent,
     LateinEarlyoutApprovalLevelComponent,
     LateinEarlyoutApprovalsComponent,
     LateinEarlyoutEmailTemplateComponent,
     LateinEarlyoutEmailTemplateEditComponent,
     EmployeeSalaryComponent,
     SalaryRegisterComponent,   // v1.62.0 payroll
     CompensatoryTransactionComponent,
     EmployeeFullAttendanceComponent,
     GeneralSidebarComponent,
     LeavePolicyComponent,
     CreateleavepolicymodalComponent,
     EmployeeUserComponent,
     AttendanceValidationPolicyComponent,
     LateComePolicyComponent,
     EarlyExitPolicyComponent,
     SalaryStructureComponent,
     LeaveEncashmentComponent,
     
     


  ],
  imports: [
    ZCloudDatabasesComponent,
    ZFormulaAskComponent,   // v1.80.1 (#211)
    ZCompanyEmailComponent,   // v1.79.5
    ZImportCheckComponent,   // v1.79.2 the Test result on the older upload screens
    ZOrgFiltersComponent,   // v1.73.7
    ZEmpSalaryFieldsComponent,   // v1.73.8 salary in New employee the shared Branch / Category / Department / Location / Employee filters
    ZImpBannerComponent,   // v1.52.0
    ZJobProgressComponent,   // v1.62.1 company job progress
    EssDashboardComponent,
    ZListDirective,
    ZMultiAllDirective,
    ZImportButtonComponent,   // v1.67.17 Import on screens without a list table
    ZAskComponent,
    ZAppLauncherComponent,   // v1.20.0 app launcher (HRMS / Projects / Settings)
    ZPaletteComponent, ZTopbarToolsComponent, ZWhatsNewComponent, ZAppWizardComponent, ZTourComponent,   // v1.47.0 search, create, help, tours
    ZOrgPickDirective,
    ZModuleMenuComponent,
    ZDashDesignerComponent,
    ZDashOverviewComponent,
    ZFieldDesignerComponent,
    ZFieldInputComponent,
    ZEmpFieldsComponent,
    ZEmpPickComponent,   // v1.40.1
    ZAppTitleComponent,
    ZEmpOrgFieldsComponent,
    ZIfOrgDirective,
    ZCompanyProfileComponent, ZBranchProfileComponent,   // v1.31.0 legal / registration details
    EMPLOYEE_PROFILE_COMPONENTS,   // v1.13.0 (nested array)
    COUNTRY_PACK_UI,   // v1.14.0: zc / zmoney pipes, *zCountry
    I18N_UI,           // v1.15.0: t / zdate pipes, <z-lang-picker>
    ZTranslateComponent,   // v1.15.0: <z-translate> on the master screens
    ZCloudBannerComponent,   // v1.23.0 ZEO Cloud banner
    
    
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    BrowserAnimationsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    MatIconModule,
    MatSidenavModule,
    MatExpansionModule,
    MatListModule,
    // FormGroup,
    MatTabsModule,
    HttpClientModule ,
    MatDialogModule,
    MatCheckboxModule,
    MatRadioModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
    NgSlimScrollModule,
    MatTableModule,
    MatAutocompleteModule,
    MatTreeModule,
    MatProgressBarModule,
    
    DragDropModule,
    MatMenuModule,
    MatTabsModule,
    MatSortModule,
    MatStepperModule,
    FullCalendarModule
   
    
    
    
    
  ],
  providers: [AuthGuard, CompanyRegistrationService,AuthenticationService,NotificationServiceService,DatePipe,
    {
      provide:HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
    { provide: HTTP_INTERCEPTORS, useClass: ZJobInterceptor, multi: true },   // v1.79.1 large uploads of the screens' own imports: followed in the background
    { provide: HTTP_INTERCEPTORS, useClass: ZLegacyUploadInterceptor, multi: true },   // v1.105.2 the older bulk uploads: each line with what to fix, rows to fix as Excel
    { provide: HTTP_INTERCEPTORS, useClass: ZListRecorderInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ZQuickSourceInterceptor, multi: true },   // v1.73.5: which API each drop-down list came from
    { provide: HTTP_INTERCEPTORS, useClass: I18nInterceptor, multi: true },   // v1.15.0: X-Language on every API call
    { provide: HTTP_INTERCEPTORS, useClass: ZBusyInterceptor, multi: true },   // v1.28.1: loading bar for every save / delete
    { provide: HTTP_INTERCEPTORS, useClass: ZHttpErrorInterceptor, multi: true },   // v1.28.1: server reason added to generic failure messages
    { provide: ErrorHandler, useClass: ZStaleBuildHandler },   // v1.32.1
    { provide: HTTP_INTERCEPTORS, useClass: ZLocationInterceptor, multi: true },   // v1.30.0: X-Zeo-Location(s) while location control is on
    { provide: APP_INITIALIZER, useFactory: startI18n, deps: [I18nService], multi: true },   // v1.15.0: language at start
    { provide: ZRecordServiceToken, useExisting: ZRecordService },
    { provide: APP_INITIALIZER, useFactory: loadFormSettings, deps: [FormSettingsService], multi: true },
    { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { dateFormat: 'dd/MM/yyyy' } },   // v1.62.0 ui: dd/mm/yyyy in views (was 12 May 1990)
    { provide: APP_INITIALIZER, useFactory: (zone: NgZone) => () => zone.runOutsideAngular(() => startDateInputs()), deps: [NgZone], multi: true },
    { provide: APP_INITIALIZER, useFactory: (app: ApplicationRef, env: EnvironmentInjector) => () => setZFormHost(app, env), deps: [ApplicationRef, EnvironmentInjector], multi: true },   // v1.62.1 shared forms   // v1.62.0 ui: date fields show dd/mm/yyyy
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' }],                                   // v1.19.0: DD/MM/YYYY in date pickers
    
   

  bootstrap: [AppComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA,NO_ERRORS_SCHEMA],
})
export class AppModule { }
