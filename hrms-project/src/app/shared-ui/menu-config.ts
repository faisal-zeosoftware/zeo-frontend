import { ZEO_FLAGS, flagsVisible as flagsOk } from './zeo-flags';
/**
 * One menu for the whole application.
 * - MAIN_GROUPS: the main (left) menu, apps grouped under short headings.
 * - Each app's sub-menu is split into sections: daily work, approvals, planning, setup.
 * - `perms`: the item shows when the user is a company admin or holds any of these view permissions
 *   (the same codenames the old sub-menus checked). No perms = always shown.
 * Page URLs are unchanged; an item may live under another module's URL (for example the
 * weekend calendar stays at /settings/weekcalendar but is shown in Time & Attendance).
 * v1.15.1: misspelt page addresses were corrected (old spellings redirect); parallel old screens that a newer
 * screen fully replaces redirect to it and left this menu.
 */
export interface MenuItem {
  label: string; link: string; icon?: string; perms?: string[]; hint?: string;
  /** v1.14.0: country condition (CountryPackService.allows), e.g. 'wps_sif' – hidden when it does not hold */
  country?: string;
  /** v1.38.1: a shortcut to a page of another module – the page keeps that module's sidebar (appForUrl skips it) */
  alias?: boolean;
}
export interface MenuSection { title: string; items: MenuItem[]; collapsed?: boolean; }
export interface MenuApp {
  key: string; label: string; icon: string;
  link?: string;                 // fixed landing (apps without a sub-menu)
  parents?: string[];            // URL segments that belong to this app (fallback for detail pages)
  sections?: MenuSection[];
  perms?: string[];              // for apps without sections
  country?: string;              // v1.14.0: country condition, like MenuItem.country
}
/** v1.20.0: the three apps of ZEO – HRMS, Projects and Settings. 'common' apps (Calendar, My To-do) appear in each of them. */
export type Suite = 'hrms' | 'projects' | 'documents' | 'crm' | 'property' | 'maintenance' | 'assets' | 'people' | 'hse' | 'inventory' | 'accounting' | 'sales' | 'purchase' | 'manufacturing' | 'garage' | 'pos' | 'jobcosting' | 'settings' | 'common';
export interface SuiteDef { key: Exclude<Suite, 'common'>; label: string; icon: string; hint: string; group?: 'business' | 'industry' | 'hr'; }
/** v1.105.6: Property, Garage and HSE are made for one industry – shown together as "Industry apps" everywhere */
export const INDUSTRY_APPS = ['property', 'garage', 'hse'];
export const APP_GROUPS = [{ key: 'business', label: 'Business apps' }, { key: 'industry', label: 'Industry apps' }, { key: 'hr', label: 'HR and payroll' }];
export function appGroup(key: string): 'business' | 'industry' | 'hr' {
  return INDUSTRY_APPS.includes(key) ? 'industry' : (['hrms', 'payroll', 'people'].includes(key) ? 'hr' : 'business');
}
export const SUITES: SuiteDef[] = [
  // v1.79.5 (ZEO Books): ERP first, then Operations, then HR and payroll
  { key: 'accounting', label: 'Accounting', icon: 'account_balance', hint: 'Ledger, invoices and bills, bank, VAT 201, corporate tax' },   // v1.76.0
  { key: 'sales', label: 'Sales', icon: 'point_of_sale', hint: 'Quotations, orders, deliveries, invoices, returns, commissions' },   // v1.77.0
  { key: 'purchase', label: 'Purchase', icon: 'shopping_cart', hint: 'Requests, quotations, purchase orders, receipts, supplier bills, returns' },   // v1.78.0
  { key: 'inventory', label: 'Inventory', icon: 'warehouse', hint: 'Warehouses, stock, costing, landed cost, stock journals' },   // v1.75.0
  { key: 'manufacturing', label: 'Manufacturing', icon: 'precision_manufacturing', hint: 'Bills of materials, production orders, work centres, planning, costs' },   // v1.79.0
  { key: 'garage', label: 'Garage', icon: 'car_repair', hint: 'Appointments, job cards, inspection, estimates, technicians, parts, insurance, delivery' },   // v1.83.0
  { key: 'pos', label: 'POS', icon: 'point_of_sale', hint: 'The till, shifts and Z reports, receipts, returns, gift cards, restaurant tables and kitchen, promotions, loyalty' },   // v1.94.0
  { key: 'jobcosting', label: 'Job Costing', icon: 'request_quote', hint: 'Estimates, jobs, budgets, job cost, billing, retention, contracts' },   // v1.94.0
  { key: 'projects', label: 'Projects', icon: 'account_tree', hint: 'Support tickets, customers and AMC, delivery' },
  { key: 'crm', label: 'CRM', icon: 'handshake', hint: 'Leads, accounts, opportunities, quotations, sales orders' },
  { key: 'property', label: 'Property', icon: 'apartment', hint: 'Buildings, units, leases, sales, billing, portals' },
  { key: 'maintenance', label: 'Maintenance', icon: 'build', hint: 'Work orders, preventive plans, assets, inspections' },
  { key: 'assets', label: 'Asset Management', icon: 'inventory_2', hint: 'Asset register, labels, counts, depreciation, maintenance, helpdesk, spare parts' },   // v1.33.0
  { key: 'hse', label: 'HSE', icon: 'health_and_safety', hint: 'Risk, permits, incidents, inspections, CAPA' },
  { key: 'documents', label: 'Documents', icon: 'folder_copy', hint: 'Folders, versions, approvals, expiry, correspondence, e-signature' },   // v1.105.0 an app of its own
  { key: 'hrms', label: 'HR and payroll', icon: 'groups', hint: 'People, time, pay, assets and talent' },
  { key: 'settings', label: 'Settings', icon: 'settings', hint: 'Company, branches, users and rights, e-mail' },
];
export interface MenuGroup { title: string; apps: MenuApp[]; suite?: Suite; }

const M = '/main-sidebar/';
const Z = '/main-sidebar/zeo-projects/';   // v1.20.0 Projects app pages
const H = '/main-sidebar/zeo-hse/';        // v1.21.0 HSE app (add-on 1.17.0, merged)
const CRM = '/main-sidebar/zeo-crm/';      // v1.21.0 CRM app (add-on 1.18.0, merged)
const PR = '/main-sidebar/zeo-property/';  // v1.21.0 Property app
const MS = '/main-sidebar/zeo-masters/';  // v1.41.0 business partners – shared by every business app (opened from each app's menu)
const MN = '/main-sidebar/zeo-maintenance/';   // v1.21.0 Maintenance app
const AM = '/main-sidebar/zeo-assets/';        // v1.33.0 Asset Management app
const DC = '/main-sidebar/documents/';   // v1.105.0 Documents app (each tab of the Document Center)
// role permissions (codenames on each app's settings model, given by the "<App> – <role>" permission groups)
const HSE_STAFF = ['hse_manager', 'hse_officer', 'hse_site_manager', 'hse_permit_issuer', 'hse_area_authority', 'hse_gas_tester', 'hse_supervisor',
                   'hse_occ_health', 'hse_quality_manager', 'hse_env_officer', 'hse_infection_control', 'hse_auditor', 'hse_moc_coordinator', 'hse_senior_mgmt'];
const HSE_ENV = ['hse_env_officer', 'hse_manager', 'hse_officer', 'hse_senior_mgmt'];
const CRM_ALL = ['crm_manager', 'crm_team_lead', 'crm_agent', 'crm_viewer',
  'crm_director', 'crm_presales', 'crm_marketing', 'crm_account', 'crm_service', 'crm_leadgen'];   // v1.67.28 roles of the CRM scope
const CRM_BOSS = ['crm_manager', 'crm_director'];   // v1.67.28
const PROP_ALL = ['prop_manager', 'prop_leasing', 'prop_sales', 'prop_contracts', 'prop_finance', 'prop_commission', 'prop_viewer'];
const MST_EDIT = ['mst_manager', 'crm_manager', 'prop_manager', 'mnt_manager', 'ast_manager'];   // v1.41.0 who reviews possible duplicates
const MNT_ALL = ['mnt_manager', 'mnt_coordinator', 'mnt_technician', 'mnt_viewer'];
const IV = '/main-sidebar/zeo-inventory/';   // v1.75.0 Inventory app
const INV_ALL = ['inv_manager', 'inv_storekeeper', 'inv_accountant', 'inv_viewer'];
const INV_ACC = ['inv_manager', 'inv_accountant'];
const GL = '/main-sidebar/zeo-ledger/';   // v1.76.0 Accounting app
const SL = '/main-sidebar/zeo-sales/';   // v1.77.0 Sales app
const SL_ALL = ['sal_manager', 'sal_user', 'sal_billing', 'sal_viewer'];
const SL_MGR = ['sal_manager'];
const PU = '/main-sidebar/zeo-purchase/';   // v1.78.0 Purchase app
const PU_ALL = ['pur_manager', 'pur_buyer', 'pur_requester', 'pur_ap', 'pur_viewer'];
const PU_MGR = ['pur_manager'];
const MF = '/main-sidebar/zeo-manufacturing/';   // v1.79.0 Manufacturing app
const MF_ALL = ['mfg_manager', 'mfg_planner', 'mfg_operator', 'mfg_viewer'];
const MF_MGR = ['mfg_manager'];
const GR = '/main-sidebar/zeo-garage/';   // v1.83.0 Garage app
const PO = '/main-sidebar/zeo-pos/';   // v1.94.0 POS app
const PO_ALL = ['pos_manager', 'pos_supervisor', 'pos_cashier', 'pos_viewer'];
const PO_CASH = ['pos_manager', 'pos_supervisor', 'pos_cashier'];
const PO_SUP = ['pos_manager', 'pos_supervisor'];
const PO_MGR = ['pos_manager'];
const GR_ALL = ['gar_manager', 'gar_advisor', 'gar_technician', 'gar_parts', 'gar_viewer'];
const GR_ADV = ['gar_manager', 'gar_advisor'];
const GR_MGR = ['gar_manager'];
const JC = '/main-sidebar/zeo-job-costing/';   // v1.94.0 Job Costing app
const JC_ALL = ['jc_manager', 'jc_estimator', 'jc_site', 'jc_accounts', 'jc_viewer'];
const JC_MGR = ['jc_manager'];
const JC_ACC = ['jc_manager', 'jc_accounts'];
// v1.106.9 (bulk test gap 39): the Auditor ("reads everything") was refused every Accounting screen and report – it reads them now
// (the server still refuses every change to an auditor)
const GL_ALL = ['gl_manager', 'gl_accountant', 'gl_ar', 'gl_ap', 'gl_viewer', 'gl_auditor'];
const GL_ACC = ['gl_manager', 'gl_accountant', 'gl_auditor'];
const GL_AR = ['gl_manager', 'gl_accountant', 'gl_ar', 'gl_viewer', 'gl_auditor'];
const GL_AP = ['gl_manager', 'gl_accountant', 'gl_ap', 'gl_viewer', 'gl_auditor'];
const AST_ALL = ['ast_manager', 'ast_coordinator', 'ast_finance', 'ast_auditor', 'ast_viewer'];
const PP = '/main-sidebar/zeo-people/';        // v1.36.0 People app
const HO = '/main-sidebar/zeo-hr/';            // v1.48.0 HR operations
const HO_ALL = ['hro_manager', 'hro_hr', 'hro_pro', 'hro_viewer', 'change_emp_master', 'view_emp_master', 'handle_grievance'];
const PP_STAFF = ['ppl_manager', 'ppl_benefits', 'ppl_hr', 'ppl_viewer'];
const PP_HR = ['ppl_manager', 'ppl_hr'];
const AST_OPS = ['ast_manager', 'ast_coordinator'];
const AST_MNT = ['ast_manager', 'ast_maint_planner', 'ast_coordinator', 'ast_technician', 'ast_viewer'];   // v1.34.0 release 2
const AST_DESK = ['ast_manager', 'ast_helpdesk', 'ast_maint_planner', 'ast_coordinator', 'ast_technician', 'ast_viewer'];
const AST_STORE = ['ast_manager', 'ast_storekeeper', 'ast_maint_planner', 'ast_technician', 'ast_coordinator', 'ast_viewer', 'ast_finance'];
const AST_FIN = ['ast_manager', 'ast_finance', 'ast_viewer', 'ast_auditor'];
const RC = '/main-sidebar/report-options/r/';
// v1.67.21 (item 1.62.8): rights that show an app's Approval rules / Notifications pages – the automation rights plus those of the
// app's built-in approval-level, escalation and e-mail template screens listed on the page
const FLOW_APR = ['view_approvalflow', 'change_approvalflow'];
const FLOW_NTF = ['view_workflow', 'change_workflow', 'view_flowtemplate'];
const HR_APR = [...FLOW_APR, 'view_approvallevel', 'view_documentapprovallevel', 'view_genrl_escalation', 'view_leaveapprovallevels', 'view_leave_escalation',
  'view_lateinearlyoutapprovallevel', 'view_resignationapprovallevel', 'view_airticketworkflow', 'view_airticket_escalation', 'view_assetapprovallevel', 'view_asset_escalation'];
const HR_NTF = [...FLOW_NTF, 'view_notificationsettings', 'view_emailtemplate', 'view_lvemailtemplate', 'view_latinearlyoutemailtemplate', 'view_docrequestemailtemplate',
  'view_docexpemailtemplate', 'view_airticketemailtemplate', 'view_assetemailtemplate', 'view_resignationemailtemplate'];
const PAY_APR = [...FLOW_APR, 'view_payslipcommonworkflow', 'view_loancommonworkflow', 'view_loan_escalation', 'view_advancecommonworkflow', 'view_advsalary_escalation'];
const PAY_NTF = [...FLOW_NTF, 'view_loanemailtemplate', 'view_advancesalaryemailtemplate'];
const PJ_SUPPORT = ['view_ticket', 'work_ticket', 'assign_ticket'];
const PJ_ANY = ['view_ticket', 'work_ticket', 'assign_ticket', 'view_amccontract', 'view_project', 'view_projectprofile', 'view_projectfinance'];   // v1.22.0: reports of every app in the HRMS report centre

export const MAIN_GROUPS: MenuGroup[] = [
  {
    // v1.20.0: shown in every app, after its first entry
    title: 'Overview', suite: 'common', apps: [
      { key: 'cal', label: 'Calendar', icon: 'calendar_month', parents: ['unified-calendar'], sections: [   // v1.11.0; v1.37.1: the weekend and holiday calendars live here (were under Time & Attendance)
        { title: 'Calendar', items: [
          { label: 'Calendar', hint: 'Leave, holidays, shifts, birthdays, activities', link: M + 'unified-calendar', icon: 'calendar_month' },
        ] },
        { title: 'Calendars', items: [   // v1.67.3 (apps) the HR calendars only with HR
          { label: 'Weekend calendar', link: M + 'settings/weekcalendar', icon: 'weekend', perms: ['view_weekend_calendar'], country: 'app:hrms' },
          { label: 'Assign weekends', link: M + 'settings/assign-weekcalendar', icon: 'event_repeat', perms: ['view_assign_weekend'], country: 'app:hrms' },
          { label: 'Weekend change from a date', link: M + 'settings/weekend-change', icon: 'date_range', perms: ['change_assign_weekend', 'add_assign_weekend'], country: 'app:hrms' },   // v1.62.6 (item 22)
          { label: 'Holiday calendar', link: M + 'settings/holiday-calendar', icon: 'celebration', perms: ['view_holiday_calendar'], country: 'app:hrms' },
          { label: 'Assign holidays', link: M + 'settings/assign-holiday-calendar', icon: 'event_available', perms: ['view_assign_holiday'], country: 'app:hrms' },
        ] },
      ] },
      { key: 'todo', label: 'My To-do', icon: 'task_alt', link: M + 'todo', parents: ['todo'] },
      // v1.47.0 the manager's team page and the company wall (birthdays, anniversaries, new joiners, announcements)
      // v1.106.13 (user request 3 Dec) only with HR: a company without employees on HR has no team page or company wall to show
      { key: 'myteam', label: 'My team', icon: 'groups', link: M + 'my-team', parents: ['my-team', 'my-one-on-ones'], country: 'app:hrms' },
      { key: 'wall', label: 'Company wall', icon: 'celebration', link: M + 'wall', parents: ['wall'], country: 'app:hrms' },
    ],
  },
  {
    title: 'Overview', apps: [
      // v1.17.0: one Home entry for every dashboard (HR operations / Management / Team / My – tabs by role); the old CEO, manager and
      // my dashboard entries open their tab of Home
      { key: 'home', label: 'Home', icon: 'dashboard', link: M + 'home', parents: ['home', 'dashboard-contents', 'ceo-dashboard', 'manager-dashboard', 'my-dashboard'] },
      { key: 'ess', label: 'Self service', icon: 'person_pin_circle', link: M + 'self-service/home', parents: ['self-service'] },   // v1.13.0
      { key: 'mypolicies', label: 'My policies', icon: 'policy', link: M + 'my-policies', parents: ['my-policies'] },   // v1.12.0
    ],
  },
  {
    title: 'My work', apps: [   // v1.13.0: everything an employee needs in one place
      { key: 'mywork', label: 'My work', icon: 'work_history', parents: ['self-service'], sections: [
        { title: 'Me', items: [
          { label: 'My profile', link: M + 'self-service/profile', icon: 'badge' },
          { label: 'My change requests', link: M + 'self-service/my-requests', icon: 'pending_actions' },
          { label: 'My documents', link: M + 'self-service/documents', icon: 'folder_shared' },
          { label: 'Document Center', hint: 'Your folder, documents sent to you, your own folders', link: M + 'documents', icon: 'folder_copy', alias: true, country: 'app:documents' },   // v1.70.1; v1.105.0 a shortcut to the Documents app
          { label: 'My letters', link: M + 'self-service/letters', icon: 'description' },
        ] },
        { title: 'Time and pay', items: [
          { label: 'My leave', hint: 'Apply, balance, status', link: M + 'self-service/leave', icon: 'event_busy' },
          { label: 'My attendance', link: M + 'attendance-plus/my-attendance', icon: 'fingerprint' },
          { label: 'My payslips', link: M + 'self-service/payslips', icon: 'receipt' },
          { label: 'My requests', link: M + 'self-service/requests', icon: 'request_quote' },
          { country: 'feat:hrms.air_tickets', label: 'My air ticket', link: M + 'self-service/air-ticket', icon: 'flight' },   // v1.62.0 air ticket
        ] },
        { title: 'Performance and learning', items: [
          { country: 'feat:hrms.performance', label: 'My goals', link: M + 'performance-options/goal-setting', icon: 'flag' },
          { country: 'feat:hrms.performance', label: 'Mid-year check-in', link: M + 'performance-options/check-in', icon: 'update' },
          { country: 'feat:hrms.performance', label: 'Self appraisal / acknowledge rating', link: M + 'performance-options/self-appraisal', icon: 'rate_review' },
          { country: 'feat:hrms.learning', label: 'My learning', link: M + 'learning-options/my-learning', icon: 'school' },
        ] },
        { title: 'Company', items: [
          { label: 'Announcements', link: M + 'self-service/announcements', icon: 'campaign' },
          { country: 'feat:hrms.complaints', label: 'Complaints', link: M + 'self-service/complaints', icon: 'report' },
        ] },
        { title: 'Benefits and engagement', items: [   // v1.38.1: the People app pages an employee uses
          { label: 'My benefits, surveys and signatures', hint: 'Enrol, claim, answer surveys, sign letters, my 360° reviews', link: PP + 'home', icon: 'diversity_3', country: 'app:people', alias: true },
          { label: 'Recognition wall', link: PP + 'wall', icon: 'emoji_events', country: 'app:people', alias: true },
          { label: 'Forms', hint: 'Fill a company form', link: PP + 'forms', icon: 'dynamic_form', country: 'app:people', alias: true },
          { label: 'Chat', link: PP + 'chat', icon: 'chat', country: 'app:people', alias: true },
        ] },
      ] },
    ],
  },
  {
    title: 'People', apps: [
      { key: 'org', label: 'Organisation chart', icon: 'lan', link: M + 'org-chart', parents: ['org-chart'] },
      { key: 'orgstructure', label: 'Organisation', icon: 'corporate_fare', link: M + 'org-structure', parents: ['org-structure'],
        perms: ['view_dept_master', 'view_emp_master', 'view_companypolicy', 'view_leavepolicy'] },   // v1.12.0
      {
        key: 'employees', label: 'Employees', icon: 'people_alt', parents: ['sub-sidebar', 'employee-master-tools'],   // v1.105.0 'documents' is the Documents app
        sections: [
          { title: 'Daily work', items: [
            { label: 'Employees', link: M + 'sub-sidebar/employee-master', icon: 'person', perms: ['view_emp_master'] },
            { label: 'Employee transfer', hint: 'Move to another branch / department / manager', link: M + 'sub-sidebar/employee-transfer', icon: 'swap_horiz', perms: ['change_emp_master', 'run_employee_transfer'] },
            { label: 'Expiring documents', link: M + 'sub-sidebar/document-expired', icon: 'running_with_errors', perms: ['view_notification'] },
            { label: 'Document Center', hint: 'Every document in one folder tree – employees, projects, partners, your own folders', link: M + 'documents', icon: 'folder_shared', perms: ['view_emp_master', 'view_emp_documents', 'add_emp_documents'], alias: true, country: 'app:documents' },   // v1.105.0 a shortcut to the Documents app   // v1.70.1; v1.86.1 (BUG-006): only with employee rights – an ESS user saw People › Employees open the Document Center (theirs is in Self service)
            { label: 'Probation ending', hint: 'Confirm, extend or end probations', link: M + 'employee-master-tools/probation', icon: 'event_available', perms: ['view_emp_master'] },   // v1.13.0
            { label: 'Import identity details', hint: 'Passport, visa, Emirates ID from Excel', link: M + 'employee-master-tools/identity-import', icon: 'upload_file', perms: ['change_emp_master'] },   // v1.13.0
            { label: 'Upload document files', hint: 'A zip of scans and PDFs for many employees – matched by folder and file name', link: M + 'employee-master-tools/document-files', icon: 'drive_folder_upload', perms: ['add_emp_documents'] },   // v1.53.2
          ] },
          { title: 'Exit', items: [
            { label: 'Resignations', link: M + 'sub-sidebar/resignation-request', icon: 'logout', perms: ['view_employeeresignation'] },
            { label: 'Resignation approvals', link: M + 'sub-sidebar/resignation-approvals', icon: 'fact_check', perms: ['view_resignationapproval', 'approver_resignationapproval'] },
            // v1.62.0 EOS: one Leavers workspace (was Approved resignations, End of service and Final settlement – their addresses open it)
            { label: 'Leavers', hint: 'Exit, end of service and final settlement – paid within 14 days', link: M + 'sub-sidebar/leavers', icon: 'how_to_reg', perms: ['view_exitsettlement', 'add_exitsettlement', 'change_exitsettlement', 'validate_exitsettlement', 'approve_exitsettlement', 'pay_exitsettlement', 'view_approved_resignations', 'view_endofservice'] },
            { label: 'Bulk final settlement', hint: 'Calculate, review and pay the settlements of many leavers at once', link: M + 'sub-sidebar/bulk-final-settlement', icon: 'groups', perms: ['view_exitsettlement', 'add_exitsettlement', 'change_exitsettlement', 'validate_exitsettlement', 'approve_exitsettlement', 'pay_exitsettlement'] },   // v1.62.11 (item 230)
          ] },
          { title: 'Company', items: [
            { label: 'Announcements', link: M + 'general-sidebar/announcement-master', icon: 'campaign', perms: ['view_announcement'] },
            { label: 'Company policy', link: M + 'settings/company-policy', icon: 'policy', perms: ['view_companypolicy'] },
            { label: 'Profile change requests', link: M + 'self-service/hr-requests', icon: 'fact_check', perms: ['change_emp_master', 'change_profilechangerequest'] },   // v1.13.0
            { label: 'HR letters', link: M + 'self-service/hr-letters', icon: 'history_edu', perms: ['change_emp_master', 'change_letterrequest', 'change_documentrequest'] },   // v1.13.0
            { label: 'Mail merge', hint: 'One letter to many employees', link: M + 'self-service/mail-merge', icon: 'forward_to_inbox', perms: ['change_emp_master', 'change_letterrequest', 'change_documentrequest'] },   // v1.106.9 (ESS check): an employee could open the page (only the server refused)
            { country: 'feat:hrms.complaints', label: 'Complaints / grievances', link: M + 'self-service/hr-complaints', icon: 'gavel', perms: ['handle_grievance'] },   // v1.13.0
            { country: 'feat:hrms.complaints', label: 'Announcement read receipts', link: M + 'self-service/announcements', icon: 'mark_email_read', perms: ['view_announcement', 'view_announcementview'] },   // v1.13.0
            { label: 'Self-service settings', hint: 'What employees may change, letter templates, complaint rules', link: M + 'self-service/settings', icon: 'tune', perms: ['change_emp_master', 'change_essfieldpolicy'] },   // v1.13.0
          ] },
          { title: 'Setup', collapsed: true, items: [
            { label: 'HR setup wizard', hint: 'HR and payroll step by step to the first payroll – asked when HR is opened until it is finished', link: M + 'settings/setup-guide', icon: 'checklist', perms: ['zeo_company_admin'] },   // v1.102.0 (was Settings › Setup guide)
            { label: 'Departments', link: M + 'sub-sidebar/department-master', icon: 'business', perms: ['view_dept_master'] },
            { label: 'Designations', link: M + 'sub-sidebar/designation-master', icon: 'badge', perms: ['view_desgntn_master'] },
            { label: 'Categories', link: M + 'sub-sidebar/category-master', icon: 'category', perms: ['view_ctgry_master'] },
            { label: 'Document types', link: M + 'settings/document-type-master', icon: 'description', perms: ['view_document_type'] },
            { country: 'feat:hrms.custom_forms', label: 'Form designer', link: M + 'settings/form-designer', icon: 'dynamic_form', perms: ['view_emp_customfield'] },
            { country: 'feat:hrms.approvals', label: 'Resignation levels', link: M + 'sub-sidebar/resignation-approval-level', icon: 'approval', perms: ['view_resignationapprovallevel'] },
            { label: 'Gratuity table', link: M + 'sub-sidebar/gratuity', icon: 'table_chart', perms: ['view_gratuitytable'], country: 'gratuity' },   // v1.14.0
            { label: 'Employee code numbering', link: M + 'employee-master-tools/code-numbering', icon: 'pin', perms: ['change_emp_master'] },   // v1.13.0
          ] },
        ],
      },
      {
        key: 'requests', label: 'Requests', icon: 'assignment', parents: ['general-sidebar'],
        sections: [
          { title: 'Daily work', items: [
            { label: 'General requests', link: M + 'general-sidebar/general-request', icon: 'assignment', perms: ['view_generalrequest'] },
            { label: 'Document requests', link: M + 'general-sidebar/document-request', icon: 'description', perms: ['view_documentrequest'] },
          ] },
          { title: 'Approvals', items: [
            { label: 'General approvals', link: M + 'general-sidebar/approvals', icon: 'fact_check', perms: ['view_approval', 'approver_approval'] },
            { label: 'Document approvals', link: M + 'general-sidebar/document-request-approval', icon: 'fact_check', perms: ['view_documentapproval', 'approver_documentapproval'] },
            { country: 'feat:hrms.custom_forms', label: 'Workflow approvals', hint: 'Approval requests of the automation rules (any app)', link: M + 'automation/approvals', icon: 'how_to_reg' },   // v1.29.0
            { country: 'feat:hrms.custom_forms', label: 'Custom modules', hint: 'The registers your company designed (vehicle requests, access requests …)', link: M + 'custom', icon: 'widgets' },   // v1.67.26 (item 237)
          ] },
          { title: 'Setup', collapsed: true, items: [
            { label: 'Request types', link: M + 'general-sidebar/request-type', icon: 'list_alt', perms: ['view_requesttype'] },
            { label: 'Doc. request types', hint: 'Document request types', link: M + 'general-sidebar/document-request-type', icon: 'list_alt', perms: ['view_docrequesttype'] },
            { country: 'feat:hrms.approvals', label: 'Approval levels', link: M + 'general-sidebar/approval-level', icon: 'approval', perms: ['view_approvallevel'] },
            { country: 'feat:hrms.approvals', label: 'Doc. approval levels', hint: 'Document request approval levels', link: M + 'general-sidebar/document-request-level', icon: 'approval', perms: ['view_documentapprovallevel'] },
            { country: 'feat:hrms.approvals', label: 'Escalation', link: M + 'general-sidebar/general-request-escalation', icon: 'trending_up', perms: ['view_genrl_escalation'] },
          ] },
        ],
      },
    ],
  },
  {
    title: 'Time', apps: [
      {
        key: 'attendance', label: 'Attendance', icon: 'schedule', parents: ['attendance-sidebar', 'shift-options', 'attendance-plus'],   // v1.37.1: was "Time & Attendance"
        sections: [
          { title: 'My attendance', items: [   // v1.12.0
            { label: 'My attendance', hint: 'Punch in / out, breaks, my month, corrections', link: M + 'attendance-plus/my-attendance', icon: 'fingerprint' },
            { label: 'Corrections', hint: 'Attendance correction requests and approvals', link: M + 'attendance-plus/corrections', icon: 'edit_calendar' },
          ] },
          { title: 'Daily work', items: [
            { label: 'Daily board', link: M + 'attendance-plus/board', icon: 'dashboard', perms: ['view_attendance'] },   // v1.12.0
            { label: 'Daily attendance', link: M + 'attendance-plus/days', icon: 'fact_check', perms: ['view_attendance'] },   // v1.12.0
            { label: 'Missing punches', link: M + 'attendance-plus/missing', icon: 'running_with_errors', perms: ['view_attendance'] },   // v1.12.0
            { label: 'Punches', link: M + 'attendance-plus/punches', icon: 'touch_app', perms: ['view_attendance'] },   // v1.12.0
            { country: 'feat:hrms.devices', label: 'Punch photos', hint: 'Kiosk photos and selfies – flag or remove a punch', link: M + 'attendance-plus/photos', icon: 'photo_camera', perms: ['view_attendance'] },   // v1.49.0
            { label: 'Import punches', link: M + 'attendance-plus/import', icon: 'upload_file', perms: ['add_attendance'] },   // v1.12.0
            // v1.62.0 people: retired (old address redirects) – { label: 'Attendance marking', link: M + 'attendance-sidebar/attendance-marking', icon: 'edit_calendar', perms: ['view_attendance'] },
            // v1.62.0 people: retired (old address redirects) – { label: 'Attendance list', link: M + 'attendance-sidebar/employee-full-attendance', icon: 'fact_check', perms: ['view_attendance'] },
            // v1.62.0 people: retired (old address redirects) – { label: 'Punching details', link: M + 'attendance-sidebar/employee-punching-list', icon: 'fingerprint', perms: ['view_attendance_list'] },
            // v1.62.0 people: retired (old address redirects) – { label: 'Manual entry', link: M + 'attendance-sidebar/manual-entry', icon: 'edit_note', perms: ['view_attendance_manual'] },
            { label: 'Late in / early out', link: M + 'attendance-sidebar/attendance-attendance-request', icon: 'more_time', perms: ['view_lateinearlyoutrequest'] },
            // v1.62.0 people: retired (old address redirects) – { label: 'Early going', link: M + 'attendance-sidebar/employee-early-going', icon: 'directions_run', perms: ['view_early_going'] },
            { country: 'feat:hrms.att_rules', label: 'Recheck', link: M + 'attendance-sidebar/employee-recheck', icon: 'find_replace', perms: ['view_attendancerecheck'] },
            { label: 'Overtime', link: M + 'shift-options/employee-overtime', icon: 'more_time', perms: ['view_employeeovertime'] },
          ] },
          { title: 'Approvals', items: [
            { label: 'Late in / early out', link: M + 'attendance-sidebar/latein-earlyout-approvals', icon: 'fact_check', perms: ['view_lateinearlyoutapproval', 'approver_lateinearlyoutapproval'] },
          ] },
          // v1.62.1 (tester 30-10 item 199): the shift pages (rosters, shift master, requests, patterns, employee shifts,
          // override) are in the Shift planner menu only – the Attendance menu keeps the attendance pages
          { title: 'Setup', collapsed: true, items: [
            { label: 'Attendance rules', link: M + 'attendance-plus/rules', icon: 'rule', perms: ['change_attendance'] },   // v1.12.0
            { country: 'feat:hrms.devices', label: 'Devices', hint: 'ZKTeco / JSON attendance devices', link: M + 'attendance-plus/devices', icon: 'router', perms: ['change_attendance'] },   // v1.12.0
            { country: 'feat:hrms.devices', label: 'Kiosks', link: M + 'attendance-plus/kiosks', icon: 'tablet_mac', perms: ['change_attendance'] },   // v1.12.0
            { country: 'feat:hrms.devices', label: 'Kiosk PINs', hint: 'PINs for staff without a login; unlock after wrong tries', link: M + 'attendance-plus/kiosk-pins', icon: 'pin', perms: ['change_attendance'] },   // v1.51.0
            { label: 'Overtime law and reasons', hint: 'Overtime rates of the country, regularisation reasons with proof photo', link: M + 'attendance-plus/overtime-law', icon: 'gavel', perms: ['change_attendance'] },   // v1.49.0
            { label: 'Ramadan hours', hint: 'Ramadan period of each year, shorter hours or Ramadan shift times', link: M + 'attendance-plus/ramadan', icon: 'nights_stay', perms: ['change_attendance'] },   // v1.67.0 (item 25a)
            { country: 'feat:hrms.mobile_punch', label: 'Office networks (IP)', link: M + 'attendance-plus/networks', icon: 'lan', perms: ['change_attendance'] },   // v1.12.0
            { country: 'feat:hrms.att_rules', label: 'Round-off policy', link: M + 'attendance-sidebar/attendance-policy', icon: 'rule', perms: ['view_attendancepolicy'] },
            // v1.62.0 people: retired (old address redirects) – { label: 'Validation policy', link: M + 'attendance-sidebar/attendance-validation-policy', icon: 'rule', perms: ['view_attendancevalidationpolicy'] },
            { label: 'Late coming policy', link: M + 'attendance-sidebar/late-come-policy', icon: 'rule', perms: ['view_latecomingpolicy'] },
            { label: 'Early exit policy', link: M + 'attendance-sidebar/early-exit-policy', icon: 'rule', perms: ['view_earlyexitpolicy'] },
            { label: 'Overtime policy', link: M + 'shift-options/overtime-policy', icon: 'policy', perms: ['view_overtimepolicy'] },
            { label: 'Overtime rule', link: M + 'shift-options/overtime-rule', icon: 'gavel', perms: ['view_overtimepolicy'] },
            { country: 'feat:hrms.approvals', label: 'Late/early levels', hint: 'Late in / early out approval levels', link: M + 'attendance-sidebar/latein-earlyout-approval-level', icon: 'approval', perms: ['view_lateinearlyoutapprovallevel'] },
            { country: 'feat:hrms.mobile_punch', label: 'Geo fence', link: M + 'attendance-sidebar/geofence', icon: 'pin_drop', perms: ['view_branchgeofence'] },
            { country: 'feat:hrms.mobile_punch', label: 'Punch map', hint: 'Geofences and the punches of a day on a map', link: M + 'attendance-sidebar/punch-map', icon: 'map', perms: ['view_branchgeofence', 'view_attendance_list', 'change_attendance'] },   // v1.69.0
            { country: 'feat:hrms.mobile_punch', label: 'Face register', link: M + 'attendance-sidebar/employee-face-register', icon: 'face_retouching_natural', perms: ['view_attendance_faceregister'] },
          ] },
        ],
      },
      // v1.62.1 (tester 30-10 item 199): every shift page belongs to the Shift planner (search, launcher and page titles too)
      { country: 'feat:hrms.shifts', key: 'shiftplan', label: 'Shift planner', icon: 'calendar_view_week', link: M + 'shift-planner', parents: ['shift-planner'], sections: [
        { title: 'Shift planner', items: [
            { label: 'My schedule', link: M + 'shift-planner/my-schedule', icon: 'event_available' },
            { label: 'Shift requests', hint: 'Requests and open shifts', link: M + 'shift-planner/requests', icon: 'swap_horiz' },
            { label: 'Shift rosters', link: M + 'shift-planner/rosters', icon: 'calendar_view_week', perms: ['view_rosterperiod'] },
            { label: 'Roster grid', hint: 'Month by month: drag, pattern, copy, publish', link: M + 'shift-planner/roster-grid', icon: 'grid_on', perms: ['view_rosterperiod'] },   // v1.67.0 (item 21)
            { label: 'Shift master (rules)', link: M + 'shift-planner/shifts', icon: 'schedule', perms: ['view_shift'] },
            { label: 'Shift patterns', link: M + 'shift-planner/patterns', icon: 'date_range', perms: ['view_shiftpattern'] },
            { label: 'Employee shifts', link: M + 'shift-planner/employee-shifts', icon: 'badge', perms: ['view_employeeshiftschedule'] },
            { label: 'Shift override', link: M + 'shift-planner/override', icon: 'edit_calendar', perms: ['view_shiftoverride'] },
            { label: 'Availability', link: M + 'shift-planner/availability', icon: 'event_busy', perms: ['view_availability'] },
            { label: 'On-call duty', link: M + 'shift-planner/on-call', icon: 'phone_in_talk' },
            { label: 'Shift reports', link: M + 'shift-planner/reports', icon: 'summarize', perms: ['view_rosterperiod'] },
          ] },
      ] },
      {
        key: 'leave', label: 'Leave', icon: 'event_busy', parents: ['leave-options'],
        sections: [
          { title: 'Daily work', items: [
            { label: 'Leave requests', hint: 'Apply, see balance and status', link: M + 'leave-options/leave-request', icon: 'edit_calendar', perms: ['view_employee_leave_request']  },   // v1.13.0
            { label: 'My leave', link: M + 'self-service/leave', icon: 'event_note', perms: ['view_employee_leave_request'] },
            { label: 'My leave statement', link: M + 'self-service/leave-statement', icon: 'receipt_long', perms: ['view_employee_leave_request'] },   // v1.69.0
            { label: 'Leave balance', link: M + 'leave-options/leave-balance', icon: 'account_balance_wallet', perms: ['view_emp_leave_balance'] },
            { label: 'Leave planner', hint: 'Who is away when', link: M + 'leave-options/leave-planner', icon: 'calendar_month', perms: ['view_employee_leave_request', 'view_leaveapproval', 'role_line_manager'] },
            { country: 'feat:hrms.adv_leave', label: 'Compensatory leave', link: M + 'leave-options/compensatory-leave', icon: 'event_available', perms: ['view_compensatoryleaverequest'] },
            { country: 'feat:hrms.adv_leave', label: 'Compensatory work requests', link: M + 'leave-options/compensatory-requests', icon: 'work_history', perms: ['view_compensatoryleaverequest'] },   // v1.73.4
            { label: 'Return from leave', hint: 'Record returns and settle late / early rejoining', link: M + 'leave-options/rejoining', icon: 'assignment_return', perms: ['change_employeerejoining', 'view_employeerejoining'] },
            { label: 'Leave cancellation', link: M + 'leave-options/immediate-rejection', icon: 'cancel', perms: ['view_lv_cancellation'] },
            { label: 'Leave encashment', link: M + 'leave-options/leave-encashment', icon: 'payments', perms: ['view_emp_leave_balance'] },
          ] },
          { title: 'Approvals', items: [
            { label: 'Leave approvals', link: M + 'leave-options/leave-approvals', icon: 'fact_check', perms: ['view_leaveapproval', 'approver_leaveapproval', 'role_line_manager'] },
            { label: 'Encashment approvals', link: M + 'leave-options/encashment-approvals', icon: 'price_check', perms: ['change_leaveencashment', 'view_leaveencashment', 'finance_check_leaveencashment', 'approve_leaveencashment_final'] },
          ] },
          { title: 'Setup', collapsed: true, items: [
            // v1.87.0 (#201) three setup screens, each setting kept once: Leave types (the one-page setup; was Leave setup, Leave types and
            // Leave categories), Leave policies (with Leave rules) and Leave conflicts & blackouts – the old addresses redirect
            { label: 'Leave types', hint: 'One page per leave type: basics and category, days by policy, who & when, special rules – and Check my setup', link: M + 'leave-options/leave-setup', icon: 'category', perms: ['view_leave_type', 'view_leavepolicy'] },
            { label: 'Leave policies', hint: 'Employee-wise leave policies, every rule on the policy line, company leave rules, accrual and leave year end', link: M + 'leave-options/leave-policies', icon: 'policy', perms: ['view_leave_type', 'view_leavepolicy'] },
            { country: 'feat:hrms.adv_leave', label: 'Leave conflicts & blackouts', hint: 'Same role away, department staffing, blackout periods', link: M + 'leave-options/leave-conflicts', icon: 'event_busy', perms: ['view_leave_type', 'view_leavepolicy'] },   // v1.51.0
            { country: 'feat:hrms.adv_leave', label: 'Leave grants', hint: 'Give extra days with a reason; service anniversary credits', link: M + 'leave-options/leave-grants', icon: 'card_giftcard', perms: ['view_leavepolicy', 'change_emp_leave_balance'] },   // v1.73.8
            // v1.62.0 people: removed from the menu (superseded by Leave policies; v1.62.1 the address redirects there) – { label: 'Leave entitlements (old)', hint: 'Older per-leave-type rules, used only for leave types that no leave policy covers – use Leave policies (UAE)', link: M + 'leave-options/leave-policy', icon: 'rule', perms: ['view_leave_type'] },   // v1.15.1 (was "Leave policy")
            { country: 'feat:hrms.approvals', label: 'Approval levels', link: M + 'leave-options/leave-approval-level', icon: 'approval', perms: ['view_leaveapprovallevels'] },
            { country: 'feat:hrms.approvals', label: 'Escalation', link: M + 'leave-options/leave-escalation', icon: 'trending_up', perms: ['view_leave_escalation'] },
            // v1.26.0: "Accrual test" (developer tool) removed from the menu – the address still opens for support
          ] },
        ],
      },
    ],
  },
  {
    title: 'Pay', apps: [
      {
        key: 'payroll', label: 'Payroll', icon: 'payments', parents: ['salary-options'], country: 'app:payroll',   // v1.23.0 Payroll is its own app
        sections: [
          { title: 'Daily work', items: [
            { label: 'Payroll runs', link: M + 'salary-options/pay-roll', icon: 'payments', perms: ['view_payrollrun'] },
            { label: 'Monthly inputs', hint: 'Days or hours of the month per employee – on-call, shift, overtime', link: M + 'salary-options/monthly-inputs', icon: 'edit_calendar', perms: ['view_payrollrun', 'change_payrollrun', 'view_employeesalarystructure', 'change_employeesalarystructure'] },   // v1.62.11 (item 18b)
            { country: 'feat:hrms.adv_payroll', label: 'AI payroll auditor', hint: 'Audit a run before approval – every exception explained', link: M + 'zeo-ai/payroll-auditor', icon: 'fact_check', perms: ['view_payrollrun', 'change_payrollrun'] },   // v1.37.0
            { label: 'Payslip approvals', link: M + 'salary-options/payslip-approval', icon: 'receipt_long', perms: ['view_payslipapproval', 'approver_payslipapproval'] },
            { label: 'Pay calendars', hint: 'Weekly, bi-weekly or semi-monthly', link: M + 'salary-options/pay-calendars', icon: 'date_range', perms: ['view_payrollrun', 'add_payrollrun', 'change_payrollrun'], country: 'pay:cycles,feat:hrms.adv_payroll' },   // v1.55.0
            { country: 'feat:hrms.adv_payroll', label: 'Off-cycle runs', hint: 'Bonus, commission, correction, final settlement outside the monthly payroll', link: M + 'salary-options/off-cycle', icon: 'bolt', perms: ['view_payrollrun', 'add_payrollrun', 'change_payrollrun'] },   // v1.55.0
            { country: 'feat:hrms.adv_payroll', label: 'Arrears', hint: 'Back pay after a salary change with an earlier effective date', link: M + 'salary-options/arrears', icon: 'history', perms: ['view_payrollrun', 'add_payrollrun', 'change_payrollrun'] },   // v1.55.0
            { label: 'WPS file', link: M + 'salary-options/wps', icon: 'account_balance', perms: ['view_wps'], country: 'wps_sif' },   // v1.14.0
            { label: 'Payments', hint: 'Net pay of a run by method: WPS, bank transfer, cheque, cash, own methods – files and paid marks', link: M + 'salary-options/run-payments', icon: 'paid', perms: ['view_wps', 'export_wps', 'view_payrollrun', 'change_payrollrun'] },   // v1.62.11 (item 227)
            { country: 'feat:hrms.adv_payroll', label: 'Bank file layouts', hint: 'WPS SIF, the banks’ own layouts and the KSA Mudad file – preview and download', link: M + 'salary-options/bank-files', icon: 'account_balance_wallet', perms: ['view_wps', 'export_wps', 'view_payrollrun', 'change_payrollrun'] },   // v1.62.11 (item 227)
            { country: 'feat:hrms.adv_payroll', label: 'File layouts', hint: 'Design the payment files: WPS, bank transfer, cheque list, cash sheet', link: M + 'salary-options/payment-layouts', icon: 'view_list', perms: ['view_wps', 'export_wps', 'view_payrollrun', 'change_payrollrun'] },   // v1.62.11 (item 227)
            { label: 'Hold / release salary', hint: 'Hold a month’s salary in full or in part and pay it in a later run', link: M + 'salary-options/payctl-holds', icon: 'pause_circle', perms: ['view_payrollrun', 'change_payrollrun'] },   // v1.62.11 (item 228)
            { label: 'Period locks', hint: 'Lock a closed payroll period – nothing can change it', link: M + 'salary-options/payctl-locks', icon: 'lock', perms: ['view_payrollrun', 'change_payrollrun'] },   // v1.62.11 (item 231)
          ] },
          { title: 'Accounting', items: [   // v1.35.0
            { label: 'Accounting journals', hint: 'Odoo, Zoho Books, Excel / CSV, ZEO API – department and employee posting, document and posting dates, close the books (books closed up to)', link: M + 'salary-options/accounting', icon: 'account_balance_wallet', perms: ['view_accounting', 'post_accounting', 'manage_accounting'] },
            { label: 'Provisions', hint: 'Gratuity, leave salary and air tickets per employee each month end', link: M + 'salary-options/provisions', icon: 'savings', perms: ['view_payrollrun', 'change_payrollrun'] },   // v1.49.0
            { country: 'feat:hrms.adv_payroll', label: 'Payroll extras', hint: 'Commission, retention bonus, service charge, Ramadan / Eid advance, hourly pay, ILOE, Emiratisation, GCC pension, cost to company', link: M + 'salary-options/payroll-extras', icon: 'stars', perms: ['view_payrollrun', 'change_payrollrun', 'manage_payrollextras'] },   // v1.68.0
            { country: 'feat:hrms.adv_payroll', label: 'Accrue now – pay later', hint: 'On-call, shift and other allowances accrued monthly and paid in a payout month or at exit', link: M + 'salary-options/accrue-pay-later', icon: 'hourglass_bottom', perms: ['view_payrollrun', 'change_payrollrun', 'view_salarycomponent', 'change_salarycomponent'] },   // v1.62.7 (item 18)
            { country: 'feat:hrms.adv_payroll', label: 'Cost allocation', hint: 'Payroll cost split over projects and cost centres', link: M + 'salary-options/cost-allocation', icon: 'call_split', perms: ['view_payrollrun', 'change_payrollrun'] },   // v1.50.0
          ] },
          { title: 'Salaries', items: [
            { label: 'Employee salary', link: M + 'salary-options/employee-salary', icon: 'badge', perms: ['view_employeesalarystructure'] },
            { label: 'Revise salary', hint: 'New amounts from an effective date, with approval; arrears for past dates', link: M + 'salary-options/payctl-revise', icon: 'trending_up', perms: ['view_employeesalarystructure', 'change_employeesalarystructure'] },   // v1.62.11 (item 228)
            { country: 'feat:hrms.adv_payroll', label: 'Salary history import', hint: 'Earlier salary changes with their effective dates (CSV / Excel)', link: M + 'salary-options/payctl-import', icon: 'upload_file', perms: ['change_employeesalarystructure'] },   // v1.62.11 (item 231)
            { country: 'feat:hrms.adv_payroll', label: 'Re-hire', hint: 'A leaver comes back – new service period', link: M + 'salary-options/payctl-rehire', icon: 'person_add', perms: ['change_emp_master', 'add_emp_master'] },   // v1.62.11 (item 228)
            { label: 'Pay date and loan limit', hint: 'Pay-date shift off weekends and holidays; loans limited by gratuity', link: M + 'salary-options/payctl-settings', icon: 'tune', perms: ['change_payrollplussettings', 'view_payrollrun'] },   // v1.62.11 (item 231)
            { country: 'feat:hrms.adv_payroll', label: 'Payroll what-if', hint: 'Try an increment or a new allowance before you apply it', link: M + 'salary-options/what-if', icon: 'science', perms: ['add_payrollrun', 'change_payrollrun'] },   // v1.50.0
            { label: 'Loans – balances and schedule', hint: 'Top-up, new instalment, pause, early settlement', link: M + 'salary-options/loans', icon: 'credit_score', perms: ['view_loanapplication', 'change_loanapplication'] },   // v1.49.0
            { country: 'feat:hrms.adv_payroll', label: 'Recoveries', hint: 'Accommodation, transport, uniforms, damage – any deduction recovered month by month', link: M + 'salary-options/recoveries', icon: 'savings', perms: ['view_payrollrun', 'change_payrollrun', 'view_employeesalarystructure', 'change_employeesalarystructure'] },   // v1.63.0 (item 28)
            { country: 'feat:hrms.adv_payroll', label: 'Salary splits', hint: 'One salary through two accounts or part in cash – WPS for the UAE part', link: M + 'salary-options/pay-splits', icon: 'call_split', perms: ['view_payrollrun', 'change_payrollrun', 'change_emp_master', 'view_employeesalarystructure'] },   // v1.63.0 (item 27)
            { country: 'feat:hrms.adv_payroll', label: 'Payroll health check', hint: 'Before a run: no salary, no Basic, no payroll rule, amounts of 0, employees left out', link: M + 'salary-options/payroll-health', icon: 'health_and_safety', perms: ['view_payslip', 'view_payrollrun', 'add_payrollrun'] },   // v1.73.7
          ] },
          { title: 'Setup', collapsed: true, items: [
            // v1.73.7 clearer names: Salary items (was Salary components), Salary templates (was Salary structures), Payroll rules (was Pay structure)
            // v1.79.8 (#209): the agreed order – rules, categories, components, templates, statutory, approvals, notifications, controls
            { label: 'Payroll rules', hint: 'Per group: cut-off for leave and overtime, salary for the whole month, pay date, salary days', link: M + 'salary-options/pay-structure', icon: 'schema', perms: ['view_paystructure', 'change_paystructure'] },   // v1.79.8 (#209) first in Setup, new screen
            { label: 'Payroll categories', hint: 'Basic, Housing … and your own – report columns, gratuity, pension, WPS', link: M + 'salary-options/payroll-categories', icon: 'label', perms: ['view_salarycomponent', 'view_payslip', 'manage_payrollcategory'] },
            { label: 'Salary components', hint: 'Basic, allowances, deductions – the lines of a payslip', link: M + 'salary-options/salary', icon: 'extension', perms: ['view_salarycomponent'] },
            { label: 'Salary templates', hint: 'The salary components a group gets, with defaults – amount, % of Basic, % of the total, balance', link: M + 'salary-options/salary-structure', icon: 'account_tree', perms: ['view_salarycomponent'] },
            { country: 'feat:hrms.statutory', label: 'Statutory schemes', hint: 'Social security, PF, ESI, tax of the company country', link: M + 'salary-options/statutory-schemes', icon: 'account_balance', perms: ['view_salarycomponent', 'change_payrollplussettings'] },   // v1.31.0
            { country: 'feat:hrms.approvals', label: 'Approval levels', link: M + 'salary-options/payroll-approval-level', icon: 'approval', perms: ['view_payslipcommonworkflow'] },
            { country: 'feat:hrms.approvals', label: 'Approval rules', hint: 'Payslip, loan and advance approval levels, escalation and payroll approval flows', link: M + 'automation/app/payroll/approvals', icon: 'rule', perms: PAY_APR },   // v1.67.21 (item 1.62.8)
            { country: 'feat:hrms.adv_payroll', label: 'Notifications', hint: 'Payroll e-mail templates and the rules that notify', link: M + 'automation/app/payroll/notifications', icon: 'notifications', perms: PAY_NTF },
            { label: 'Payroll controls', hint: 'Segregation of duties, WPS and settlement deadlines', link: M + 'salary-options/payroll-controls', icon: 'admin_panel_settings', perms: ['change_payrollplussettings', 'view_payrollplussettings', 'change_payrollrun'] },   // v1.18.0; v1.106.7 always shown (segregation of duties is on by default)
            { label: 'Legal rates', hint: 'Legal figures by date – GPSSA rates and limits; law changes from a date', link: M + 'salary-options/legal-rates', icon: 'gavel', perms: ['view_salarycomponent', 'change_payrollplussettings'] },   // v1.59.0
            { country: 'feat:hrms.statutory', label: 'Branch pension schemes', hint: 'GPSSA or ADPF for UAE nationals; DIFC DEWS instead of gratuity – per branch', link: M + 'salary-options/branch-pension-schemes', icon: 'account_tree', perms: ['view_salarycomponent', 'change_payrollplussettings', 'view_payrollrun'] },   // v1.62.11 (item 229)
            { label: 'End of service settings', hint: 'Gratuity daily wage, service days, leave salary, final salary month by month, air ticket', link: M + 'salary-options/eos-settings', icon: 'rule', perms: ['change_payrollplussettings', 'view_payrollplussettings', 'view_exitsettlement', 'change_exitsettlement'] },   // v1.62.11 (EOS settings)
            { label: 'Loan and advance settings', hint: 'Monthly deduction limit, advance limits, recovery at exit, loan journals', link: M + 'salary-options/loan-settings', icon: 'percent', perms: ['change_payrollplussettings', 'view_payrollplussettings', 'change_payrollrun', 'change_loanapplication'] },   // v1.67.11 (loans)
          ] },
        ],
      },
      {
        key: 'expense', label: 'Expenses', icon: 'receipt_long', link: M + 'expense-options', parents: ['expense-options'],   // v1.11.0
      },
      {
        key: 'benefits', label: 'Loans & Benefits', icon: 'savings', parents: ['loan-sidebar', 'air-ticket-options'],
        sections: [
          { title: 'Loans', items: [
            { label: 'Loan requests', link: M + 'loan-sidebar/loan-application', icon: 'request_quote', perms: ['view_loanapplication'], country: 'app:payroll' },
            { label: 'Loan approvals', link: M + 'loan-sidebar/loan-approval', icon: 'fact_check', perms: ['view_loanapproval', 'approver_loanapproval'], country: 'app:payroll' },
            { label: 'Loan repayments', link: M + 'loan-sidebar/loan-repayment', icon: 'price_check', perms: ['view_loanrepayment'], country: 'app:payroll' },
          ] },
          { title: 'Advance salary', items: [
            { label: 'Advance requests', link: M + 'salary-options/advance-salary-request', icon: 'request_quote', perms: ['view_advancesalaryrequest'], country: 'app:payroll' },
            { label: 'Advance approvals', link: M + 'salary-options/advance-salary-approvals', icon: 'fact_check', perms: ['view_advancesalaryapproval', 'approver_advancesalaryapproval'], country: 'app:payroll' },
          ] },
          { title: 'Air tickets', items: [
            { country: 'feat:hrms.air_tickets', label: 'Air ticket requests', link: M + 'air-ticket-options/airticket-request', icon: 'flight_takeoff', perms: ['view_airticketrequest'] },
            { country: 'feat:hrms.air_tickets', label: 'Air ticket approvals', link: M + 'air-ticket-options/airticket-approvals', icon: 'fact_check', perms: ['view_airticketapproval', 'approver_airticketapproval'] },
            { country: 'feat:hrms.air_tickets', label: 'Air ticket allocation', link: M + 'air-ticket-options/airticket-allocation', icon: 'confirmation_number', perms: ['view_airticketallocation'] },
          ] },
          { title: 'Loan setup', collapsed: true, items: [
            { label: 'Loan types', link: M + 'loan-sidebar/loan-type', icon: 'account_balance', perms: ['view_loantype'], country: 'app:payroll' },
            { label: 'Approval levels', link: M + 'loan-sidebar/loan-approval-level', icon: 'approval', perms: ['view_loancommonworkflow'], country: 'app:payroll,feat:hrms.approvals' },
            { label: 'Escalation', link: M + 'loan-sidebar/loan-escalation', icon: 'trending_up', perms: ['view_loan_escalation'], country: 'app:payroll,feat:hrms.approvals' },
          ] },
          { title: 'Advance salary setup', collapsed: true, items: [
            { country: 'feat:hrms.approvals', label: 'Approval levels', link: M + 'salary-options/advance-salary-approval-level', icon: 'approval', perms: ['view_advancecommonworkflow'] },
            { country: 'feat:hrms.approvals', label: 'Escalation', link: M + 'salary-options/advance-salary-escalation', icon: 'trending_up', perms: ['view_advsalary_escalation'] },
          ] },
          { title: 'Air ticket setup', collapsed: true, items: [
            { country: 'feat:hrms.air_tickets', label: 'Policy', link: M + 'air-ticket-options/air-ticket-policy', icon: 'policy', perms: ['view_airticketpolicy'] },
            { country: 'feat:hrms.air_tickets', label: 'Rules', link: M + 'air-ticket-options/airticket-rule', icon: 'gavel', perms: ['view_airticketrule'] },
            { country: 'feat:hrms.air_tickets', label: 'Air ticket settings', hint: 'Provision, probation, family and fares, accrual and lapse, request checks, overlapping policies', link: M + 'air-ticket-options/air-ticket-rules', icon: 'tune', perms: ['view_airticketpolicy', 'change_airticketpolicy', 'view_airticketallocation'] },   // v1.66.0 (items 118–123)
            { country: 'feat:hrms.approvals', label: 'Approval levels', link: M + 'air-ticket-options/airticket-approval-level', icon: 'approval', perms: ['view_airticketworkflow'] },
            { country: 'feat:hrms.approvals', label: 'Escalation', link: M + 'air-ticket-options/airticket-escalation', icon: 'trending_up', perms: ['view_airticket_escalation'] },
          ] },
        ],
      },
    ],
  },
  {
    title: 'Operations', apps: [
      {
        country: 'feat:hrms.hr_assets', key: 'assets', label: 'Assets', icon: 'inventory_2', link: M + 'asset-plus', parents: ['asset-plus', 'asset-options'],   // v1.12.0
        sections: [
          { title: 'My assets', items: [
            { label: 'My assets', link: M + 'asset-plus/my-assets', icon: 'badge' },
          ] },
          { title: 'Daily work', items: [
            { label: 'Home', link: M + 'asset-plus/home', icon: 'home', perms: ['view_asset'] },
            { label: 'Asset register', link: M + 'asset-plus/register', icon: 'inventory_2', perms: ['view_asset'] },
            { label: 'Allocations', link: M + 'asset-plus/allocations', icon: 'assignment_ind', perms: ['view_assetallocation'] },
            { label: 'Transfers', link: M + 'asset-plus/transfers', icon: 'swap_horiz', perms: ['view_assetallocation', 'view_assettransfer'] },
            { label: 'Returns', link: M + 'asset-plus/returns', icon: 'keyboard_return', perms: ['view_assetallocation'] },
            { label: 'Maintenance', link: M + 'asset-plus/maintenance', icon: 'build', perms: ['view_asset', 'view_maintenancerecord'] },
            { label: 'Asset requests', link: M + 'asset-options/asset-request', icon: 'request_quote', perms: ['view_assetrequest'] },
          ] },
          { title: 'Incidents & exits', items: [
            { label: 'Damage', link: M + 'asset-plus/damages', icon: 'report_problem', perms: ['view_asset', 'view_assetdamage'] },
            { label: 'Lost / stolen', link: M + 'asset-plus/losses', icon: 'location_off', perms: ['view_asset', 'view_assetloss'] },
            { label: 'Disposals', link: M + 'asset-plus/disposals', icon: 'delete_sweep', perms: ['view_asset', 'view_assetdisposal'] },
            { label: 'Recoveries', link: M + 'asset-plus/recoveries', icon: 'payments', perms: ['view_asset', 'view_payrollrun'] },
            { label: 'Exit clearance', link: M + 'asset-plus/clearance', icon: 'how_to_reg', perms: ['view_assetallocation', 'view_endofservice'] },
            { label: 'Signed hand-over forms', hint: 'Issue and return forms the employee signs (from HR operations)', link: HO + 'r/handover', icon: 'assignment_turned_in', perms: ['view_assetallocation', ...HO_ALL] },   // v1.62.0 talent-ops
          ] },
          { title: 'Approvals', items: [
            { label: 'Asset request approvals', link: M + 'asset-options/asset-approval', icon: 'fact_check', perms: ['view_assetapproval', 'approver_assetapproval'] },
          ] },
          { title: 'Setup', collapsed: true, items: [
            { label: 'Asset settings & codes', link: M + 'asset-plus/settings', icon: 'tune', perms: ['view_assettype'] },
            { label: 'Asset types', link: M + 'asset-options/asset-type', icon: 'category', perms: ['view_assettype'] },
            { label: 'Asset form designer', link: M + 'settings/asset-udf', icon: 'dynamic_form', perms: ['view_assetcustomfield'] },
            { label: 'Field help', link: M + 'settings/field-help', icon: 'help_center' },      // v1.16.0
            { label: 'Approval levels', link: M + 'asset-options/asset-approval-level', icon: 'approval', perms: ['view_assetapprovallevel'] },
            { label: 'Escalation', link: M + 'asset-options/asset-escalation', icon: 'trending_up', perms: ['view_asset_escalation'] },
          ] },
        ],
      },
    ],
  },
  {
    title: 'AI assistants', apps: [   // v1.37.0: built-in assistants on the company's own records – advise, never decide
      { country: 'feat:hrms.ai', key: 'ai', label: 'AI assistants', icon: 'auto_awesome', parents: ['zeo-ai', 'ask-zeo'], sections: [
        { title: 'Assistants', items: [
          { label: 'Ask ZEO', hint: 'Questions in plain words, how-to help, explanations, checks and the guided payroll – English and Arabic', link: M + 'ask-zeo', icon: 'forum' },   // v1.71.0
          { label: 'Payroll auditor', hint: 'Unusual changes, duplicates, missing deductions – before approval', link: M + 'zeo-ai/payroll', icon: 'fact_check', perms: ['view_payrollrun', 'change_payrollrun'] },
          { label: 'Attendance & shifts', hint: 'Repeated lates, coverage gaps, overtime forecast, replacements, roster', link: M + 'zeo-ai/attendance', icon: 'schedule' },
          { label: 'Recruitment', hint: 'CV reading, skill match, job descriptions, interview questions, time-to-hire', link: M + 'zeo-ai/recruitment', icon: 'person_search', perms: ['view_candidate', 'view_application', 'view_jobopening'] },
          { label: 'Performance & development', hint: 'Review summaries, skill gaps, courses, objectives, development plans', link: M + 'zeo-ai/performance', icon: 'school' },
          { label: 'Workforce analytics', hint: 'Headcount and budget forecasts, turnover hot-spots, hiring needs, cost comparison, questions', link: M + 'zeo-ai/workforce', icon: 'insights' },
        ] },
        { title: 'Setup', collapsed: true, items: [
          { label: 'Assistant settings', hint: 'Thresholds and approval gate', link: M + 'zeo-ai/settings', icon: 'tune', perms: ['change_payrollrun', 'view_payrollrun'] },
          { label: 'External AI (optional)', link: M + 'settings/ai-settings', icon: 'smart_toy', perms: ['*admin'] },
        ] },
      ] },
    ],
  },
  {
    title: 'Talent', apps: [
      { country: 'feat:hrms.performance', key: 'performance', label: 'Performance', icon: 'speed', link: M + 'performance-options', parents: ['performance-options'], perms: ['view_kpi', 'view_appraisalcycle', 'view_goalsheet', 'view_appraisaltemplate'] },
      { country: 'feat:hrms.recruitment', key: 'recruitment', label: 'Recruitment', icon: 'person_add', link: M + 'recruitment-options', parents: ['recruitment-options'], perms: ['view_manpowerrequisition', 'view_jobopening', 'view_candidate'] },
      { country: 'feat:hrms.learning', key: 'learning', label: 'Learning', icon: 'school', link: M + 'learning-options', parents: ['learning-options'] },   // v1.11.0: everyone (My learning); pages check rights
    ],
  },
  {
    // v1.38.1: the People app (1.36.0) inside HRMS – benefits, surveys, recognition, forms, e-signature, 360°; shown while the app is on
    title: 'Benefits & engagement', apps: [
      { key: 'people', label: 'People', icon: 'diversity_3', parents: ['zeo-people'], country: 'app:people', sections: [
        { title: 'Overview', items: [
          { label: 'People home', hint: 'Figures, my signatures, reviews, surveys, benefits', link: PP + 'home', icon: 'home' },
          { label: 'Recognition wall', hint: 'Thank colleagues, points, leaders', link: PP + 'wall', icon: 'emoji_events' },
          { label: 'Chat', hint: 'Messages with colleagues', link: PP + 'chat', icon: 'chat' },
        ] },
        { title: 'Benefits', items: [
          { label: 'Benefit plans', hint: 'Medical, life, allowances, wellness', link: PP + 'r/benefit_plan', icon: 'health_and_safety', country: 'feat:people.benefits' },
          { label: 'Enrolments', hint: 'Who is in which plan', link: PP + 'r/enrolment', icon: 'how_to_reg', country: 'feat:people.benefits' },
          { label: 'Claims', hint: 'Reimbursements – approve, pay in payroll', link: PP + 'r/claim', icon: 'receipt_long', country: 'feat:people.benefits' },
          { label: 'Insurer member file', hint: 'Members and changes of a medical plan for the insurer (Excel / CSV)', link: PP + 'insurer-file', icon: 'badge', perms: ['ppl_manager', 'ppl_benefits'] },   // v1.61.0
        ] },
        { title: 'Surveys and recognition', items: [
          { label: 'Surveys', hint: 'Engagement, pulse, onboarding, exit, eNPS', link: PP + 'r/survey', icon: 'poll', country: 'feat:people.surveys' },
          { label: 'Recognitions', hint: 'All recognitions, approvals', link: PP + 'r/recognition', icon: 'star', country: 'feat:people.recognition' },
          { label: 'Rewards', hint: 'Points redeemed', link: PP + 'r/reward', icon: 'card_giftcard', country: 'feat:people.recognition' },
        ] },
        { title: 'Forms and signatures', items: [
          { label: 'Forms', hint: 'Fill a form', link: PP + 'forms', icon: 'dynamic_form' },
          { label: 'Form submissions', hint: 'Approve, see what was sent', link: PP + 'r/form_submission', icon: 'inbox', country: 'feat:people.forms' },
          { label: 'Signatures', hint: 'Letters, offers, policies to sign', link: PP + 'r/sign_request', icon: 'draw', country: 'feat:people.esign' },
        ] },
        { title: 'Objectives (OKR)', items: [   // v1.67.26 (item 235)
          { label: 'Objectives and key results', hint: 'Company, department and personal objectives – how they support each other, progress', link: PP + 'okr-tree', icon: 'track_changes' },
          { label: 'Objectives', hint: 'Every objective – new, activate, close', link: PP + 'r/okr', icon: 'flag', country: 'feat:people.goals' },
          { label: 'Key results', hint: 'Check in: the current value and confidence', link: PP + 'r/key_result', icon: 'speed', country: 'feat:people.goals' },
        ] },
        { title: '360° and development', items: [
          { label: '360° reviews', hint: 'Self, manager, peers, reports', link: PP + 'r/review_360', icon: '360', country: 'feat:people.reviews' },
          { label: 'Development plans', hint: 'Actions, mentor, progress', link: PP + 'r/development_plan', icon: 'trending_up', country: 'feat:people.reviews' },
        ] },
        { title: 'Setup', collapsed: true, items: [
          { label: 'People setup', hint: 'Industry pack, points, e-signature, chat retention, 360° weights, roles', link: PP + 'setup', icon: 'tune', perms: ['ppl_manager'] },
          { label: 'Awards', hint: 'Award types and points', link: PP + 'r/award', icon: 'military_tech', perms: ['ppl_manager'], country: 'feat:people.recognition' },
          { label: 'Competencies', hint: 'What is rated, levels 1–5', link: PP + 'r/competency', icon: 'psychology', perms: PP_HR, country: 'feat:people.reviews' },
          { label: 'Form templates', hint: 'Build forms', link: PP + 'r/form_template', icon: 'design_services', perms: PP_HR, country: 'feat:people.forms' },
        ] },
      ] },
      // v1.48.0 HR operations (always on): disciplinary and grievance cases, exit interviews, document renewals, PRO services, asset handovers
      { country: 'feat:hrms.hr_ops', key: 'hrops', label: 'HR operations', icon: 'gavel', parents: ['zeo-hr'], sections: [
        { title: 'Overview', items: [
          { label: 'HR operations home', hint: 'Open cases, renewals, PRO services, handovers to sign', link: HO + 'home', icon: 'home', perms: HO_ALL },
          { label: 'Document expiry hub', hint: 'Passports, visas, IDs, labour cards, insurance – expired and expiring, start renewals', link: HO + 'hub', icon: 'event_busy', perms: HO_ALL },
          { label: 'My notices and decisions', hint: 'Show-cause notices, hearings and decisions sent to me', link: HO + 'my-cases', icon: 'mark_email_read' },
        ] },
        { title: 'Helpdesk', items: [   // v1.51.0
          { label: 'HR helpdesk', hint: 'Questions from employees – answer and solve on time', link: HO + 'r/ticket', icon: 'support_agent', perms: HO_ALL },
          { label: 'Knowledge base (articles)', hint: 'Answers HR writes once – policies, how-tos; employees search them', link: HO + 'r/kb', icon: 'menu_book', perms: HO_ALL },   // v1.67.26 (item 236)
          { label: 'HR knowledge base', hint: 'Search the answers from HR', link: M + 'self-service/knowledge-base', icon: 'help_center' },
          { label: 'Ask HR', hint: 'My questions to HR', link: M + 'self-service/hr-help', icon: 'contact_support' },
        ] },
        { title: 'Employee relations', items: [
          { label: 'Disciplinary cases', hint: 'Investigation, show-cause, hearing, decision, appeal', link: HO + 'r/case', icon: 'gavel', perms: HO_ALL },
          { label: 'Exit interviews', hint: 'Leavers answer, reasons, rehire', link: HO + 'r/exit_interview', icon: 'logout', perms: HO_ALL },
        ] },
        { title: 'PRO and documents', items: [
          { label: 'PRO services', hint: 'Visas, IDs, labour cards, medicals, licences – steps and fees', link: HO + 'r/pro', icon: 'account_balance', perms: HO_ALL },
          { label: 'Document renewals', hint: 'Renewals in progress and done', link: HO + 'r/renewal', icon: 'autorenew', perms: HO_ALL },
        ] },
        { title: 'Assets', items: [
          // v1.62.0 talent-ops: asset issue and return run in Assets (the master); the signed forms stay reachable from there
          { label: 'Asset issue and return', hint: 'In Assets: allocations, returns, exit clearance and the signed hand-over forms', link: M + 'asset-plus/allocations', icon: 'assignment_turned_in', perms: HO_ALL },
        ] },
        { title: 'Assignments and matrix', items: [   // v1.58.0
          { label: 'Assignments and matrix', hint: 'Who works where, share of time, FTE by department, ending soon', link: HO + 'assignments', icon: 'account_tree', perms: HO_ALL },
          { label: 'Assignments and secondments', hint: 'Secondments, second roles, projects, acting roles – share, manager, dates', link: HO + 'r/assignment', icon: 'swap_horiz' },
          { label: 'Functional managers', hint: 'Dotted-line managers: approvals, My team, appraisal input', link: HO + 'r/matrix', icon: 'call_split', perms: HO_ALL },
          { label: 'Functional reviews', hint: 'Your input on the appraisals of your dotted-line staff', link: HO + 'r/functional_review', icon: 'rate_review' },
        ] },
        { title: 'Setup', collapsed: true, items: [
          { label: 'HR operations setup', hint: 'Renewal days, PRO, fine and suspension limits, exit interviews, roles', link: HO + 'setup', icon: 'tune', perms: ['hro_manager'] },
          { label: 'Helpdesk categories', hint: 'What employees ask about, answer and solution times, who gets it', link: HO + 'r/hd_category', icon: 'category', perms: HO_ALL },   // v1.51.0
        ] },
      ] },
    ],
  },
  {
    title: 'Reports & setup', apps: [
      {
        key: 'reports', label: 'Reports', icon: 'query_stats', parents: ['report-options'],
        sections: [
          { title: 'Overview', items: [   // v1.62.0 reports: the report home (search, favourites, recently run, role packs)
            { label: 'Reports home', hint: 'Search every report, favourites, recently run and the reports to start with', link: M + 'report-options/home', icon: 'home', perms: ['view_report', 'view_emp_master', 'view_leavereport', 'view_attendancereport', 'view_payslip', 'view_payrollrun', 'view_asset', 'view_goalsheet', 'view_jobopening', 'view_doc_report', 'view_lvbalancereport', ...PP_STAFF] },
          ] },
          { title: 'People', collapsed: true, items: [
            { label: 'Employees', link: M + 'report-options/r/employees', icon: 'badge', perms: ['view_report', 'view_emp_master'] },
            { label: 'Headcount and turnover', link: M + 'report-options/r/headcount', icon: 'groups', perms: ['view_report', 'view_emp_master'] },
            { label: 'Joiners and leavers', link: M + 'report-options/r/joiners-leavers', icon: 'sync', perms: ['view_report', 'view_emp_master'] },
            { label: 'Probation due', link: M + 'report-options/r/probation', icon: 'hourglass_empty', perms: ['view_report', 'view_emp_master'] },
            { label: 'Birthdays and anniversaries', link: M + 'report-options/r/birthdays', icon: 'celebration', perms: ['view_report', 'view_emp_master'] },
            { label: 'Documents and expiry', link: M + 'report-options/r/documents', icon: 'folder_shared', perms: ['view_doc_report', 'view_emp_documents'] },
            { label: 'Headcount by location', link: M + 'report-options/r/location', icon: 'location_on', perms: ['view_report', 'view_emp_master'] },
            { label: 'Employee demographics', link: M + 'report-options/r/demographics', icon: 'diversity_3', perms: ['view_report', 'view_emp_master'] },
            { label: 'Turnover trend (monthly)', link: M + 'report-options/r/turnover-trend', icon: 'show_chart', perms: ['view_report', 'view_emp_master'] },
          ] },
          { title: 'Leave & attendance', collapsed: true, items: [
            { label: 'Leave requests', link: M + 'report-options/r/leave', icon: 'event_busy', perms: ['view_leavereport', 'view_employee_leave_request'] },
            { label: 'Leave approvals', link: M + 'report-options/r/leave-approvals', icon: 'event_available', perms: ['view_leaveapprovalreport', 'view_leaveapproval'] },
            { label: 'Leave statement', link: M + 'report-options/r/leave-statement', icon: 'receipt_long', perms: ['view_lvbalancereport', 'view_emp_leave_balance'] },
            { label: 'Employee leave statement', hint: 'One employee, one year – print or PDF', link: M + 'report-options/employee-leave-statement', icon: 'description', perms: ['view_lvbalancereport', 'view_emp_leave_balance'] },   // v1.69.0
            { label: 'Leave encashment', link: M + 'report-options/r/leave-encashment', icon: 'payments', perms: ['view_leaveencashment', 'view_lvbalancereport'] },
            { label: 'Leave balance', link: M + 'report-options/r/leave-balance', icon: 'account_balance_wallet', perms: ['view_lvbalancereport', 'view_emp_leave_balance'] },
            { label: 'Attendance summary (monthly)', link: M + 'report-options/r/attendance-summary', icon: 'table_chart', perms: ['view_attendancereport', 'view_attendance'] },
            { label: 'Attendance (daily)', link: M + 'report-options/r/attendance', icon: 'fact_check', perms: ['view_attendancereport', 'view_attendance'] },
            { label: 'Attendance register', link: M + 'report-options/r/attendance-register', icon: 'grid_on', perms: ['view_attendancereport', 'view_attendance'] },   // v1.16.0
            { label: 'Overtime summary', link: M + 'report-options/r/overtime-summary', icon: 'more_time', perms: ['view_employeeovertime', 'view_attendancereport'] },   // v1.16.0
            { label: 'Late-in / early-out requests', link: M + 'report-options/r/late-early', icon: 'schedule', perms: ['view_lateinearlyoutrequest', 'view_attendancereport'] },
            { label: 'Absence', link: M + 'report-options/r/absence', icon: 'person_off', perms: ['view_attendancereport', 'view_attendance'] },
            { label: 'Leave by department', link: M + 'report-options/r/department-leave', icon: 'corporate_fare', perms: ['view_leavereport', 'view_employee_leave_request'] },
            { label: 'Late arrivals and early departures', link: M + 'report-options/r/att-late-early', icon: 'alarm', perms: ['view_attendance', 'view_attendancereport'] },   // v1.12.0
            { label: 'Missing punches (rules)', link: M + 'report-options/r/att-missing-punch', icon: 'running_with_errors', perms: ['view_attendance', 'view_attendancereport'] },   // v1.12.0
            { label: 'Attendance corrections', link: M + 'report-options/r/att-corrections', icon: 'edit_calendar', perms: ['view_attendance', 'view_attendancereport'] },   // v1.12.0
            { country: 'feat:hrms.shifts', label: 'Shift roster', link: M + 'report-options/r/shift-roster', icon: 'calendar_view_week', perms: ['view_rosterperiod', 'view_shift'] },   // v1.12.0
            { country: 'feat:hrms.shifts', label: 'Shift requests', link: M + 'report-options/r/shift-requests', icon: 'swap_horiz', perms: ['view_shiftrequest', 'view_shift'] },   // v1.12.0
            { label: 'Daily leave status', link: M + 'report-options/r/leave-on-day', icon: 'event_busy', perms: ['view_leavereport', 'view_employee_leave_request'] },   // v1.67.27 (item 240)
            { label: 'Expected vs worked hours', link: M + 'report-options/r/expected-hours', icon: 'timelapse', perms: ['view_attendancereport', 'view_attendance'] },   // v1.67.27 (item 240)
            { label: 'Office vs remote', link: M + 'report-options/r/office-remote', icon: 'home_work', perms: ['view_attendancereport', 'view_attendance'] },   // v1.67.27 (item 241)
            { label: 'Bradford factor', link: M + 'report-options/r/bradford', icon: 'sick', perms: ['view_attendancereport', 'view_employee_leave_request'] },   // v1.67.26 (item 236); v1.67.27 moved from the Shift planner menu to Reports › Leave & attendance
          ] },
          { title: 'Payroll', collapsed: true, items: [
            { label: 'Payroll register', link: M + 'report-options/r/payroll-register', icon: 'receipt_long', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Payroll by department', link: M + 'report-options/r/payroll-department', icon: 'account_tree', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.16.0
            { label: 'Payroll summary by component', link: M + 'report-options/r/payroll-components', icon: 'view_column', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.16.0
            { label: 'Bank / WPS transfer list', link: M + 'report-options/r/bank-transfer', icon: 'account_balance', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.16.0
            { label: 'Payroll month over month', link: M + 'report-options/r/payroll-mom', icon: 'compare_arrows', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.16.0
            { label: 'Payslip status', link: M + 'report-options/r/payslip-status', icon: 'fact_check', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.16.0
            { label: 'WPS salary file data', link: M + 'report-options/r/wps', icon: 'account_balance', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,wps_sif' },   // v1.14.0
            { label: 'Salary by employee', link: M + 'report-options/r/salary', icon: 'payments', perms: ['view_employeesalarystructure', 'view_payslip'], country: 'app:payroll' },
            { label: 'Salary revisions', link: M + 'report-options/r/salary-revisions', icon: 'trending_up', perms: ['view_salaryrevisionhistory', 'view_employeesalarystructure'], country: 'app:payroll' },
            { label: 'Gratuity accrual', link: M + 'report-options/r/gratuity', icon: 'savings', perms: ['view_employeesalarystructure', 'view_payslip'], country: 'app:payroll,gratuity' },   // v1.14.0
            { label: 'Leave liability', link: M + 'report-options/r/leave-liability', icon: 'weekend', perms: ['view_employeesalarystructure', 'view_payslip'], country: 'app:payroll' },
            { label: 'Loans outstanding', link: M + 'report-options/r/loans', icon: 'request_quote', perms: ['view_loanapplication'], country: 'app:payroll' },
            { label: 'Advance salary', link: M + 'report-options/r/advances', icon: 'price_check', perms: ['view_advancesalaryrequest'], country: 'app:payroll' },
            { label: 'Air tickets', link: M + 'report-options/r/air-tickets', icon: 'flight_takeoff', perms: ['view_airticketallocation', 'view_airticketrequest'], country: 'app:payroll,feat:hrms.air_tickets' },
            { label: 'Allowance register', link: M + 'report-options/r/allowance-register', icon: 'add_card', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Deduction register', link: M + 'report-options/r/deduction-register', icon: 'remove_circle_outline', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Overtime pay', link: M + 'report-options/r/overtime-pay', icon: 'more_time', perms: ['view_payslip', 'view_employeeovertime'], country: 'app:payroll' },
            { label: 'Payroll cost (employer)', link: M + 'report-options/r/payroll-cost', icon: 'account_balance_wallet', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Department cost', link: M + 'report-options/r/department-cost', icon: 'pie_chart', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Payroll variance', link: M + 'report-options/r/payroll-variance', icon: 'compare_arrows', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },
            { label: 'Statutory bonus (India)', link: M + 'report-options/r/in-bonus', icon: 'savings', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,pack:IN' },   // v1.73.22 (item 153)
            { label: 'Minimum wage check (India)', link: M + 'report-options/r/in-min-wage', icon: 'rule', perms: ['view_employeesalarystructure', 'view_payslip'], country: 'app:payroll,pack:IN' },   // v1.73.22
            { label: 'WPS payment status', link: M + 'report-options/r/wps-status', icon: 'event_available', perms: ['view_payrollrun'], country: 'app:payroll' },   // v1.18.0
            { label: 'Accrued components', link: M + 'report-options/r/accruals', icon: 'hourglass_bottom', perms: ['view_payrollrun', 'view_payslip'], country: 'app:payroll' },   // v1.62.7 (item 18)
            { label: 'Data for payroll', link: M + 'report-options/r/payroll-inputs', icon: 'checklist', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 238)
            { label: 'Loss of pay summary', link: M + 'report-options/r/lop-summary', icon: 'money_off', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 238)
            { label: 'Social security summary', link: M + 'report-options/r/social-security', icon: 'shield', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.statutory' },   // v1.67.27 (item 238)
            { label: 'Payroll liability summary', link: M + 'report-options/r/payroll-liability', icon: 'account_balance', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 239)
            { label: 'Payroll journal', link: M + 'report-options/r/payroll-journal', icon: 'menu_book', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 239)
            { label: 'Salary withhold', link: M + 'report-options/r/salary-holds', icon: 'pause_circle', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 242)
            { label: 'DIFC DEWS contributions', link: M + 'report-options/r/dews', icon: 'savings', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.statutory' },   // v1.67.27 (item 242)
            { label: 'ADPF pension contributions', link: M + 'report-options/r/adpf', icon: 'savings', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.statutory' },   // v1.67.27
            { label: 'Salary bands', link: M + 'report-options/r/salary-bands', icon: 'stacked_bar_chart', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.67.27 (item 241)
            { label: 'Commission', link: M + 'report-options/r/commission', icon: 'percent', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.variable_pay' },   // v1.68.0
            { label: 'Retention bonuses', link: M + 'report-options/r/retention-bonus', icon: 'redeem', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.variable_pay' },   // v1.68.0
            { label: 'Service charge shares', link: M + 'report-options/r/service-charge', icon: 'room_service', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.variable_pay' },   // v1.68.0
            { label: 'ILOE unemployment insurance', link: M + 'report-options/r/iloe-status', icon: 'umbrella', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.statutory' },   // v1.68.0
            { label: 'Emiratisation and Nafis', link: M + 'report-options/r/emiratisation', icon: 'flag', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll,feat:hrms.statutory' },   // v1.68.0
            { label: 'Cost to company', link: M + 'report-options/r/cost-to-company', icon: 'request_quote', perms: ['view_payslip', 'view_payrollrun'], country: 'app:payroll' },   // v1.68.0
          ] },
          { title: 'Requests, exits & assets', collapsed: true, items: [
            { label: 'General requests', link: M + 'report-options/r/general-requests', icon: 'assignment', perms: ['view_generalrequestreport', 'view_generalrequest'] },
            { label: 'Resignations and end of service', link: M + 'report-options/r/exits', icon: 'logout', perms: ['view_employeeresignation', 'view_endofservice'] },
            { label: 'Final settlements', link: M + 'report-options/r/final-settlements', icon: 'request_quote', perms: ['view_exitsettlement', 'view_endofservice'] },   // v1.18.0
            { country: 'feat:hrms.hr_assets', label: 'Asset transactions', link: M + 'report-options/r/asset-transactions', icon: 'assignment_return', perms: ['view_assettransactionreport', 'view_assetallocation'] },
            { country: 'feat:hrms.hr_assets', label: 'Asset register', link: M + 'report-options/r/asset-register', icon: 'inventory_2', perms: ['view_asset'] },   // v1.12.0
            { country: 'feat:hrms.hr_assets', label: 'Maintenance due', link: M + 'report-options/r/asset-maintenance-due', icon: 'build', perms: ['view_asset'] },   // v1.12.0
            { country: 'feat:hrms.hr_assets', label: 'Asset verification due', link: M + 'report-options/r/asset-verification', icon: 'fact_check', perms: ['view_asset'] },   // v1.18.0
            { country: 'feat:hrms.hr_assets', label: 'Assets by employee', link: M + 'report-options/r/assets-by-employee', icon: 'badge', perms: ['view_asset'] },   // v1.12.0
            { country: 'feat:hrms.hr_assets', label: 'Damage and loss recovery', link: M + 'report-options/r/asset-recovery', icon: 'payments', perms: ['view_asset'] },   // v1.12.0
            { country: 'feat:hrms.hr_assets', label: 'Disposals – gain / loss', link: M + 'report-options/r/asset-disposals', icon: 'delete_sweep', perms: ['view_asset'] },   // v1.12.0
          ] },
          { title: 'Talent', collapsed: true, items: [
            { country: 'feat:hrms.performance', label: 'Appraisal results', link: M + 'report-options/r/appraisals', icon: 'star_half', perms: ['view_goalsheet', 'view_appraisaloutcome'] },
            { country: 'feat:hrms.recruitment', label: 'Recruitment pipeline', link: M + 'report-options/r/recruitment', icon: 'person_add', perms: ['view_jobopening', 'view_application'] },
            { country: 'feat:hrms.learning', label: 'Training', link: M + 'report-options/r/training', icon: 'school', perms: ['view_nomination', 'view_trainingsession'] },
            { country: 'feat:hrms.learning', label: 'Certificates and expiry', link: M + 'report-options/r/certificates', icon: 'workspace_premium', perms: ['view_certificate'] },
            { country: 'feat:hrms.recruitment', label: 'Candidates', link: M + 'report-options/r/candidates', icon: 'badge', perms: ['view_candidate', 'view_application'] },
            { country: 'feat:hrms.recruitment', label: 'Time to hire', link: M + 'report-options/r/time-to-hire', icon: 'timer', perms: ['view_application', 'view_offer', 'view_jobopening'] },
            { country: 'feat:hrms.recruitment', label: 'Time to fill', link: M + 'report-options/r/time-to-fill', icon: 'hourglass_bottom', perms: ['view_jobopening', 'view_manpowerrequisition'] },
            { country: 'feat:hrms.recruitment', label: 'Cost per hire', link: M + 'report-options/r/cost-per-hire', icon: 'paid', perms: ['view_jobopening', 'view_offer'] },
            { country: 'feat:hrms.recruitment', label: 'Source effectiveness', link: M + 'report-options/r/source-effectiveness', icon: 'hub', perms: ['view_candidate', 'view_application'] },
            { country: 'feat:hrms.performance', label: 'KPI report', link: M + 'report-options/r/kpi', icon: 'track_changes', perms: ['view_goalsheet', 'view_kpi'] },
            { country: 'feat:hrms.performance', label: 'Goal achievement', link: M + 'report-options/r/goal-achievement', icon: 'flag', perms: ['view_goalsheet'] },
            { country: 'feat:hrms.performance', label: 'Nine-box grid', link: M + 'report-options/r/nine-box', icon: 'grid_view', perms: ['view_goalsheet'] },   // v1.67.27 (item 241)
            { country: 'feat:hrms.learning', label: 'Learning progress', link: M + 'report-options/r/lms-progress', icon: 'school', perms: ['view_course'] },   // v1.67.27 (item 241)
            { country: 'feat:hrms.learning', label: 'Training ratings', link: M + 'report-options/r/training-ratings', icon: 'reviews', perms: ['view_course'] },   // v1.67.27 (item 241)
            { country: 'feat:hrms.hr_ops', label: 'HR helpdesk SLA', link: M + 'report-options/r/helpdesk-sla', icon: 'support_agent', perms: ['view_hrticket'] },   // v1.67.27 (item 240)
            { country: 'feat:hrms.hr_ops', label: 'HR helpdesk trends', link: M + 'report-options/r/helpdesk-trend', icon: 'insights', perms: ['view_hrticket'] },   // v1.67.27 (item 240)
            { label: 'Department performance', link: M + 'report-options/r/department-performance', icon: 'leaderboard', perms: ['view_goalsheet', 'view_appraisaloutcome'] },
          ] },
          { title: 'Benefits and engagement', collapsed: true, items: [   // v1.38.1: the People reports in the HRMS report centre
            { label: 'Benefits cost by plan', link: RC + 'ppl-benefits-cost', icon: 'payments', perms: PP_STAFF, country: 'app:people' },
            { label: 'Survey engagement', link: RC + 'ppl-engagement', icon: 'poll', perms: PP_STAFF, country: 'app:people' },
            { label: 'Recognition leaders', link: RC + 'ppl-recognition-leaders', icon: 'leaderboard', perms: PP_STAFF, country: 'app:people' },
            { label: '360° review summary', link: RC + 'ppl-360-summary', icon: '360', perms: PP_STAFF, country: 'app:people' },
            { label: 'Enrolments', link: RC + 'ppl-enrolment', icon: 'how_to_reg', perms: PP_STAFF, country: 'app:people' },
            { label: 'Claims', link: RC + 'ppl-claim', icon: 'receipt_long', perms: PP_STAFF, country: 'app:people' },
            { label: 'Signatures', link: RC + 'ppl-sign-request', icon: 'draw', perms: PP_STAFF, country: 'app:people' },
            { label: 'Form submissions', link: RC + 'ppl-form-submission', icon: 'inbox', perms: PP_STAFF, country: 'app:people' },
            { label: 'Development plans', link: RC + 'ppl-development-plan', icon: 'trending_up', perms: PP_STAFF, country: 'app:people' },
          ] },
          { title: 'Build and deliver', collapsed: true, items: [   // v1.52.0, v1.53.0
            { country: 'feat:hrms.report_builder', label: 'Report builder', hint: 'Pick a record type, columns, filters and totals – your own report', link: M + 'report-options/builder', icon: 'table_view', perms: ['view_report'] },
            { country: 'feat:hrms.report_builder', label: 'Dashboards', hint: 'Your dashboards made of report cards, private or shared', link: M + 'report-options/dashboards', icon: 'space_dashboard', perms: ['view_report'] },
            { country: 'feat:hrms.report_builder', label: 'Scheduled reports', hint: 'E-mail a report as Excel or CSV every day, week or month', link: M + 'report-options/scheduled', icon: 'schedule_send', perms: ['view_report'] },
          ] },
        ],
      },
      {
        // v1.20.0: HR-only settings (the company-wide ones moved to the Settings app)
        key: 'hrsettings', label: 'HR settings', icon: 'tune',
        sections: [
          { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8)
            { label: 'HR features', hint: 'Switch on the advanced HR features: approval hierarchy, devices, shifts, advanced payroll …', link: M + 'settings/hr-features', icon: 'toggle_on', perms: ['change_companyoption', 'add_companyoption', 'change_emp_master'] },   // v1.75.1
            { country: 'feat:hrms.approvals', label: 'Approval rules', hint: 'Approval levels and escalation of every HR request, and HR approval flows', link: M + 'automation/app/hrms/approvals', icon: 'approval', perms: HR_APR },
            { label: 'Notifications', hint: 'HR e-mail templates, alerts and the rules that notify', link: M + 'automation/app/hrms/notifications', icon: 'notifications', perms: HR_NTF },
          ] },
          { title: 'Notifications', items: [
            { label: 'Doc. expiry alerts', hint: 'Document expiry notifications', link: M + 'settings/notification-settings', icon: 'notifications_active', perms: ['view_notificationsettings'] },
          ] },
          { title: 'E-mail templates', items: [
            { label: 'General request', link: M + 'settings/email-template', icon: 'mail', perms: ['view_emailtemplate'] },
            { label: 'Leave request', link: M + 'settings/leave-template', icon: 'mail', perms: ['view_lvemailtemplate'] },
            { label: 'Late in / early out', link: M + 'settings/latein-earlyout-email-template', icon: 'mail', perms: ['view_latinearlyoutemailtemplate'] },
            { label: 'Document request', link: M + 'settings/document-request-email-template', icon: 'mail', perms: ['view_docrequestemailtemplate'] },
            { label: 'Document expiry', link: M + 'settings/doc-exp-emailtemplate', icon: 'mail', perms: ['view_docexpemailtemplate'] },
            { label: 'Loan request', link: M + 'settings/loan-email-template', icon: 'mail', perms: ['view_loanemailtemplate'] },
            { label: 'Advance salary', link: M + 'settings/advance-salary-emailtemplate', icon: 'mail', perms: ['view_advancesalaryemailtemplate'] },
            { country: 'feat:hrms.air_tickets', label: 'Air ticket', link: M + 'settings/airticket-email-template', icon: 'mail', perms: ['view_airticketemailtemplate'] },
            { country: 'feat:hrms.hr_assets', label: 'Asset request', link: M + 'settings/asset-email-template', icon: 'mail', perms: ['view_assetemailtemplate'] },
            { label: 'Resignation', link: M + 'settings/resignation-email-template', icon: 'mail', perms: ['view_resignationemailtemplate'] },
          ] },
        ],
      },
    ],
  },
  // ================================================================ v1.20.0 Projects app (ZEO Projects add-on 1.15.0, merged)
  {
    title: 'Projects', suite: 'projects', apps: [
      { key: 'pj-dashboard', label: 'Dashboard', icon: 'analytics', parents: ['zeo-projects'], sections: [
        { title: 'Overview', items: [
          { label: 'Dashboard', hint: 'Support, AMC, projects and workload', link: Z + 'dashboard', icon: 'analytics',
            perms: ['view_ticket', 'assign_ticket', 'view_amccontract', 'view_projectprofile', 'view_projectfinance'] },
        ] },
      ] },
      { key: 'pj-mywork', label: 'My work', icon: 'work_history', sections: [
        { title: 'My work', items: [
          { label: 'My work', hint: 'My tickets, time and approvals', link: Z + 'my-work', icon: 'work_history' },
          { label: 'My support jobs', hint: 'Jobs planned for me – customer, site, equipment', link: Z + 'my-support-jobs', icon: 'calendar_month' },   // v1.67.13
          { label: 'My van', hint: 'Parts in my van', link: Z + 'my-van', icon: 'local_shipping' },   // v1.67.14 (field service)
          { label: 'IT helpdesk', hint: 'Raise and follow your own requests', link: Z + 'helpdesk', icon: 'support_agent' },
          { label: 'My timesheet', link: M + 'project-options/my-timesheet', icon: 'timer' },
        ] },
      ] },
      { key: 'pj-support', label: 'Support', icon: 'confirmation_number', sections: [
        { title: 'Support', items: [
          { label: 'Tickets', link: Z + 'tickets', icon: 'confirmation_number', perms: ['view_ticket', 'work_ticket', 'assign_ticket', 'add_ticket'] },
          { label: 'Support planner', hint: 'Plan jobs by day and person – allocating creates the ticket and notifies', link: Z + 'support-planner', icon: 'calendar_month', perms: ['assign_ticket', 'work_ticket', 'view_ticket'] },   // v1.67.13
          { label: 'Van stock', hint: 'Parts in every van – restock from the store', link: Z + 'van-stock', icon: 'local_shipping', perms: ['assign_ticket'] },   // v1.67.14
          { label: 'Service KPIs', hint: 'First-time fix, SLA, preventive visits, technician use, rating – and the service reports', link: Z + 'service-kpis', icon: 'insights', perms: ['assign_ticket', 'approve_changerequest'] },   // v1.67.14; v1.67.17 (checklist 47) + Management
          { label: 'Development requests', link: Z + 'dev-requests', icon: 'code',
            perms: ['view_devrequest', 'add_devrequest', 'approve_tech_devrequest', 'approve_commercial_devrequest', 'work_ticket'] },
          { label: 'Work log approvals', link: Z + 'worklogs', icon: 'fact_check', perms: ['approve_worklog', 'assign_ticket'] },
        ] },
      ] },
      { key: 'pj-customers', label: 'Customers & AMC', icon: 'apartment', sections: [
        { title: 'Customers & AMC', items: [
          { label: 'Customers', link: Z + 'customers', icon: 'apartment', perms: ['view_customer'] },
          { label: 'Business partners', hint: 'Customers, suppliers and contractors shared by every app', link: MS + 'r/partner', icon: 'diversity_2', perms: ['view_customer', 'mst_manager', 'mst_viewer'] },   // v1.42.0
          { label: 'Sites', hint: 'Customer sites: address, GPS, access notes', link: Z + 'sites', icon: 'location_on', perms: ['view_customer', 'view_amccontract', 'view_ticket', 'work_ticket', 'assign_ticket'] },   // v1.67.13 (service)
          { label: 'Equipment', hint: 'Customer equipment, warranty, QR labels', link: Z + 'equipment', icon: 'precision_manufacturing', perms: ['view_customer', 'view_amccontract', 'view_ticket', 'work_ticket', 'assign_ticket'] },
          { label: 'AMC contracts', link: Z + 'contracts', icon: 'verified', perms: ['view_amccontract'] },
          { label: 'Renewals', hint: 'Contracts ending in 90 days or expired', link: Z + 'renewals', icon: 'autorenew', perms: ['view_amccontract'] },
          { label: 'Billing and collections', hint: 'PI, tax invoice, payments and follow-ups for milestones and AMC lines', link: Z + 'billing', icon: 'receipt_long', perms: ['view_amcbilling', 'view_projectfinance'] },   // v1.67.13 (billing)
          { label: 'Collection planner', hint: 'Opening, CRM, project and AMC collections – follow-ups and report', link: Z + 'collection-planner', icon: 'event_available', perms: ['view_amcbilling', 'view_projectfinance'] },   // v1.67.13 (collections)
        ] },
      ] },
      { key: 'pj-delivery', label: 'Delivery', icon: 'account_tree', parents: ['project-options'], sections: [
        { title: 'Delivery', items: [
          { label: 'Projects', hint: 'Milestones, changes, risks, profitability', link: Z + 'projects', icon: 'account_tree' },
          { label: 'Tasks', link: M + 'project-options/project-tasks', icon: 'assignment_turned_in', perms: ['view_task'] },
          { label: 'Timesheet approvals', link: M + 'project-options/timesheet-approvals', icon: 'fact_check' },
          { label: 'Timesheets', link: M + 'project-options/project-timesheet', icon: 'schedule', perms: ['view_timesheet'] },
          { label: 'Project costing', link: M + 'project-options/project-costing', icon: 'paid' },
          { label: 'Plan templates', hint: 'Standard project plans per product', link: Z + 'plan-templates', icon: 'library_books',
            perms: ['change_project', 'change_projectprofile', 'change_projectssettings'] },
        ] },
      ] },
      { key: 'pj-reports', label: 'Reports', icon: 'summarize', sections: [
        // v1.22.0: in the HRMS report centre (period, branches, Excel / PDF, group by, favourites, e-mail, drill-down)
        { title: 'Support', items: [
          { label: 'Open tickets', link: RC + 'pj-open-tickets', icon: 'confirmation_number', perms: PJ_SUPPORT },
          { label: 'Received vs resolved', link: RC + 'pj-received-resolved', icon: 'stacked_line_chart', perms: PJ_SUPPORT },
          { label: 'Response and resolution times', link: RC + 'pj-response-times', icon: 'timer', perms: PJ_SUPPORT },
          { label: 'SLA breached tickets', link: RC + 'pj-sla-breaches', icon: 'warning', perms: PJ_SUPPORT },
          { label: 'Reopened tickets and satisfaction', link: RC + 'pj-reopened-csat', icon: 'sentiment_satisfied', perms: PJ_SUPPORT },
        ] },
        { title: 'AMC', items: [
          { label: 'AMC hours, billing and profit', link: RC + 'pj-amc-profit', icon: 'verified', perms: ['view_amccontract'] },
          { label: 'Contracts expiring', link: RC + 'pj-amc-expiring', icon: 'event_busy', perms: ['view_amccontract'] },
          { label: 'Renewals won, lost and pending', link: RC + 'pj-amc-renewals', icon: 'autorenew', perms: ['view_amccontract'] },
        ] },
        { title: 'Delivery and people', items: [
          { label: 'Project status, budget and margin', link: RC + 'pj-project-status', icon: 'account_tree', perms: PJ_ANY },
          { label: 'Overdue milestones', link: RC + 'pj-milestones-overdue', icon: 'flag', perms: PJ_ANY },
          { label: 'Pending tasks by employee', link: RC + 'pj-tasks-by-employee', icon: 'assignment_late', perms: PJ_ANY },
          { label: 'Employee utilisation', link: RC + 'pj-utilisation', icon: 'speed', perms: PJ_ANY },
          { label: 'Work logs waiting for approval', link: RC + 'pj-worklogs-pending', icon: 'fact_check', perms: PJ_ANY },
          { label: 'Work history (send to the customer)', hint: 'PDF and Excel for a customer, AMC or project', link: Z + 'reports', icon: 'history', perms: PJ_ANY },
        ] },
        { title: 'Timesheets and cost', items: [
              { label: 'Timesheet hours', link: M + 'report-options/r/timesheets', icon: 'access_time', perms: ['view_timesheet'] },

              { label: 'Timesheet entries', link: M + 'report-options/r/project-entries', icon: 'list_alt', perms: ['view_timesheet'] },

              { label: 'Project hours', link: M + 'report-options/r/project-hours', icon: 'schedule', perms: ['view_timesheet', 'view_projectfinance'] },

              { label: 'Project cost', link: M + 'report-options/r/project-cost', icon: 'payments', perms: ['view_projectfinance'] },

              { label: 'Employee cost', link: M + 'report-options/r/employee-cost', icon: 'person', perms: ['view_projectfinance'] },

              { label: 'Project profitability', link: M + 'report-options/r/project-profitability', icon: 'trending_up', perms: ['view_projectfinance'] },

              { label: 'Timesheet approvals', link: M + 'report-options/r/timesheet-approvals', icon: 'fact_check', perms: ['view_timesheet'] },

              { label: 'Billable vs non-billable', link: M + 'report-options/r/billable-hours', icon: 'price_check', perms: ['view_timesheet', 'view_projectfinance'] },

        ] },
      ] },
      { key: 'pj-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Setup', items: [
          { label: 'Projects settings', hint: 'SLA, teams, products, categories, portal, mailbox', link: Z + 'setup', icon: 'tune',
            perms: ['change_projectssettings', 'change_slapolicy', 'change_supportteam'] },
          { label: 'E-mail and to-do settings', hint: 'Company e-mail and to-do settings of Projects', link: Z + 'notifications', icon: 'mail', perms: ['change_projectssettings'] },   // v1.67.21: was "Notifications"
          { label: 'Industry packs', hint: 'Service industries and their ready-made lists', link: Z + 'industry-packs', icon: 'category', perms: ['change_projectssettings', 'change_slapolicy', 'change_supportteam'] },   // v1.67.13 (service)
          { label: 'Equipment categories', link: Z + 'equipment-categories', icon: 'devices_other', perms: ['change_projectssettings', 'change_slapolicy', 'change_supportteam'] },
          { label: 'AMC types', link: Z + 'amc-types', icon: 'workspace_premium', perms: ['change_projectssettings', 'change_slapolicy', 'change_supportteam'] },
          { label: 'Project stages', link: M + 'project-options/project-stages', icon: 'view_kanban', perms: ['view_projectstage'] },
          { label: 'Project master (basic list)', link: M + 'project-options/project-master', icon: 'list', perms: ['view_project'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of Projects', link: M + 'automation/app/projects/approvals', icon: 'approval', perms: FLOW_APR },
          { label: 'Notifications', hint: 'What Projects sends by e-mail and notification', link: M + 'automation/app/projects/notifications', icon: 'notifications', perms: [...FLOW_NTF, 'change_projectssettings'] },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.21.0 CRM app (ZEO app kit, add-on 1.18.0 merged)
  {
    title: 'CRM', suite: 'crm', apps: [
      { key: 'crm-home', label: 'CRM home', icon: 'home', parents: ['zeo-crm'], sections: [
        { title: 'Overview', items: [
          { label: 'CRM home', hint: 'Pipeline, follow-ups, viewings', link: CRM + 'home', icon: 'home', perms: CRM_ALL },
        ] },
      ] },
      { key: 'crm-sales', label: 'Sales', icon: 'trending_up', sections: [
        { title: 'Sales', items: [
          { label: 'Leads', hint: 'New enquiries – score, qualify, convert', link: CRM + 'r/lead', icon: 'person_add', perms: CRM_ALL },
          { label: 'Conversations', hint: 'WhatsApp, SMS and e-mail inbox – reply, assign', link: CRM + 'r/conversation', icon: 'forum', perms: CRM_ALL, country: 'feat:crm.inbox' },   // v1.67.29
          { label: 'AI suggestions', hint: 'Next actions, qualification, drafts, upselling, churn – accept or dismiss', link: CRM + 'r/ai_suggestion', icon: 'auto_awesome', perms: CRM_ALL, country: 'feat:crm.ai' },   // v1.67.30
          { label: 'Enquiries', hint: 'Requirements, technical evaluation, approval, then the quotation', link: CRM + 'r/enquiry', icon: 'fact_check', perms: CRM_ALL, country: 'feat:crm.enquiries' },   // v1.67.28
          { label: 'Opportunities', hint: 'List or board by stage', link: CRM + 'r/opportunity', icon: 'trending_up', perms: CRM_ALL },
          { label: 'Quotations', hint: 'Priced offers with product lines', link: CRM + 'r/quotation', icon: 'request_quote', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Sales orders', link: CRM + 'r/sales_order', icon: 'shopping_cart', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Activities', hint: 'Calls, e-mails, meetings, tasks – list or calendar', link: CRM + 'r/activity', icon: 'call', perms: CRM_ALL },
          { label: 'Sales targets', link: CRM + 'r/target', icon: 'flag', perms: CRM_ALL, country: 'feat:crm.targets' },
          { label: 'Commissions', hint: 'Commission per won deal / order – approve and mark paid', link: CRM + 'r/commission', icon: 'payments', perms: CRM_ALL, country: 'feat:crm.targets' },   // v1.67.28
          { label: 'Commission statements', link: SL + 'r/comm_statement', icon: 'request_quote', perms: SL_MGR, country: 'feat:sales.commissions' },   // v1.83.3.4
          { label: 'Warranties', link: SL + 'r/warranty', icon: 'verified', perms: SL_ALL, country: 'feat:sales.warranty' },   // v1.83.3.4
          { label: 'Payment reminders', link: SL + 'r/dunning', icon: 'mark_email_unread', perms: SL_ALL, country: 'feat:sales.dunning' },   // v1.83.3.3
        ] },
        { title: 'Customers', items: [
          { label: 'Accounts', hint: 'Companies you sell to', link: CRM + 'r/account', icon: 'business', perms: CRM_ALL },
          { label: 'Contacts', hint: 'People in the accounts', link: CRM + 'r/contact', icon: 'contacts', perms: CRM_ALL },
          { label: 'Customer profiles (360°)', hint: 'Risk, status, lifetime value, relationship score, churn risk', link: CRM + 'r/customer_profile', icon: 'account_circle', perms: CRM_ALL, country: 'feat:crm.customer_care' },   // v1.67.28
          { label: 'Customer sites and addresses', link: CRM + 'r/customer_site', icon: 'location_on', perms: CRM_ALL, country: 'feat:crm.customer_care' },
          { label: 'Customer onboarding', hint: 'Checklist after a won deal', link: CRM + 'r/onboarding', icon: 'how_to_reg', perms: CRM_ALL, country: 'feat:crm.customer_care' },
          { label: 'Contracts', hint: 'Approval, revisions, renewals, expiry', link: CRM + 'r/contract', icon: 'gavel', perms: CRM_ALL, country: 'feat:crm.customer_care' },
          { label: 'Complaints', hint: 'SLA, escalation, resolution, rating', link: CRM + 'r/complaint', icon: 'report_problem', perms: CRM_ALL, country: 'feat:crm.customer_care' },
          { label: 'Documents', hint: 'Versions, approval, expiry', link: CRM + 'r/document', icon: 'description', perms: CRM_ALL, country: 'feat:crm.customer_care' },
          { label: 'Business partners', hint: 'One record per person or company, shared by every app', link: MS + 'r/partner', icon: 'diversity_2', perms: [...CRM_ALL, 'mst_manager', 'mst_viewer'] },   // v1.41.0
          { label: 'Possible duplicates', hint: 'Same phone, e-mail, ID or tax no. – merge or dismiss', link: MS + 'r/duplicate', icon: 'call_merge', perms: MST_EDIT },
          { label: 'Credit control and partner settings', hint: 'Credit limit checks, overdue days, duplicate warning', link: MS + 'setup/settings', icon: 'credit_score', perms: ['mst_manager'] },   // v1.44.0
        ] },
        { title: 'Property', items: [
          { label: 'Viewings', link: CRM + 'r/viewing', icon: 'event_seat', perms: CRM_ALL, country: 'feat:crm.property' },
          { label: 'Offers', link: CRM + 'r/offer', icon: 'local_offer', perms: CRM_ALL, country: 'feat:crm.property' },
          { label: 'Listings', link: CRM + 'r/listing', icon: 'storefront', perms: CRM_ALL, country: 'feat:crm.property' },
        ] },
      ] },
      { key: 'crm-marketing', label: 'Marketing', icon: 'campaign', sections: [   // v1.67.29
        { title: 'Campaigns', items: [
          { label: 'Campaigns', hint: 'Budget, cost, audience, landing page, sends', link: CRM + 'r/campaign', icon: 'campaign', perms: CRM_ALL, country: 'feat:crm.marketing' },
          { label: 'Segments', hint: 'Target audiences by rules', link: CRM + 'r/segment', icon: 'groups', perms: CRM_ALL, country: 'feat:crm.marketing' },
          { label: 'Campaign sends', hint: 'E-mail, WhatsApp, SMS – opens, clicks, unsubscribes', link: CRM + 'r/campaign_send', icon: 'send', perms: CRM_ALL, country: 'feat:crm.marketing' },
          { label: 'Message templates', link: CRM + 'r/message_template', icon: 'article', perms: CRM_ALL, country: 'feat:crm.marketing' },
        ] },
        { title: 'Channels', items: [
          { label: 'Lead connectors', hint: 'Facebook / Instagram, Google Ads, LinkedIn, website, WhatsApp, telephony', link: CRM + 'r/lead_connector', icon: 'hub', perms: ['crm_manager', 'crm_director', 'crm_marketing'], country: 'feat:crm.enquiries' },
          { label: 'E-mail inboxes', hint: 'Mailboxes read into the CRM', link: CRM + 'r/mail_inbox', icon: 'mail', perms: ['crm_manager', 'crm_director'], country: 'feat:crm.inbox' },
        ] },
        { title: 'Reports', items: [
          { label: 'Campaign sends', link: RC + 'crm-campaign-sends', icon: 'send', perms: CRM_ALL },
          { label: 'Campaign ROI', link: RC + 'crm-campaign-roi', icon: 'savings', perms: CRM_ALL },
          { label: 'Leads by channel', link: RC + 'crm-lead-channels', icon: 'input', perms: CRM_ALL },
          { label: 'Conversations per agent', link: RC + 'crm-conversations', icon: 'forum', perms: CRM_ALL },
          { label: 'Lead connectors', link: RC + 'crm-connectors', icon: 'hub', perms: CRM_ALL },
        ] },
      ] },
      { key: 'crm-masters', label: 'Masters', icon: 'inventory_2', sections: [
        { title: 'Products and prices', items: [
          { label: 'Products', hint: 'Goods and services (shared with Sales / Inventory)', link: CRM + 'r/product', icon: 'inventory_2', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Item master', hint: 'Goods, services, spare parts, consumables, charges – one list for every app', link: MS + 'r/item', icon: 'category', perms: [...CRM_ALL, 'mst_manager', 'mst_viewer'] },   // v1.43.0
          { label: 'Product categories', link: CRM + 'r/product_category', icon: 'category', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Price books', hint: 'Customer-group prices and quantity breaks', link: CRM + 'r/price_book', icon: 'menu_book', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Units of measure', link: CRM + 'r/uom', icon: 'straighten', perms: CRM_ALL, country: 'feat:crm.quotes' },
        ] },
        { title: 'Terms', items: [
          { label: 'Tax codes', hint: 'VAT / GST rates of the country', link: CRM + 'r/tax_code', icon: 'percent', perms: CRM_ALL, country: 'feat:crm.quotes' },
          { label: 'Payment terms', link: CRM + 'r/payment_term', icon: 'schedule', perms: CRM_ALL, country: 'feat:crm.quotes' },
        ] },
      ] },
      { key: 'crm-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Analysis', items: [
          { label: 'Sales pipeline by stage', link: RC + 'crm-pipeline', icon: 'view_kanban', perms: CRM_ALL },
          { label: 'Sales forecast', hint: 'Weighted by stage probability', link: RC + 'crm-forecast', icon: 'insights', perms: CRM_ALL },
          { label: 'Targets vs actual', link: RC + 'crm-targets', icon: 'flag', perms: CRM_ALL },
          { label: 'Won and lost by agent', link: RC + 'crm-agents', icon: 'leaderboard', perms: CRM_ALL },
          { label: 'Quotations by agent', link: RC + 'crm-quotations-agent', icon: 'request_quote', perms: CRM_ALL },
          { label: 'Sales by product', link: RC + 'crm-products', icon: 'inventory_2', perms: CRM_ALL },
          { label: 'Lead funnel by source and campaign', link: RC + 'crm-leads-funnel', icon: 'filter_alt', perms: CRM_ALL },
          { label: 'Lead source effectiveness', link: RC + 'crm-sources', icon: 'input', perms: CRM_ALL },
          { label: 'Lost to competitors', link: RC + 'crm-competitors', icon: 'sports_kabaddi', perms: CRM_ALL },
          { label: 'Industry reports', hint: 'Analyses of each industry you sell to (industry packs)', link: CRM + 'industry-reports', icon: 'factory', perms: CRM_ALL },   // v1.67.27
          // v1.67.28 release 2
          { label: 'Win / loss', link: RC + 'crm-win-loss', icon: 'balance', perms: CRM_ALL },
          { label: 'Lead ageing', link: RC + 'crm-lead-ageing', icon: 'hourglass_bottom', perms: CRM_ALL },
          { label: 'Opportunity ageing', link: RC + 'crm-opportunity-ageing', icon: 'hourglass_bottom', perms: CRM_ALL },
          { label: 'Lead conversion ratio', link: RC + 'crm-lead-conversion', icon: 'swap_horiz', perms: CRM_ALL },
          { label: 'Quotation conversion', link: RC + 'crm-quotation-conversion', icon: 'request_quote', perms: CRM_ALL },
          { label: 'Follow-up pending', link: RC + 'crm-followups', icon: 'alarm', perms: CRM_ALL },
          { label: 'Forecast by quarter', link: RC + 'crm-forecast-quarter', icon: 'insights', perms: CRM_ALL },
          { label: 'Forecast by year', link: RC + 'crm-forecast-year', icon: 'insights', perms: CRM_ALL },
          { label: 'Forecast by territory', link: RC + 'crm-forecast-territory', icon: 'map', perms: CRM_ALL },
          { label: 'Forecast by industry', link: RC + 'crm-forecast-industry', icon: 'factory', perms: CRM_ALL },
          { label: 'Forecast by pipeline', link: RC + 'crm-forecast-pipeline', icon: 'view_kanban', perms: CRM_ALL },
          { label: 'Forecast by product', link: RC + 'crm-forecast-product', icon: 'inventory_2', perms: CRM_ALL },
          { label: 'Campaign ROI', link: RC + 'crm-campaign-roi', icon: 'campaign', perms: CRM_ALL },
        ] },
        { title: 'AI', items: [   // v1.67.30
          { label: 'AI sales forecast', link: RC + 'crm-ai-forecast', icon: 'auto_graph', perms: CRM_ALL },
          { label: 'AI lead scores', link: RC + 'crm-ai-lead-scores', icon: 'star_rate', perms: CRM_ALL },
          { label: 'AI lost deal analysis', link: RC + 'crm-ai-lost', icon: 'psychology', perms: CRM_ALL },
          { label: 'AI sales coaching', link: RC + 'crm-ai-coaching', icon: 'school', perms: CRM_ALL },
          { label: 'AI suggestions', link: RC + 'crm-ai-suggestions', icon: 'auto_awesome', perms: CRM_ALL },
        ] },
        { title: 'Customers', items: [   // v1.67.28
          { label: 'Customer acquisition', link: RC + 'crm-customer-acquisition', icon: 'person_add', perms: CRM_ALL },
          { label: 'Customer retention', link: RC + 'crm-customer-retention', icon: 'loyalty', perms: CRM_ALL },
          { label: 'Customers at churn risk', link: RC + 'crm-customer-churn', icon: 'trending_down', perms: CRM_ALL },
          { label: 'Customer lifetime value', link: RC + 'crm-customer-value', icon: 'workspace_premium', perms: CRM_ALL },
          { label: 'Complaints and SLA', link: RC + 'crm-complaints', icon: 'report_problem', perms: CRM_ALL },
          { label: 'Contracts ending', link: RC + 'crm-contracts-expiring', icon: 'event_busy', perms: CRM_ALL },
          { label: 'Customer onboarding', link: RC + 'crm-onboarding', icon: 'how_to_reg', perms: CRM_ALL },
          { label: 'Enquiries by status', link: RC + 'crm-enquiries', icon: 'fact_check', perms: CRM_ALL },
          { label: 'Sales commissions', link: RC + 'crm-commissions', icon: 'payments', perms: CRM_ALL },
        ] },
        { title: 'Registers', items: [
          { label: 'Leads', link: RC + 'crm-lead', icon: 'person_add', perms: CRM_ALL },
          { label: 'Opportunities', link: RC + 'crm-opportunity', icon: 'trending_up', perms: CRM_ALL },
          { label: 'Quotations', link: RC + 'crm-quotation', icon: 'request_quote', perms: CRM_ALL },
          { label: 'Sales orders', link: RC + 'crm-sales-order', icon: 'shopping_cart', perms: CRM_ALL },
          { label: 'Accounts', link: RC + 'crm-account', icon: 'business', perms: CRM_ALL },
          { label: 'Contacts', link: RC + 'crm-contact', icon: 'contacts', perms: CRM_ALL },
          { label: 'Activities', link: RC + 'crm-activity', icon: 'call', perms: CRM_ALL },
          { label: 'Sales targets', link: RC + 'crm-target', icon: 'flag', perms: CRM_ALL },
          { label: 'Viewings', link: RC + 'crm-viewing', icon: 'event_seat', perms: CRM_ALL },
          { label: 'Offers', link: RC + 'crm-offer', icon: 'local_offer', perms: CRM_ALL },
          { label: 'Listings', link: RC + 'crm-listing', icon: 'storefront', perms: CRM_ALL },
        ] },
      ] },
      { key: 'crm-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Pipeline', items: [
          { label: 'Pipelines and stages', link: CRM + 'r/pipeline', icon: 'view_kanban', perms: ['crm_manager'] },
          { label: 'Lead sources', link: CRM + 'r/source', icon: 'input', perms: ['crm_manager'] },
          { label: 'Lost reasons', link: CRM + 'r/lost_reason', icon: 'thumb_down', perms: ['crm_manager'] },
          { label: 'Industry fields', hint: 'Fields per industry on leads, opportunities and quotations', link: CRM + 'r/industry_field', icon: 'dynamic_form', perms: ['crm_manager'], country: 'feat:crm.industry_setup' },   // v1.67.27
          { label: 'Quotation templates', hint: 'Standard texts and lines per quotation type', link: CRM + 'r/quotation_template', icon: 'article', perms: ['crm_manager'], country: 'feat:crm.quotes' },   // v1.67.28
          { label: 'Onboarding checklists', hint: 'Steps after a won deal, per industry', link: CRM + 'r/onboarding_template', icon: 'checklist', perms: ['crm_manager'], country: 'feat:crm.customer_care' },
          { label: 'Commission plans', hint: 'Rates, bonus above target, calculate per period', link: CRM + 'r/commission_plan', icon: 'percent', perms: CRM_BOSS, country: 'feat:crm.targets' },
          { label: 'Industry reports', hint: 'Reports per industry in the report centre and on the CRM home', link: CRM + 'r/industry_report', icon: 'insights', perms: ['crm_manager'], country: 'feat:crm.industry_setup' },   // v1.67.27
          { label: 'Campaigns', link: CRM + 'r/campaign', icon: 'campaign', perms: ['crm_manager', 'crm_team_lead'], country: 'feat:crm.marketing' },
          { label: 'Competitors', link: CRM + 'r/competitor', icon: 'sports_kabaddi', perms: ['crm_manager', 'crm_team_lead'], country: 'feat:crm.competitors' },
        ] },
        { title: 'Leads and territories', items: [
          { label: 'Lead score rules', hint: 'Points that qualify a lead', link: CRM + 'r/score_rule', icon: 'star_rate', perms: ['crm_manager'], country: 'feat:crm.territories' },
          { label: 'Assignment rules', hint: 'Who gets a new lead', link: CRM + 'r/assignment_rule', icon: 'assignment_ind', perms: ['crm_manager'], country: 'feat:crm.territories' },
          { label: 'Territories', link: CRM + 'r/territory', icon: 'map', perms: ['crm_manager'], country: 'feat:crm.territories' },
          { label: 'CRM setup', hint: 'Industry pack, discount limit, quote terms, web form key, roles', link: CRM + 'setup', icon: 'tune', perms: ['crm_manager'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of CRM', link: M + 'automation/app/crm/approvals', icon: 'approval', perms: FLOW_APR },
          { label: 'Notifications', hint: 'What CRM sends by e-mail and notification', link: M + 'automation/app/crm/notifications', icon: 'notifications', perms: FLOW_NTF },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.21.0 Property app
  {
    title: 'Property', suite: 'property', apps: [
      { key: 'pr-home', label: 'Property home', icon: 'home', parents: ['zeo-property'], sections: [
        { title: 'Overview', items: [
          { label: 'Property home', hint: 'Occupancy, renewals, overdue', link: PR + 'home', icon: 'home', perms: PROP_ALL },
        ] },
      ] },
      { key: 'pr-portfolio', label: 'Portfolio', icon: 'domain', sections: [
        { title: 'Portfolio', items: [
          { label: 'Projects / portfolios', hint: 'The level above buildings', link: PR + 'r/project', icon: 'holiday_village', perms: PROP_ALL, country: 'feat:property.projects' },   // v1.40.0
          { label: 'Buildings', hint: 'Generate units floor by floor', link: PR + 'r/building', icon: 'domain', perms: PROP_ALL },
          { label: 'Units', hint: 'List or board by status', link: PR + 'r/unit', icon: 'meeting_room', perms: PROP_ALL },
          { label: 'Owners', link: PR + 'r/owner', icon: 'person_outline', perms: PROP_ALL, country: 'feat:property.owners' },
          { label: 'Management agreements', link: PR + 'r/agreement', icon: 'handshake', perms: PROP_ALL, country: 'feat:property.owners' },
        ] },
        { title: 'Property records', items: [   // v1.40.0
          { label: 'Documents', hint: 'Contracts, IDs, deeds, permits – expiry and versions', link: PR + 'r/document', icon: 'folder_open', perms: PROP_ALL, country: 'feat:property.documents' },
          { label: 'Meters', hint: 'Electricity, water, chiller – readings and utility bills', link: PR + 'r/meter', icon: 'speed', perms: PROP_ALL, country: 'feat:property.utilities' },
          { label: 'Keys and access cards', link: PR + 'r/key', icon: 'vpn_key', perms: PROP_ALL, country: 'feat:property.inspections' },
          { label: 'Vendors', hint: 'Licence, insurance, SLA, rating', link: PR + 'r/vendor', icon: 'engineering', perms: PROP_ALL, country: 'feat:property.vendors' },
          // v1.106.5 the UAE registers on the menu (they opened only as tabs of a record)
          { label: 'Floors', link: PR + 'r/floor', icon: 'layers', perms: PROP_ALL, country: 'feat:property.projects' },
          { label: 'Utility accounts', hint: 'DEWA, SEWA, ADDC … – clearance at move-out', link: PR + 'r/utility_account', icon: 'electrical_services', perms: PROP_ALL, country: 'feat:property.utility_accounts' },
          { label: 'Facilities', hint: 'Gym, pool, halls, courts', link: PR + 'r/facility', icon: 'pool', perms: PROP_ALL, country: 'feat:property.facilities' },
        ] },
      ] },
      { key: 'pr-leasing', label: 'Leasing & sales', icon: 'description', sections: [
        { title: 'Leasing and sales', items: [
          { label: 'Tenants and buyers', link: PR + 'r/party', icon: 'people', perms: PROP_ALL },
          { label: 'Business partners', hint: 'Tenants, buyers, owners, brokers and vendors as one master record', link: MS + 'r/partner', icon: 'diversity_2', perms: [...PROP_ALL, 'mst_manager', 'mst_viewer'] },   // v1.41.0
          { label: 'Possible duplicates', link: MS + 'r/duplicate', icon: 'call_merge', perms: MST_EDIT },
          { label: 'Credit control and partner settings', hint: 'Credit limit checks, overdue days, duplicate warning', link: MS + 'setup/settings', icon: 'credit_score', perms: ['mst_manager'] },   // v1.44.0
          { label: 'Listings', hint: 'Approve, publish, public page and portal feeds', link: PR + 'r/listing', icon: 'campaign', perms: PROP_ALL, country: 'feat:property.sales' },   // v1.40.0
          { label: 'Waiting list', link: PR + 'r/waiting', icon: 'hourglass_top', perms: PROP_ALL, country: 'feat:property.sales' },
          { label: 'Reservations', hint: 'Approval, refundable fee', link: PR + 'r/reservation', icon: 'bookmark', perms: PROP_ALL, country: 'feat:property.sales' },
          { label: 'Leases', hint: 'Rent rules, parties, commercial terms, amendments', link: PR + 'r/lease', icon: 'description', perms: PROP_ALL },
          { label: 'Sale contracts', hint: 'Offers, approval, completion, co-buyers', link: PR + 'r/sale', icon: 'sell', perms: PROP_ALL, country: 'feat:property.sales' },
          { label: 'Inspections', hint: 'Room-wise findings, signatures, condition report', link: PR + 'r/inspection', icon: 'fact_check', perms: PROP_ALL, country: 'feat:property.inspections' },
          { label: 'Move-outs', hint: 'Inspection, deductions approval, deposit settlement', link: PR + 'r/moveout', icon: 'logout', perms: PROP_ALL },
          { label: 'Lease registrations', hint: 'Ejari, Tawtheeq, municipality – expiry and cancellation', link: PR + 'r/registration', icon: 'verified', perms: PROP_ALL, country: 'feat:property.registrations' },   // v1.106.5
          { label: 'Legal cases', hint: 'Rent disputes, bounced cheques, evictions', link: PR + 'r/legal_case', icon: 'gavel', perms: ['prop_manager', 'prop_finance', 'prop_leasing', 'prop_viewer'], country: 'feat:property.legal' },
          { label: 'Holiday home bookings', hint: 'Short stays, channel calendars, Tourism Dirham', link: PR + 'r/booking', icon: 'luggage', perms: PROP_ALL, country: 'feat:property.holiday_homes' },
          { label: 'Channel nights', hint: 'Nights taken on the booking channels (imported)', link: PR + 'r/calendar_block', icon: 'event_busy', perms: PROP_ALL, country: 'feat:property.holiday_homes' },
          { label: 'Facility bookings', link: PR + 'r/facility_booking', icon: 'event_available', perms: PROP_ALL, country: 'feat:property.facilities' },
          { label: 'Anti-money laundering', hint: 'Cash payments, PEP and sanctions – FIU reports', link: PR + 'r/aml', icon: 'policy', perms: ['prop_manager', 'prop_finance'], country: 'feat:property.aml' },
        ] },
        { title: 'Portal', items: [   // v1.40.0
          { label: 'Portal requests', hint: 'Move-in / out, profile changes, NOC', link: PR + 'r/portal_request', icon: 'inbox', perms: PROP_ALL, country: 'feat:property.portal' },
          { label: 'Announcements', link: PR + 'r/announcement', icon: 'notifications_active', perms: PROP_ALL, country: 'feat:property.portal' },
        ] },
      ] },
      { key: 'pr-finance', label: 'Finance', icon: 'receipt_long', sections: [
        { title: 'Finance', items: [
          { label: 'Billing records', hint: 'Invoices, credit notes, disputes, promises – posted to accounting', link: PR + 'r/bill', icon: 'receipt_long', perms: PROP_ALL },
          { label: 'Receipts', link: PR + 'r/receipt', icon: 'payments', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          { label: 'Cheques', hint: 'Post-dated cheques: drawer, clearance, bounce fee, replacement', link: PR + 'r/cheque', icon: 'money', perms: PROP_ALL },
          { label: 'Bank deposit slips', link: PR + 'r/slip', icon: 'account_balance', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.finance_plus' },   // v1.40.0
          { label: 'Refunds', hint: 'Deposits, reservation fees, cancelled sales', link: PR + 'r/refund', icon: 'undo', perms: PROP_ALL },
          { label: 'Settlement plans', hint: 'Overdue amounts in instalments', link: PR + 'r/settlement', icon: 'event_repeat', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.finance_plus' },
          { label: 'Recurring charges', link: PR + 'r/recurring', icon: 'autorenew', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.finance_plus' },
          { label: 'Service charge budgets', hint: 'CAM: budget, estimates, reconciliation', link: PR + 'r/budget', icon: 'account_tree', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.service_charges' },
          { label: 'Meter readings', hint: 'Consumption → utility bills', link: PR + 'r/reading', icon: 'speed', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.utilities' },
          { label: 'Purchase orders', hint: 'Vendors: approval, receipt, invoice matching', link: PR + 'r/purchase_order', icon: 'shopping_cart', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.vendors' },
          { label: 'Commissions', hint: 'Rules, splits, brokers', link: PR + 'r/commission', icon: 'percent', perms: ['prop_manager', 'prop_commission', 'prop_finance', 'prop_leasing', 'prop_sales'], country: 'feat:property.commissions' },
          { label: 'Owner statements', hint: 'Co-owners, contributions, per property, approval, payout', link: PR + 'r/statement', icon: 'summarize', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.owners' },
          { label: 'Direct debit mandates', hint: 'Rent collected by the bank', link: PR + 'r/mandate', icon: 'account_balance_wallet', perms: ['prop_manager', 'prop_finance', 'prop_leasing', 'prop_viewer'], country: 'feat:property.mandates' },   // v1.106.5
          { label: 'Rent earned', hint: 'Rent received in advance released month by month', link: PR + 'r/rent_earned', icon: 'calendar_month', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
        ] },
      ] },
      { key: 'pr-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Analysis', items: [
          { label: 'Occupancy by building', link: RC + 'prop-occupancy', icon: 'apartment', perms: PROP_ALL },
          { label: 'Rent roll', link: RC + 'prop-rent-roll', icon: 'description', perms: PROP_ALL },
          { label: 'Aged receivables', link: RC + 'prop-aged', icon: 'hourglass_bottom', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          // v1.40.0 property analytics
          { label: 'Vacancy loss', link: RC + 'prop-vacancy', icon: 'event_busy', perms: PROP_ALL },
          { label: 'Rent per sq ft', link: RC + 'prop-rent-sqft', icon: 'square_foot', perms: PROP_ALL },
          { label: 'Renewal rate', link: RC + 'prop-renewal', icon: 'autorenew', perms: PROP_ALL },
          { label: 'Collection efficiency', link: RC + 'prop-collection', icon: 'price_check', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          { label: 'Deposit register', link: RC + 'prop-deposits', icon: 'savings', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          { label: 'Commission report', link: RC + 'prop-commissions', icon: 'percent', perms: ['prop_manager', 'prop_commission', 'prop_finance', 'prop_viewer'] },
          { label: 'NOI and yield', link: RC + 'prop-noi', icon: 'trending_up', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          { label: 'Portfolio comparison', link: RC + 'prop-portfolio', icon: 'holiday_village', perms: PROP_ALL },
          { label: 'Utility consumption', link: RC + 'prop-consumption', icon: 'bolt', perms: PROP_ALL },
          { label: 'Listings performance', link: RC + 'prop-listings', icon: 'campaign', perms: PROP_ALL },
          { label: 'Tourism Dirham', hint: 'Holiday home stays, bedrooms, guests registered', link: RC + 'prop-tourism', icon: 'luggage', perms: ['prop_manager', 'prop_finance', 'prop_viewer'], country: 'feat:property.holiday_homes' },   // v1.106.5
        ] },
        { title: 'Registers', items: [
          { label: 'Units', link: RC + 'prop-unit', icon: 'meeting_room', perms: PROP_ALL },
          { label: 'Leases', link: RC + 'prop-lease', icon: 'description', perms: PROP_ALL },
          { label: 'Sale contracts', link: RC + 'prop-sale', icon: 'sell', perms: PROP_ALL },
          { label: 'Reservations', link: RC + 'prop-reservation', icon: 'bookmark', perms: PROP_ALL },
          { label: 'Billing records', link: RC + 'prop-bill', icon: 'receipt_long', perms: PROP_ALL },
          { label: 'Cheques', link: RC + 'prop-cheque', icon: 'money', perms: PROP_ALL },
          { label: 'Receipts', link: RC + 'prop-receipt', icon: 'payments', perms: ['prop_manager', 'prop_finance', 'prop_viewer'] },
          { label: 'Commissions', link: RC + 'prop-commission', icon: 'percent', perms: ['prop_manager', 'prop_commission', 'prop_finance'] },
        ] },
      ] },
      { key: 'pr-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Setup', items: [
          { label: 'Unit types', link: PR + 'r/unit_type', icon: 'category', perms: ['prop_manager'] },
          { label: 'Charge types', link: PR + 'r/charge', icon: 'price_change', perms: ['prop_manager'] },
          { label: 'Item master', hint: 'Goods, services, spare parts, consumables, charges – one list for every app', link: MS + 'r/item', icon: 'category', perms: ['prop_manager', 'mst_manager', 'mst_viewer'] },   // v1.43.0
          { label: 'Handover checklist', link: PR + 'r/checklist', icon: 'checklist', perms: ['prop_manager'] },
          { label: 'Inspection templates', hint: 'Rooms and items checked', link: PR + 'r/inspection_template', icon: 'rule', perms: ['prop_manager'], country: 'feat:property.inspections' },   // v1.40.0
          { label: 'Document templates', hint: 'Lease / SPA / receipt clauses per country and language', link: PR + 'r/doc_template', icon: 'article', perms: ['prop_manager'], country: 'feat:property.documents' },
          { label: 'Message templates', hint: 'E-mail, SMS, WhatsApp per event', link: PR + 'r/message_template', icon: 'sms', perms: ['prop_manager'], country: 'feat:property.documents' },
          { label: 'Commission rules', hint: 'Fixed, % or tiered; splits; brokers', link: PR + 'r/commission_rule', icon: 'percent', perms: ['prop_manager'], country: 'feat:property.commissions' },
          { label: 'External brokers', link: PR + 'r/broker', icon: 'real_estate_agent', perms: ['prop_manager'], country: 'feat:property.commissions' },
          { label: 'UAE rules by emirate', hint: 'Rent increase, notices, transfer fee per emirate', link: PR + 'r/emirate_rule', icon: 'gavel', perms: ['prop_manager'], country: 'feat:property.uae_rules' },   // v1.106.5
          { label: 'Rental index', hint: 'Average rents per community – used at renewal', link: PR + 'r/rent_index', icon: 'query_stats', perms: ['prop_manager', 'prop_leasing'], country: 'feat:property.uae_rules' },
          { label: 'Property setup', hint: 'Industry pack, settings, portal, links, roles', link: PR + 'setup', icon: 'tune', perms: ['prop_manager'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of Property', link: M + 'automation/app/property/approvals', icon: 'approval', perms: FLOW_APR },
          { label: 'Notifications', hint: 'What Property sends by e-mail and notification', link: M + 'automation/app/property/notifications', icon: 'notifications', perms: FLOW_NTF },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.21.0 Maintenance app
  {
    title: 'Maintenance', suite: 'maintenance', apps: [
      { key: 'mn-home', label: 'Maintenance home', icon: 'home', parents: ['zeo-maintenance'], sections: [
        { title: 'Overview', items: [
          { label: 'Maintenance home', hint: 'Open jobs, SLA, approvals', link: MN + 'home', icon: 'home' },
        ] },
      ] },
      { key: 'mn-work', label: 'Work', icon: 'construction', sections: [
        { title: 'Work', items: [
          { label: 'Work orders', hint: 'List or board by status', link: MN + 'r/work_order', icon: 'construction' },
          { label: 'Inspections', hint: 'Move-in, move-out, unit ready, snags', link: MN + 'r/inspection', icon: 'fact_check', perms: MNT_ALL, country: 'feat:maintenance.inspections' },
        ] },
      ] },
      { key: 'mn-planning', label: 'Planning', icon: 'event_repeat', sections: [
        { title: 'Planning', items: [
          { label: 'Preventive plans', link: MN + 'r/plan', icon: 'event_repeat', perms: MNT_ALL },
          { label: 'Assets', link: MN + 'r/asset', icon: 'precision_manufacturing', perms: MNT_ALL },
          { label: 'Locations', link: MN + 'r/location', icon: 'place', perms: MNT_ALL },
          { label: 'Vendors', link: MN + 'r/vendor', icon: 'local_shipping', perms: MNT_ALL },
          { label: 'Business partners', hint: 'Customers, suppliers and contractors shared by every app', link: MS + 'r/partner', icon: 'diversity_2', perms: [...MNT_ALL, 'mst_manager', 'mst_viewer'] },   // v1.42.0
          { label: 'Stores and locations (shared)', hint: 'One list of sites, rooms and stores for every app – Inventory will use it too', link: MS + 'r/location', icon: 'warehouse', perms: [...MNT_ALL, 'mst_manager', 'mst_viewer'] },   // v1.67.4 (masters)
        ] },
      ] },
      { key: 'mn-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Analysis', items: [
          { label: 'Work orders by category and SLA', link: RC + 'mnt-sla', icon: 'timer', perms: MNT_ALL },
          { label: 'Technician workload', link: RC + 'mnt-technicians', icon: 'engineering', perms: MNT_ALL },
        ] },
        { title: 'Registers', items: [
          { label: 'Work orders', link: RC + 'mnt-work-order', icon: 'construction', perms: MNT_ALL },
          { label: 'Inspections', link: RC + 'mnt-inspection', icon: 'fact_check', perms: MNT_ALL },
          { label: 'Preventive plans', link: RC + 'mnt-plan', icon: 'event_repeat', perms: MNT_ALL },
          { label: 'Assets', link: RC + 'mnt-asset', icon: 'precision_manufacturing', perms: MNT_ALL },
        ] },
      ] },
      { key: 'mn-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Setup', items: [
          { label: 'Categories and SLA', link: MN + 'r/category', icon: 'category', perms: ['mnt_manager'] },
          { label: 'Checklists', link: MN + 'r/checklist', icon: 'checklist', perms: ['mnt_manager'], country: 'feat:maintenance.inspections' },
          { label: 'Maintenance setup', hint: 'Industry pack, settings, links, roles', link: MN + 'setup', icon: 'tune', perms: ['mnt_manager'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of Maintenance', link: M + 'automation/app/maintenance/approvals', icon: 'approval', perms: FLOW_APR },
          { label: 'Notifications', hint: 'What Maintenance sends by e-mail and notification', link: M + 'automation/app/maintenance/notifications', icon: 'notifications', perms: FLOW_NTF },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.75.0 Inventory app
  {
    title: 'Inventory', suite: 'inventory', apps: [
      { key: 'iv-home', label: 'Inventory home', icon: 'home', parents: ['zeo-inventory'], sections: [
        { title: 'Overview', items: [
          { label: 'Inventory home', hint: 'Stock value, reorder, drafts, stock ↔ GL', link: IV + 'home', icon: 'home' },
          { label: 'Scan and print', hint: 'Look up a barcode / QR / lot / bin; labels and printed documents', link: IV + 'scan', icon: 'qr_code_scanner', perms: INV_ALL },
          { label: 'Opening stock from Excel', link: IV + 'import', icon: 'upload_file', perms: ['inv_manager'] },
        ] },
      ] },
      { key: 'iv-stock', label: 'Stock', icon: 'inventory', sections: [
        { title: 'Stock', items: [
          { label: 'Stock documents', hint: 'Receipts, deliveries, transfers, adjustments, counts, scrap, returns', link: IV + 'r/doc', icon: 'receipt_long', perms: INV_ALL },
          { label: 'Goods receipts', link: IV + 'r/doc?kind=receipt', icon: 'move_to_inbox', perms: INV_ALL },
          { label: 'Deliveries', hint: 'With ship-to, driver and proof of delivery', link: IV + 'r/doc?kind=delivery', icon: 'local_shipping', perms: INV_ALL },
          { label: 'Transfers', hint: 'One step, or ship and receive (in transit)', link: IV + 'r/doc?kind=transfer', icon: 'swap_horiz', perms: INV_ALL },
          { label: 'Stock adjustments', hint: 'Quantity, cost or both – increase or decrease (as Sage 300)', link: IV + 'r/doc?kind=adjustment', icon: 'tune', perms: INV_ALL },
          { label: 'Stock counts', link: IV + 'r/doc?kind=count', icon: 'fact_check', perms: INV_ALL },
          { label: 'Drop ships', hint: 'Supplier delivers straight to the customer', link: IV + 'r/doc?kind=dropship', icon: 'alt_route', perms: INV_ALL, country: 'feat:inventory.dropship' },
          { label: 'Reservations', link: IV + 'r/reservation', icon: 'bookmark', perms: INV_ALL, country: 'feat:inventory.reservations' },
        ] },
        { title: 'Planning and control', items: [
          { label: 'Reorder rules', hint: 'Reorder point, maximum, lead time, safety stock – "Order now"', link: IV + 'r/reorder', icon: 'shopping_cart_checkout', perms: INV_ALL, country: 'feat:inventory.reorder' },
          { label: 'Count plans', hint: 'Blind and cycle counts, recount tolerance, approval', link: IV + 'r/countplan', icon: 'checklist', perms: INV_ALL, country: 'feat:inventory.count_plans' },
          { label: 'Material requisitions', hint: 'Requests from departments and projects – approve, issue', link: IV + 'r/requisition', icon: 'assignment', perms: INV_ALL, country: 'feat:inventory.requisitions' },
          { label: 'Lots and serial numbers', hint: 'Expiry, quality status, trace, recall', link: IV + 'r/lot', icon: 'qr_code_2', perms: INV_ALL, country: 'feat:inventory.lots' },
          { label: 'Track and trace events', hint: 'Pharma: Tatmeen (UAE), SFDA (Saudi Arabia)', link: IV + 'r/trace', icon: 'verified', perms: INV_ALL, country: 'feat:inventory.lots' },   // v1.101.2 (#130)
        ] },
      ] },
      { key: 'iv-costing', label: 'Costing', icon: 'calculate', sections: [
        { title: 'Costing and accounts', items: [
          { label: 'Landed costs', hint: 'Freight, duty, insurance on goods received', link: IV + 'r/landed', icon: 'sailing', perms: INV_ALL, country: 'feat:inventory.landed' },
          { label: 'Period close', hint: 'Cost adjustment, provision, post, close (perpetual)', link: IV + 'r/close', icon: 'lock_clock', perms: INV_ACC, country: 'feat:inventory.period_close' },
          { label: 'Closing stock JV', hint: 'Month-end stock value (periodic)', link: IV + 'r/closing', icon: 'balance', perms: INV_ACC, country: 'feat:inventory.periodic' },
          { label: 'Standard costs', link: IV + 'r/standard', icon: 'price_change', perms: INV_ACC, country: 'feat:inventory.standard_cost' },
          { label: 'Consignment prices', hint: 'Agreed prices of supplier stock', link: IV + 'r/consign_price', icon: 'handshake', perms: INV_ACC, country: 'feat:inventory.consignment' },
          { label: 'Consignment settlements', hint: 'What we used of the supplier\'s stock – owed to him', link: IV + 'r/consignment', icon: 'request_quote', perms: INV_ACC, country: 'feat:inventory.consignment' },
        ] },
      ] },
      { key: 'iv-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Value and ledger', items: [
          { label: 'Stock on hand and value', link: RC + 'inv-valuation', icon: 'inventory', perms: INV_ALL },
          { label: 'Stock value by document date', link: RC + 'inv-valuation-doc', icon: 'event_note', perms: INV_ALL },
          { label: 'Stock ageing', link: RC + 'inv-ageing', icon: 'hourglass_bottom', perms: INV_ALL },
          { label: 'Stock ledger', link: RC + 'inv-ledger', icon: 'list_alt', perms: INV_ALL },
          { label: 'Stock movement summary', link: RC + 'inv-movement', icon: 'compare_arrows', perms: INV_ALL },
          { label: 'Inventory ↔ GL reconciliation', link: RC + 'inv-reconciliation', icon: 'rule', perms: INV_ACC },
          { label: 'Clearing accounts', hint: 'GRNI, in transit, landed cost clearing / accrual', link: RC + 'inv-clearing', icon: 'account_balance', perms: INV_ACC },
          { label: 'Integrity check', link: RC + 'inv-integrity', icon: 'verified', perms: INV_ACC },
          { label: 'Inventory provision', link: RC + 'inv-provision', icon: 'savings', perms: INV_ACC, country: 'feat:inventory.provision' },
        ] },
        { title: 'Operations', items: [
          { label: 'Reorder list', link: RC + 'inv-reorder', icon: 'shopping_cart', perms: INV_ALL },
          { label: 'ABC analysis', link: RC + 'inv-abc', icon: 'leaderboard', perms: INV_ALL },
          { label: 'Inventory KPIs', link: RC + 'inv-kpi', icon: 'speed', perms: INV_ALL },
          { label: 'Lots and expiry', link: RC + 'inv-lots', icon: 'event_busy', perms: INV_ALL, country: 'feat:inventory.lots' },
          { label: 'Goods in transit', link: RC + 'inv-transit', icon: 'local_shipping', perms: INV_ALL, country: 'feat:inventory.two_step' },
          { label: 'Delivery route list', link: RC + 'inv-deliveries', icon: 'route', perms: INV_ALL },
          { label: 'Count variances', link: RC + 'inv-count', icon: 'difference', perms: INV_ALL },
          { label: 'Negative stock and corrections', link: RC + 'inv-negative', icon: 'trending_down', perms: INV_ALL },
          { label: 'Back-dated postings', link: RC + 'inv-backdated', icon: 'history', perms: INV_ACC },
          { label: 'Consignment stock', link: RC + 'inv-consignment', icon: 'handshake', perms: INV_ALL, country: 'feat:inventory.consignment' },
          { label: 'Returnable packaging', link: RC + 'inv-returnable', icon: 'recycling', perms: INV_ALL, country: 'feat:inventory.packaging' },
        ] },
        { title: 'Registers', items: [
          { label: 'Stock documents', link: RC + 'inv-doc', icon: 'receipt_long', perms: INV_ALL },
          { label: 'Landed costs', link: RC + 'inv-landed', icon: 'sailing', perms: INV_ALL },
        ] },
      ] },
      { key: 'iv-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Warehouses', items: [
          { label: 'Warehouses', hint: 'Removal strategy, negative stock, storekeepers', link: IV + 'r/warehouse', icon: 'warehouse', perms: INV_ALL },
          { label: 'Operation types', hint: 'Receipts, deliveries, transfers … per warehouse – numbers, default bins, returns', link: IV + 'r/operation', icon: 'swap_vert', perms: INV_ALL, country: 'feat:inventory.operations' },
          { label: 'Bins', hint: 'Zone, aisle, rack, shelf and bin type', link: IV + 'r/bin', icon: 'grid_view', perms: INV_ALL, country: 'feat:inventory.bins' },
          { label: 'Put-away rules', hint: 'Where goods coming in are put', link: IV + 'r/putaway', icon: 'move_down', perms: INV_ALL, country: 'feat:inventory.bins' },
          { label: 'Packing rules', hint: 'Boxes, pallets, tape used up by deliveries', link: IV + 'r/packing', icon: 'package_2', perms: INV_ALL, country: 'feat:inventory.packaging' },
        ] },
        { title: 'Items', items: [
          { label: 'Items', hint: 'The shared item master', link: MS + 'r/item', icon: 'category', perms: [...INV_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Item stock settings', hint: 'Method, lots / serials, account set, reorder point, tags', link: IV + 'r/item', icon: 'tune', perms: INV_ALL },
          { label: 'Item units and packaging', hint: 'Cartons, pallets: conversion, barcode, dimensions', link: IV + 'r/item_unit', icon: 'straighten', perms: INV_ALL, country: 'feat:inventory.uom' },
          { label: 'Unit rounding', link: IV + 'r/unit', icon: 'pin', perms: INV_ALL, country: 'feat:inventory.uom' },
          { label: 'Attributes', hint: 'Brand, voltage, grade, size, colour', link: IV + 'r/attribute', icon: 'label_important', perms: INV_ALL, country: 'feat:inventory.attributes' },
          { label: 'Category attributes', link: IV + 'r/cat_attribute', icon: 'account_tree', perms: INV_ALL, country: 'feat:inventory.attributes' },
          { label: 'Item attributes', link: IV + 'r/item_attribute', icon: 'list', perms: INV_ALL, country: 'feat:inventory.attributes' },
          { label: 'Items with variants', hint: 'Sizes and colours – make the variants', link: IV + 'r/template', icon: 'style', perms: INV_ALL, country: 'feat:inventory.variants' },
          { label: 'Related items', hint: 'Optional, accessories, alternatives, spare parts, up-sell', link: IV + 'r/link', icon: 'link', perms: INV_ALL, country: 'feat:inventory.related' },
          { label: 'Kits', link: IV + 'r/kit', icon: 'inventory_2', perms: INV_ALL, country: 'feat:inventory.kits' },
          { label: 'Tags', link: IV + 'r/tag', icon: 'sell', perms: INV_ALL, country: 'feat:inventory.tags' },
        ] },
        { title: 'Accounts and set-up', items: [
          { label: 'Account sets', hint: 'Inventory-side GL accounts (as Sage 300), warehouse overrides, production sets', link: IV + 'r/accounts', icon: 'account_balance', perms: INV_ACC, country: 'feat:inventory.account_sets' },
          { label: 'Category accounts', hint: 'Sales-side accounts per item category', link: IV + 'r/cat_accounts', icon: 'account_tree', perms: INV_ACC, country: 'feat:inventory.account_sets' },
          { label: 'Reasons', link: IV + 'r/reason', icon: 'label', perms: ['inv_manager'] },
          { label: 'Business partners', link: MS + 'r/partner', icon: 'diversity_2', perms: [...INV_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Features', hint: 'Standard features on; switch on lots, bins, variants, consignment …', link: IV + 'setup/features', icon: 'toggle_on', perms: ['inv_manager'] },
          { label: 'Inventory setup', hint: 'Perpetual or periodic, costing, decimals, negative stock, close', link: IV + 'setup', icon: 'tune', perms: ['inv_manager'] },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.79.0 Manufacturing app
  {
    title: 'Manufacturing', suite: 'manufacturing', apps: [
      { key: 'mf-home', label: 'Manufacturing home', icon: 'home', parents: ['zeo-manufacturing'], sections: [
        { title: 'Overview', items: [
          { label: 'Manufacturing home', hint: 'In production, to release, late, to close, work in progress, work centre load', link: MF + 'home', icon: 'home' },
        ] },
      ] },
      { key: 'mf-orders', label: 'Production', icon: 'precision_manufacturing', sections: [
        { title: 'Production', items: [
          { label: 'Production orders', link: MF + 'r/order', icon: 'assignment', perms: MF_ALL },
          { label: 'To release', link: MF + 'r/order?status=draft', icon: 'playlist_add_check', perms: MF_ALL },
          { label: 'In production', link: MF + 'r/order?status=in_progress', icon: 'autorenew', perms: MF_ALL },
          { label: 'Done – to close', link: MF + 'r/order?status=done', icon: 'task_alt', perms: MF_ALL },
          { label: 'Shop floor screen', hint: 'Operators sign in with a PIN; start, pause and finish operations, do their steps (v1.97.0)', link: MF + 'shop-floor', icon: 'touch_app', perms: ['mfg_manager', 'mfg_planner', 'mfg_operator'], country: 'feat:manufacturing.shopfloor' },
          { label: 'Shop floor entries', hint: 'Materials issued, time, output, scrap, closing', link: MF + 'r/movement', icon: 'factory', perms: MF_ALL },
          { label: 'Time logs', link: MF + 'r/timelog', icon: 'timer', perms: MF_ALL, country: 'feat:manufacturing.people' },
          { label: 'Planning', hint: 'What to make and what to buy', link: MF + 'r/plan', icon: 'event_note', perms: MF_ALL, country: 'feat:manufacturing.planning' },
          { label: 'Planner workbench', link: MF + 'r/proposal?status=proposed', icon: 'dashboard_customize', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
          { label: 'MRP runs', link: MF + 'r/mrprun', icon: 'event_note', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
          { label: 'MRP messages', link: MF + 'r/mrpmsg', icon: 'notification_important', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
          { label: 'Forecasts', link: MF + 'r/forecast', icon: 'insights', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
          { label: 'Master production schedule', link: MF + 'r/mps', icon: 'calendar_month', perms: MF_ALL, country: 'feat:manufacturing.mps' },   // v1.83.4.2
          { label: 'Planning policies', link: MF + 'r/itemplan', icon: 'rule', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
        ] },
        { title: 'Engineering', items: [
          { label: 'Bills of materials', link: MF + 'r/bom', icon: 'account_tree', perms: MF_ALL },
          { label: 'Routings', link: MF + 'r/routing', icon: 'alt_route', perms: MF_ALL, country: 'feat:manufacturing.routings' },   // v1.106.5
          { label: 'Work centres', link: MF + 'r/workcentre', icon: 'domain', perms: MF_ALL, country: 'feat:manufacturing.routing' },
          { label: 'Machines', link: MF + 'r/machine', icon: 'precision_manufacturing', perms: MF_ALL, country: 'feat:manufacturing.machines' },   // v1.83.4.1
          { label: 'Machine downtime', link: MF + 'r/downtime', icon: 'build_circle', perms: MF_ALL, country: 'feat:manufacturing.machines' },   // v1.83.4.1
          { label: 'Qualified operators', link: MF + 'r/operator', icon: 'badge', perms: MF_ALL, country: 'feat:manufacturing.operators' },   // v1.83.4.1
          { label: 'Tools and moulds', link: MF + 'r/tool', icon: 'handyman', perms: MF_ALL, country: 'feat:manufacturing.tools' },   // v1.83.4.1
          { label: 'Engineering changes', link: MF + 'r/eco', icon: 'published_with_changes', perms: MF_ALL, country: 'feat:manufacturing.eco' },   // v1.83.4.1
          { label: 'Work centre time off', link: MF + 'r/timeoff', icon: 'event_busy', perms: MF_ALL, country: 'feat:manufacturing.wc_calendar' },   // v1.97.0
          { label: 'Capacity per item', link: MF + 'r/wccap', icon: 'speed', perms: MF_ALL, country: 'feat:manufacturing.wc_calendar' },   // v1.97.0
          { label: 'Shop floor operators', hint: 'Who signs in on the shop floor screen, their PIN', link: MF + 'r/shopop', icon: 'pin', perms: MF_MGR, country: 'feat:manufacturing.shopfloor' },   // v1.97.0
          { label: 'Items', link: MS + 'r/item', icon: 'category', perms: [...MF_ALL, 'mst_manager', 'mst_viewer'] },
        ] },
      ] },
      { key: 'mf-quality', label: 'Quality', icon: 'verified', sections: [   // v1.97.0
        { title: 'Quality', items: [
          { label: 'Inspection plans', hint: 'Quality control points: what is checked at receipt, at the operations, at the output; how often; blocking', link: MF + 'r/qplan', icon: 'rule', perms: MF_ALL, country: 'feat:manufacturing.quality' },
          { label: 'Inspections', link: MF + 'r/inspection', icon: 'fact_check', perms: MF_ALL, country: 'feat:manufacturing.quality' },
          { label: 'Inspections to do', link: MF + 'r/inspection?result=open', icon: 'pending_actions', perms: MF_ALL, country: 'feat:manufacturing.quality' },
          { label: 'Quality alerts', link: MF + 'r/qalert', icon: 'report', perms: MF_ALL, country: 'feat:manufacturing.quality_points' },
          { label: 'Non-conformances', link: MF + 'r/ncr', icon: 'gpp_maybe', perms: MF_ALL, country: 'feat:manufacturing.quality' },
          { label: 'Step results', hint: 'What the operators recorded at the steps, with photos', link: MF + 'r/stepresult', icon: 'photo_camera', perms: MF_ALL, country: 'feat:manufacturing.shopfloor' },
          { label: 'Quality teams', link: MF + 'r/qteam', icon: 'groups', perms: MF_ALL, country: 'feat:manufacturing.quality_points' },
          { label: 'Retained samples', link: MF + 'r/sample', icon: 'science', perms: MF_ALL, country: 'feat:manufacturing.quality' },
        ] },
      ] },
      { key: 'mf-planning', label: 'Resource planning', icon: 'calendar_view_week', sections: [   // v1.97.0
        { title: 'Resource planning', items: [
          { label: 'Planning (Gantt)', hint: 'By employee, role or project; assign open shifts, publish', link: MF + 'planning', icon: 'view_timeline', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Shifts', link: MF + 'r/slot', icon: 'event', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Open shifts', link: MF + 'r/slot?resource=', icon: 'event_available', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Project needs', hint: 'Hours of a role a project needs between dates', link: MF + 'r/planneed', icon: 'assignment_ind', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Resources', hint: 'People and equipment, their roles and weekly hours', link: MF + 'r/planres', icon: 'groups_2', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Roles', link: MF + 'r/planrole', icon: 'badge', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
          { label: 'Services to plan', hint: 'Items sold that need hours of a role', link: MF + 'r/planservice', icon: 'design_services', perms: MF_ALL, country: 'feat:manufacturing.resource_planning' },
        ] },
      ] },
      { key: 'mf-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Manufacturing', items: [
          { label: 'Component allocation', link: RC + 'mfg-allocation', icon: 'call_split', perms: MF_ALL },   // v1.97.0
          { label: 'Machine reliability (MTBF / MTTR)', link: RC + 'mfg-reliability', icon: 'build_circle', perms: MF_ALL },   // v1.97.0
          { label: 'Work centre calendar', link: RC + 'mfg-calendar', icon: 'event_busy', perms: MF_ALL },   // v1.97.0
          { label: 'Quality alerts', link: RC + 'mfg-alerts', icon: 'report', perms: MF_ALL },   // v1.97.0
          { label: 'Inspections and non-conformances', link: RC + 'mfg-quality', icon: 'fact_check', perms: MF_ALL },
          { label: 'Shop floor steps', link: RC + 'mfg-steps', icon: 'checklist', perms: MF_ALL },   // v1.97.0
          { label: 'Planned against attendance', link: RC + 'mfg-planned-actual', icon: 'compare_arrows', perms: MF_ALL },   // v1.97.0
          { label: 'Planning by role', link: RC + 'mfg-plan-roles', icon: 'stacked_bar_chart', perms: MF_ALL },   // v1.97.0
          { label: 'Production by item', link: RC + 'mfg-by-item', icon: 'inventory_2', perms: MF_ALL },
          { label: 'Cost of production orders', link: RC + 'mfg-costs', icon: 'calculate', perms: MF_ALL },
          { label: 'Production variances', link: RC + 'mfg-variances', icon: 'difference', perms: MF_MGR },
          { label: 'Work in progress', link: RC + 'mfg-wip', icon: 'hourglass_top', perms: MF_ALL },
          { label: 'Work centre load', link: RC + 'mfg-load', icon: 'speed', perms: MF_ALL, country: 'feat:manufacturing.routing' },
          { label: 'Material usage', link: RC + 'mfg-usage', icon: 'scale', perms: MF_ALL },
          { label: 'MRP planned orders', link: RC + 'mfg-mrp', icon: 'event_note', perms: MF_ALL, country: 'feat:manufacturing.mrp' },   // v1.83.4.2
          { label: 'Capacity planning', link: RC + 'mfg-capacity', icon: 'stacked_bar_chart', perms: MF_ALL },   // v1.83.4.2
          { label: 'Shop floor schedule (Gantt)', link: RC + 'mfg-schedule', icon: 'view_timeline', perms: MF_ALL, country: 'feat:manufacturing.schedule' },   // v1.83.4.2
          { label: 'Master production schedule', link: RC + 'mfg-mps', icon: 'calendar_month', perms: MF_ALL, country: 'feat:manufacturing.mps' },   // v1.83.4.2
          { label: 'Sales and operations plan', link: RC + 'mfg-sop', icon: 'balance', perms: MF_ALL },   // v1.83.4.2
          { label: 'Multi-level bill', link: RC + 'mfg-bom-tree', icon: 'account_tree', perms: MF_ALL },   // v1.83.4.1
          { label: 'Where used', link: RC + 'mfg-where-used', icon: 'manage_search', perms: MF_ALL },   // v1.83.4.1
          { label: 'Co-product cost split', link: RC + 'mfg-coproducts', icon: 'call_split', perms: MF_ALL, country: 'feat:manufacturing.co_products' },   // v1.83.4.1
          { label: 'Overall equipment effectiveness (OEE)', link: RC + 'mfg-oee', icon: 'speed', perms: MF_ALL, country: 'feat:manufacturing.machines' },   // v1.83.4.1
          { label: 'Tool life', link: RC + 'mfg-tools', icon: 'handyman', perms: MF_ALL, country: 'feat:manufacturing.tools' },   // v1.83.4.1
        ] },
      ] },
      { key: 'mf-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Manufacturing', items: [
          { label: 'Features', hint: 'Standard features on; switch on operations, planning, make to order, scrap …', link: MF + 'setup/features', icon: 'toggle_on', perms: MF_MGR },
          { label: 'Manufacturing setup', hint: 'Warehouse, backflush, over-production, GL accounts of absorption and variance, planning horizon', link: MF + 'setup', icon: 'tune', perms: MF_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.78.0 Purchase app
  {
    title: 'Purchase', suite: 'purchase', apps: [
      { key: 'pu-home', label: 'Purchase home', icon: 'home', parents: ['zeo-purchase'], sections: [
        { title: 'Overview', items: [
          { label: 'Purchase home', hint: 'Purchases this month, approvals, to receive, late, received not billed', link: PU + 'home', icon: 'home' },
        ] },
      ] },
      { key: 'pu-orders', label: 'Orders', icon: 'receipt_long', sections: [
        { title: 'Buying', items: [
          { label: 'Purchase requests', link: PU + 'r/request', icon: 'playlist_add', perms: PU_ALL, country: 'feat:purchase.requests' },
          { label: 'Requests for quotation', link: PU + 'r/rfq', icon: 'request_quote', perms: PU_ALL, country: 'feat:purchase.rfq' },
          { label: 'Sealed tenders', link: PU + 'r/tender', icon: 'gavel', perms: PU_ALL, country: 'feat:purchase.tenders' },   // v1.83.3.5
          { label: 'Supplier agreements', link: PU + 'r/suppagreement', icon: 'handshake', perms: PU_ALL, country: 'feat:purchase.agreements' },   // v1.83.3.5
          { label: 'Supplier onboarding', link: PU + 'r/supplierprofile', icon: 'how_to_reg', perms: PU_ALL, country: 'feat:purchase.onboarding' },   // v1.83.3.5
          { label: 'Purchase orders', link: PU + 'r/order', icon: 'shopping_cart', perms: PU_ALL },
          { label: 'From a supplier quote', hint: 'Upload the supplier\'s quotation → draft PO or quote on an RFQ (v1.79.4)', link: PU + 'capture/purchase_quote', icon: 'document_scanner', perms: ['pur_manager', 'pur_buyer'] },
          { label: 'From a request or list', hint: 'A site\'s list or e-mail → purchase request, RFQ or PO (v1.79.4)', link: PU + 'capture/purchase_request', icon: 'document_scanner', perms: ['pur_manager', 'pur_buyer', 'pur_requester'] },
          { label: 'Waiting for approval', link: PU + 'r/order?status=approval', icon: 'approval', perms: PU_ALL, country: 'feat:purchase.approvals' },
          { label: 'Suppliers', link: MS + 'r/partner', icon: 'diversity_2', perms: [...PU_ALL, 'mst_manager', 'mst_viewer'] },
        ] },
        { title: 'Receiving and billing', items: [
          { label: 'To receive', link: PU + 'r/order?status=approved', icon: 'local_shipping', perms: PU_ALL },
          { label: 'Receipts', link: PU + 'r/receipt', icon: 'inventory', perms: PU_ALL },
          { label: 'Shipping notices', link: PU + 'r/asn', icon: 'schedule_send', perms: PU_ALL, country: 'feat:purchase.asn' },   // v1.83.3.6
          { label: 'Import shipments', link: PU + 'r/shipment', icon: 'directions_boat', perms: PU_ALL, country: 'feat:purchase.shipments' },   // v1.83.3.6
          { label: 'Supplier bills', link: PU + 'r/bill', icon: 'receipt', perms: PU_ALL },
          { label: 'Payment runs', link: PU + 'r/payrun', icon: 'payments', perms: PU_ALL, country: 'feat:purchase.payment_runs' },   // v1.83.3.6
          { label: 'Supplier returns', link: PU + 'r/return', icon: 'assignment_return', perms: PU_ALL, country: 'feat:purchase.returns' },
        ] },
      ] },
      { key: 'pu-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Purchase', items: [
          { label: 'Purchases by supplier', link: RC + 'pur-by-supplier', icon: 'groups', perms: PU_ALL },
          { label: 'Purchases by item', link: RC + 'pur-by-item', icon: 'category', perms: PU_ALL },
          { label: 'Purchases by month', link: RC + 'pur-by-month', icon: 'calendar_month', perms: PU_ALL },
          { label: 'Open orders to receive', link: RC + 'pur-to-receive', icon: 'pending_actions', perms: PU_ALL },
          { label: 'Received, not billed', link: RC + 'pur-grni', icon: 'receipt_long', perms: PU_ALL },
          { label: 'Bills that did not match', link: RC + 'pur-mismatch', icon: 'rule', perms: PU_MGR },
          { label: 'Supplier performance', link: RC + 'pur-performance', icon: 'speed', perms: PU_ALL },
          { label: 'Spend analysis', link: RC + 'pur-spend', icon: 'pie_chart', perms: PU_ALL },   // v1.83.3.6
          { label: 'Supplier scorecard', link: RC + 'pur-scorecard', icon: 'scoreboard', perms: PU_ALL },   // v1.83.3.6
          { label: 'Received not billed against the ledger', link: RC + 'pur-grni-tie', icon: 'rule', perms: PU_ALL },   // v1.83.3.6
          { label: 'Import shipments', link: RC + 'pur-shipments', icon: 'directions_boat', perms: PU_ALL, country: 'feat:purchase.shipments' },   // v1.83.3.6
          { label: 'Bills on hold or disputed', link: RC + 'pur-held-bills', icon: 'pause_circle', perms: PU_ALL, country: 'feat:purchase.bill_control' },   // v1.83.3.6
          { label: 'Supplier documents expiring', link: RC + 'pur-supplier-docs', icon: 'event_busy', perms: PU_ALL, country: 'feat:purchase.onboarding' },   // v1.83.3.5
          { label: 'Supplier agreements', link: RC + 'pur-agreements', icon: 'handshake', perms: PU_ALL, country: 'feat:purchase.agreements' },   // v1.83.3.5
          { label: 'Order amendments', link: RC + 'pur-amendments', icon: 'history', perms: PU_ALL, country: 'feat:purchase.amendments' },   // v1.83.3.5
          { label: 'Tenders', link: RC + 'pur-tenders', icon: 'gavel', perms: PU_ALL, country: 'feat:purchase.tenders' },   // v1.83.3.5
        ] },
      ] },
      { key: 'pu-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Buying', items: [
          { label: 'Supplier prices', link: PU + 'r/supplier_price', icon: 'sell', perms: PU_ALL, country: 'feat:purchase.supplier_prices' },
          { label: 'Approval matrix', link: PU + 'r/approvalrule', icon: 'account_tree', perms: PU_MGR, country: 'feat:purchase.approval_matrix' },   // v1.83.3.5
          { label: 'Upload a supplier price list', hint: 'Excel, PDF, CSV or e-mail → supplier prices, with history (v1.79.6)', link: PU + 'capture/price_list', icon: 'upload_file', perms: ['pur_manager'], country: 'feat:purchase.supplier_prices' },
          { label: 'Payment terms', link: PU + 'r/payment_term', icon: 'schedule', perms: PU_ALL },
          { label: 'Items', link: MS + 'r/item', icon: 'category', perms: [...PU_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Features', hint: 'Standard features on; switch on requests, quotations, approvals, tolerances …', link: PU + 'setup/features', icon: 'toggle_on', perms: PU_MGR },
          { label: 'Purchase setup', hint: 'Bill policy, match tolerances, approval amounts, default warehouse', link: PU + 'setup', icon: 'tune', perms: PU_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.94.0 POS app (retail, food and beverage, service counters)
  {
    title: 'POS', suite: 'pos', apps: [
      { key: 'po-home', label: 'POS home', icon: 'home', parents: ['zeo-pos'], sections: [
        { title: 'Overview', items: [
          { label: 'POS dashboard', hint: 'Sales today, receipts, average bill, open shifts, shifts to post, registers not synced, alerts', link: PO + 'home', icon: 'speed' },
          { label: 'Open the till', hint: 'Full screen – five layouts and five themes, English and Arabic, works offline', link: PO + 'till', icon: 'point_of_sale', perms: PO_CASH },
          { label: 'Kitchen screen', hint: 'The tickets of a kitchen station (restaurant)', link: PO + 'kds', icon: 'soup_kitchen', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Store handheld', hint: 'Stock counts, receiving transfers and price checks on a phone or handheld', link: PO + 'handheld', icon: 'smartphone', perms: PO_ALL, country: 'feat:pos.handheld' },
          { label: 'Drive-through lane', hint: 'The cars with their orders and waiting times: ordering, pay window, pickup window', link: PO + 'drive', icon: 'directions_car', perms: PO_ALL, country: 'feat:pos.drive' },
        ] },
      ] },
      { key: 'po-selling', label: 'Selling', icon: 'point_of_sale', sections: [
        { title: 'The counter', items: [
          { label: 'Receipts', hint: 'Every sale and return of every register', link: PO + 'r/sale', icon: 'receipt_long', perms: PO_ALL },
          { label: 'Returns', link: PO + 'r/sale?kind=return', icon: 'assignment_return', perms: PO_ALL },
          { label: 'Parked bills and layaways', link: PO + 'r/sale?status=parked', icon: 'pause_circle', perms: PO_ALL },
          { label: 'Customer orders', hint: 'Deliver later, ship from the warehouse, click and collect', link: PO + 'r/sale?status=order', icon: 'local_shipping', perms: PO_ALL },
          { label: 'Shifts (X / Z)', hint: 'Float, paid in and out, the cash count, posting to Accounting', link: PO + 'r/shift', icon: 'schedule', perms: PO_ALL },
          { label: 'Shifts to post', link: PO + 'r/shift?status=closed', icon: 'publish', perms: PO_MGR },
          { label: 'Gift cards and store credit', link: PO + 'r/giftcard', icon: 'card_giftcard', perms: PO_ALL, country: 'feat:pos.giftcards' },
          { label: 'Tax invoice requests', hint: 'Asked by customers from the QR code on the receipt', link: PO + 'r/invoicerequest', icon: 'request_quote', perms: PO_ALL, country: 'feat:pos.invoice_qr' },
          { label: 'Customers', link: MS + 'r/partner', icon: 'diversity_2', perms: [...PO_ALL, 'mst_manager', 'mst_viewer'] },
        ] },
        { title: 'Counter services', items: [
          { label: 'Repairs', hint: 'Items left at the counter for repair: slip, estimate, status, deposit, collection', link: PO + 'r/repair', icon: 'build', perms: PO_ALL, country: 'feat:pos.repairs' },
          { label: 'Events and tickets', hint: 'Tickets sold at the till, checked once at the door', link: PO + 'r/ticketevent', icon: 'local_activity', perms: PO_ALL, country: 'feat:pos.tickets' },
          { label: 'Extended warranties', hint: 'Plans sold with serial-numbered items', link: PO + 'r/warrantyplan', icon: 'verified_user', perms: PO_ALL, country: 'feat:pos.warranty' },
          { label: 'Alerts (unusual activity)', hint: 'Voids, drawer openings, lines taken off, refunds, discounts, closings above the limit', link: PO + 'r/posalert', icon: 'notification_important', perms: PO_MGR, country: 'feat:pos.alerts' },
          { label: 'Customer display pictures', hint: 'Offers and the brand on the customer screen while no bill is open', link: PO + 'r/displayslide', icon: 'slideshow', perms: PO_ALL, country: 'feat:pos.display' },
        ] },
        { title: 'Store stock', items: [
          { label: 'Store items (levels, markdowns)', link: PO + 'r/storeitem', icon: 'inventory', perms: PO_ALL, country: 'feat:pos.store_stock' },
          { label: 'Stock requests', link: PO + 'r/replenish', icon: 'move_to_inbox', perms: PO_ALL, country: 'feat:pos.store_stock' },
          { label: 'Barcode labels', hint: 'Shelf and product labels – chosen items, a goods receipt or price changes; label printers by WiFi or Bluetooth', link: PO + 'labels', icon: 'qr_code_2', perms: PO_ALL },
          { label: 'Wastage', link: PO + 'r/wastage', icon: 'delete_sweep', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Stock counts and transfers (Inventory)', link: '/main-sidebar/zeo-inventory/r/doc', icon: 'warehouse', perms: ['inv_manager', 'inv_storekeeper', 'inv_viewer'] },
        ] },
      ] },
      { key: 'po-restaurant', label: 'Restaurant', icon: 'restaurant', sections: [
        { title: 'Food and beverage', items: [
          { label: 'Floors and tables', link: PO + 'r/floor', icon: 'table_restaurant', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Kitchen stations (KOT and KDS)', hint: 'Category-wise routing: each station its categories, KOT printer and kitchen screen', link: PO + 'r/station', icon: 'soup_kitchen', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Kitchen tickets', link: PO + 'r/ticket', icon: 'receipt', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Modifiers', link: PO + 'r/modifier', icon: 'tune', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Combos', link: PO + 'r/combo', icon: 'lunch_dining', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Drivers', link: PO + 'r/driver', icon: 'delivery_dining', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Reservations and waitlist', link: PO + 'r/reservation', icon: 'event_seat', perms: PO_ALL, country: 'feat:pos.reservations' },
          { label: 'Menus by time of day', link: PO + 'r/menuschedule', icon: 'schedule', perms: PO_ALL, country: 'feat:pos.kitchen_plus' },
          { label: 'Brands (one kitchen)', link: PO + 'r/brand', icon: 'storefront', perms: PO_ALL, country: 'feat:pos.brands' },
          { label: 'Calories and allergens', link: PO + 'r/menuinfo', icon: 'no_food', perms: PO_ALL, country: 'feat:pos.online' },
          { label: 'Recipes (bills of materials)', link: '/main-sidebar/zeo-manufacturing/r/bom', icon: 'menu_book', perms: ['mfg_manager', 'mfg_planner', 'mfg_viewer'], country: 'feat:pos.restaurant' },
        ] },
      ] },
      { key: 'po-growth', label: 'Growth', icon: 'trending_up', sections: [
        { title: 'Customers and stores', items: [
          { label: 'Promotions', hint: 'Mix and match, buy X get Y, bundles, happy hour, coupons', link: PO + 'r/promotion', icon: 'sell', perms: PO_ALL, country: 'feat:pos.promotions' },
          { label: 'Loyalty members', link: PO + 'r/member', icon: 'loyalty', perms: PO_ALL, country: 'feat:pos.loyalty' },
          { label: 'Loyalty tiers', link: PO + 'r/tier', icon: 'workspace_premium', perms: PO_ALL, country: 'feat:pos.loyalty' },
          { label: 'Vouchers', link: PO + 'r/voucher', icon: 'confirmation_number', perms: PO_ALL, country: 'feat:pos.loyalty' },
          { label: 'Customer feedback', link: PO + 'r/feedback', icon: 'star', perms: PO_ALL, country: 'feat:pos.loyalty' },
          { label: 'Store groups and franchises', link: PO + 'r/group', icon: 'hub', perms: PO_MGR, country: 'feat:pos.multistore' },
          { label: 'Providers (integrations)', hint: 'Card terminals, Tabby, Tamara, delivery apps, Shopify, WooCommerce – off until confirmed', link: PO + 'r/provider', icon: 'extension', perms: PO_MGR, country: 'feat:pos.providers' },
        ] },
      ] },
      { key: 'po-staff', label: 'Staff', icon: 'badge', sections: [
        { title: 'Cashiers', items: [
          { label: 'Cashiers and PINs', link: PO + 'r/cashier', icon: 'badge', perms: PO_SUP },
          { label: 'Commission (Payroll)', link: PO + 'r/commission', icon: 'payments', perms: PO_MGR, country: 'feat:pos.commission' },
        ] },
      ] },
      { key: 'po-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'POS', items: [
          { label: 'Sales by day', link: RC + 'pos-day', icon: 'calendar_month', perms: PO_ALL },
          { label: 'Sales by hour', link: RC + 'pos-hour', icon: 'schedule', perms: PO_ALL },
          { label: 'Sales by store', link: RC + 'pos-store', icon: 'store', perms: PO_ALL },
          { label: 'Sales by cashier', link: RC + 'pos-cashier', icon: 'badge', perms: PO_SUP },
          { label: 'Sales by item', link: RC + 'pos-item', icon: 'category', perms: PO_ALL },
          { label: 'Sales by category', link: RC + 'pos-category', icon: 'folder', perms: PO_ALL },
          { label: 'Payment mix', link: RC + 'pos-payments', icon: 'payments', perms: PO_SUP },
          { label: 'Voids, no-sales and approvals', link: RC + 'pos-exceptions', icon: 'report', perms: PO_SUP },
          { label: 'Returns', link: RC + 'pos-returns', icon: 'assignment_return', perms: PO_SUP },
          { label: 'Z reports and cash', link: RC + 'pos-z', icon: 'point_of_sale', perms: PO_SUP },
          { label: 'Gift card liability', link: RC + 'pos-giftcards', icon: 'card_giftcard', perms: PO_SUP, country: 'feat:pos.giftcards' },
          { label: 'Table turnover', link: RC + 'pos-tables', icon: 'table_restaurant', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Kitchen times', link: RC + 'pos-kitchen', icon: 'timer', perms: PO_ALL, country: 'feat:pos.restaurant' },
          { label: 'Menu engineering', link: RC + 'pos-menu', icon: 'insights', perms: PO_SUP, country: 'feat:pos.restaurant' },
          { label: 'Stores combined', link: RC + 'pos-stores', icon: 'hub', perms: PO_SUP, country: 'feat:pos.multistore' },
          { label: 'Loyalty members', link: RC + 'pos-loyalty', icon: 'loyalty', perms: PO_SUP, country: 'feat:pos.loyalty' },
          { label: 'Product mix', link: RC + 'pos-mix', icon: 'blender', perms: PO_SUP },
          { label: 'Forecast reorder', link: RC + 'pos-forecast', icon: 'query_stats', perms: PO_SUP, country: 'feat:pos.forecast' },
          { label: 'Sales by brand', link: RC + 'pos-brands', icon: 'storefront', perms: PO_SUP, country: 'feat:pos.brands' },
          { label: 'Answers to the prompts', link: RC + 'pos-answers', icon: 'quiz', perms: PO_SUP, country: 'feat:pos.prompts' },
        ] },
      ] },
      { key: 'po-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Stores', items: [
          { label: 'Stores', hint: 'Warehouse, price list, emirate, till cash and safe in Accounting', link: PO + 'r/store', icon: 'store', perms: PO_ALL },
          { label: 'Registers', hint: 'Layout, theme, receipt series, printer, drawer, scanner, scale, card terminal', link: PO + 'r/register', icon: 'point_of_sale', perms: PO_ALL },
          { label: 'Payment methods', link: PO + 'r/method', icon: 'credit_card', perms: PO_ALL },
          { label: 'POS categories', hint: 'How the till, menus and kitchen group items – separate from item categories', link: PO + 'r/poscategory', icon: 'folder_special', perms: PO_ALL },
          { label: 'Order types', hint: 'Dine-in, takeaway, delivery, members – own price lists, service charge, pickup times', link: PO + 'r/ordertype', icon: 'local_mall', perms: PO_ALL, country: 'feat:pos.order_types' },
          { label: 'Till button pages', link: PO + 'r/quickkey', icon: 'apps', perms: PO_ALL, country: 'feat:pos.till_pages' },
          { label: 'Prompts', hint: 'Questions at the till: survey, reference, ID, age check', link: PO + 'r/prompt', icon: 'quiz', perms: PO_ALL, country: 'feat:pos.prompts' },
          { label: 'Reasons', hint: 'Discounts, returns, voids, paid in and out', link: PO + 'r/reason', icon: 'list', perms: PO_ALL },
          { label: 'Uploads from registers', link: PO + 'r/batch', icon: 'cloud_sync', perms: PO_MGR },
          { label: 'Items', link: MS + 'r/item', icon: 'category', perms: [...PO_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Features', hint: 'The basics of your industry are on; switch on the rest (restaurant extras, promotions, loyalty, kiosk, order types…)', link: PO + 'setup/features', icon: 'toggle_on', perms: PO_MGR },
          { label: 'POS setup', hint: 'VAT, receipts, discounts and approvals, returns, blind close, offline limits, alerts, accounts', link: PO + 'setup', icon: 'tune', perms: PO_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.94.0 Job Costing app
  {
    title: 'Job Costing', suite: 'jobcosting', apps: [
      { key: 'jc-home', label: 'Job Costing home', icon: 'home', parents: ['zeo-job-costing'], sections: [
        { title: 'Overview', items: [
          { label: 'Job Costing dashboard', hint: 'Active jobs, contract, billed, cost, committed, forecast margin, jobs at risk', link: JC + 'home', icon: 'speed' },
        ] },
      ] },
      { key: 'jc-jobs', label: 'Jobs', icon: 'engineering', sections: [
        { title: 'Estimating', items: [
          { label: 'Estimates', hint: 'Lines with cost lines, price parts, markup and margin', link: JC + 'r/estimate', icon: 'request_quote', perms: JC_ALL },
        ] },
        { title: 'Jobs', items: [
          { label: 'Jobs', hint: 'Every job with its budget, cost, commitments and margin', link: JC + 'r/job', icon: 'engineering', perms: JC_ALL },
          { label: 'Contracts', link: JC + 'r/contract', icon: 'gavel', perms: JC_ALL, country: 'feat:job-costing.contracts' },
          { label: 'Work packages', link: JC + 'r/package', icon: 'account_tree', perms: JC_ALL },
          { label: 'Budgets', link: JC + 'r/budget', icon: 'savings', perms: JC_ALL },
          { label: 'Budget transfers', link: JC + 'r/transfer', icon: 'swap_horiz', perms: JC_ALL, country: 'feat:job-costing.budget_transfers' },
          { label: 'Cost entries', hint: 'The job cost ledger', link: JC + 'r/entry', icon: 'receipt_long', perms: JC_ALL },
          { label: 'Re-tags', link: JC + 'r/retag', icon: 'sell', perms: JC_ACC },
        ] },
        { title: 'Site', items: [   // v1.95.0
          { label: 'Site material requests', hint: 'Site asks, the store issues to the job, the rest goes to Purchase', link: JC + 'r/mreq', icon: 'local_shipping', perms: JC_ALL, country: 'feat:job-costing.site_requests' },
          { label: 'Production for jobs', hint: 'Make lines of the quotation as production orders for the job', link: JC + 'r/production', icon: 'precision_manufacturing', perms: JC_ALL, country: 'feat:job-costing.made_to_order' },
          { label: 'Task quantities', hint: 'Planned and done quantities of tasks, rolled up to work package progress', link: JC + 'r/taskqty', icon: 'checklist', perms: JC_ALL, country: 'feat:job-costing.task_progress' },
          { label: 'Delays', link: JC + 'r/delay', icon: 'hourglass_bottom', perms: JC_ALL, country: 'feat:job-costing.task_progress' },
        ] },
        { title: 'Billing and revenue', items: [   // v1.95.0
          { label: 'Progress claims', hint: 'Progress, unit price and cost-plus claims to a tax invoice', link: JC + 'r/claim', icon: 'request_page', perms: JC_ALL, country: 'feat:job-costing.billing_methods' },
          { label: 'Billing lines', link: JC + 'r/billline', icon: 'format_list_numbered', perms: JC_ALL, country: 'feat:job-costing.billing_methods' },
          { label: 'Retention', hint: 'Held on each claim, released against an invoice', link: JC + 'r/retention', icon: 'lock_clock', perms: JC_ALL, country: 'feat:job-costing.retention' },
          { label: 'Retention release schedule', hint: 'Stages such as 50 % at completion, 50 % after the defects period', link: JC + 'r/retstage', icon: 'event_available', perms: JC_ALL, country: 'feat:job-costing.retention_stages' },
          { label: 'Revenue (% of completion)', hint: 'Simulate, post and reverse; over and under billing; loss provision', link: JC + 'r/revenue', icon: 'percent', perms: JC_ACC, country: 'feat:job-costing.poc_revenue' },
          { label: 'Job cash flow', hint: 'Money in and out by month, sent to the cash forecast', link: JC + 'r/cashplan', icon: 'waterfall_chart', perms: JC_ALL, country: 'feat:job-costing.job_cash_flow' },
        ] },
        { title: 'Labour cost', items: [   // v1.95.0
          { label: 'Employee costs', hint: 'Visa, insurance, medical … spread over the months they cover', link: JC + 'r/empcost', icon: 'badge', perms: JC_ACC, country: 'feat:job-costing.loaded_labour' },
          { label: 'Payroll true-up', hint: 'Approved payroll to the jobs by timesheet hours', link: JC + 'r/trueup', icon: 'published_with_changes', perms: JC_ACC, country: 'feat:job-costing.loaded_labour' },
        ] },
        { title: 'Contract', items: [   // v1.96.0
          { label: 'Variations', hint: 'Customer and subcontract variations – price, cost budget and time', link: JC + 'r/variation', icon: 'difference', perms: JC_ALL, country: 'feat:job-costing.variations' },
          { label: 'Advance payments', link: JC + 'r/advance', icon: 'payments', perms: JC_ACC, country: 'feat:job-costing.advances' },
          { label: 'Price adjustment', hint: 'Base and market rates of materials with a threshold', link: JC + 'r/pricebase', icon: 'price_change', perms: JC_ACC, country: 'feat:job-costing.price_adjustment' },
          { label: 'Bank guarantees', link: JC + 'r/guarantee', icon: 'verified_user', perms: JC_ALL, country: 'feat:job-costing.guarantees' },
        ] },
        { title: 'Subcontracts', items: [   // v1.96.0
          { label: 'Subcontractor bids', link: JC + 'r/subbid', icon: 'gavel', perms: JC_ALL, country: 'feat:job-costing.subcontracts' },
          { label: 'Subcontracts', link: JC + 'r/subcontract', icon: 'handshake', perms: JC_ALL, country: 'feat:job-costing.subcontracts' },
          { label: 'Subcontractor certificates', hint: 'Certified work less retention, advance and back-charges → the supplier bill', link: JC + 'r/subcert', icon: 'fact_check', perms: JC_ALL, country: 'feat:job-costing.subcontracts' },
          { label: 'Back-charges', link: JC + 'r/backcharge', icon: 'money_off', perms: JC_ALL, country: 'feat:job-costing.subcontracts' },
        ] },
        { title: 'Control', items: [   // v1.96.0
          { label: 'Forecasts at completion', link: JC + 'r/forecast', icon: 'query_stats', perms: JC_ALL, country: 'feat:job-costing.forecast_ev' },
          { label: 'Earned value', link: JC + 'r/evsnap', icon: 'speed', perms: JC_ALL, country: 'feat:job-costing.forecast_ev' },
          { label: 'Site queries, snags and defects', hint: 'RFIs with the answer due date, snags, defects – Projects tickets of the job', link: JC + 'r/siteticket', icon: 'report_problem', perms: JC_ALL, country: 'feat:job-costing.site_tickets' },
        ] },
        { title: 'Labour on site', items: [   // v1.97.0
          { label: 'Crews', hint: 'Crews with their foreman, site kiosk and competencies', link: JC + 'r/crew', icon: 'groups', perms: JC_ALL, country: 'feat:job-costing.site_sheets' },
          { label: 'Daily site sheets', hint: 'Filled from the site kiosk punches: normal, overtime, idle', link: JC + 'r/sitesheet', icon: 'assignment', perms: JC_ALL, country: 'feat:job-costing.site_sheets' },
          { label: 'Labour rates', link: JC + 'r/labourrate', icon: 'request_quote', perms: JC_ACC, country: 'feat:job-costing.labour_rates' },
          { label: 'Camp and transport', hint: 'Spread over the jobs by man-days', link: JC + 'r/shared', icon: 'airport_shuttle', perms: JC_ACC, country: 'feat:job-costing.shared_costs' },
          { label: 'Job cost by unit', link: JC + 'r/unitalloc', icon: 'apartment', perms: JC_ACC, country: 'feat:job-costing.unit_costing' },
        ] },
        { title: 'Building blocks', items: [   // v1.98.0
          { label: 'Retainers', hint: 'A fixed fee every month or quarter with included hours', link: JC + 'r/retainer', icon: 'event_repeat', perms: JC_ACC, country: 'feat:job-costing.retainers' },
          { label: 'Pass-through charges', link: JC + 'r/passthrough', icon: 'forward', perms: JC_ACC, country: 'feat:job-costing.pass_through' },
          { label: 'Resource deployment', link: JC + 'r/deployment', icon: 'precision_manufacturing', perms: JC_ALL, country: 'feat:job-costing.deployment' },
          { label: 'Cost accruals', link: JC + 'r/accrual', icon: 'pending_actions', perms: JC_ACC, country: 'feat:job-costing.accruals' },
          { label: 'Bookings', hint: 'Cranes, pumps, rooms – no double booking', link: JC + 'r/booking', icon: 'event_available', perms: JC_ALL, country: 'feat:job-costing.bookings' },
          { label: 'Funding sources', link: JC + 'r/funding', icon: 'account_balance', perms: JC_ACC, country: 'feat:job-costing.funding' },
          { label: 'Agency labour', hint: "Manpower suppliers' invoices matched to the site sheets", link: JC + 'r/agency', icon: 'badge', perms: JC_ACC, country: 'feat:job-costing.agency_labour' },
          { label: 'Manpower plan', link: JC + 'r/manpower', icon: 'groups_2', perms: JC_ALL, country: 'feat:job-costing.manpower_plan' },
        ] },
        { title: 'Approvals, customers and plans', items: [   // v1.99.0
          { label: 'Approvals', hint: 'Estimates, revisions and site material requests waiting for their level', link: JC + 'r/approval', icon: 'approval', perms: JC_ALL, country: 'feat:job-costing.approvals' },
          { label: 'Approval levels', hint: 'Levels by users or role, from an amount, with escalation', link: JC + 'r/applevel', icon: 'stairs', perms: JC_ALL, country: 'feat:job-costing.approvals' },
          { label: 'Customers of the job', hint: 'Other customers billed on a job', link: JC + 'r/jobcustomer', icon: 'group', perms: JC_ALL, country: 'feat:job-costing.several_customers' },
          { label: 'Monthly budget', link: JC + 'r/budgetmonth', icon: 'calendar_month', perms: JC_ALL, country: 'feat:job-costing.monthly_budget' },
          { label: 'Plan templates', hint: 'The tasks of a job by industry, with hold points and permits', link: JC + 'r/plan', icon: 'account_tree', perms: JC_ALL, country: 'feat:job-costing.plan_templates' },
        ] },
        //JC-PHASE-ITEMS
      ] },
      { key: 'jc-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Job Costing', items: [
          { label: 'Job cost and profit', link: RC + 'jc-profit', icon: 'trending_up', perms: JC_ALL },
          { label: 'Cost by type and category', link: RC + 'jc-by-category', icon: 'category', perms: JC_ALL },
          { label: 'Budget against actual', link: RC + 'jc-budget', icon: 'savings', perms: JC_ALL },
          { label: 'Work package profitability', link: RC + 'jc-packages', icon: 'account_tree', perms: JC_ALL },
          { label: 'Estimated against actual', link: RC + 'jc-est-actual', icon: 'compare_arrows', perms: JC_ALL },
          { label: 'Job cost detail', link: RC + 'jc-detail', icon: 'list', perms: JC_ALL },
          { label: 'Job against the general ledger', link: RC + 'jc-glcheck', icon: 'balance', perms: JC_ACC },
          { label: 'Billing and retention', link: RC + 'jc-billing', icon: 'request_page', perms: JC_ALL, country: 'feat:job-costing.billing_methods' },   // v1.95.0
          { label: 'Over and under billing (WIP)', link: RC + 'jc-wip', icon: 'percent', perms: JC_ACC, country: 'feat:job-costing.poc_revenue' },
          { label: 'Job cash flow', link: RC + 'jc-cash', icon: 'waterfall_chart', perms: JC_ALL, country: 'feat:job-costing.job_cash_flow' },
          { label: 'Labour cost and true-up', link: RC + 'jc-labour', icon: 'badge', perms: JC_ACC, country: 'feat:job-costing.loaded_labour' },
          { label: 'Variations register', link: RC + 'jc-variations', icon: 'difference', perms: JC_ALL, country: 'feat:job-costing.variations' },   // v1.96.0
          { label: 'Subcontract ledger', link: RC + 'jc-subcontracts', icon: 'handshake', perms: JC_ALL, country: 'feat:job-costing.subcontracts' },
          { label: 'Forecast and earned value', link: RC + 'jc-forecast', icon: 'query_stats', perms: JC_ALL, country: 'feat:job-costing.forecast_ev' },
          { label: 'Bank guarantees', link: RC + 'jc-guarantees', icon: 'verified_user', perms: JC_ACC, country: 'feat:job-costing.guarantees' },
          { label: 'Site queries, snags and defects', link: RC + 'jc-tickets', icon: 'report_problem', perms: JC_ALL, country: 'feat:job-costing.site_tickets' },
          { label: 'Foreign-currency contracts', link: RC + 'jc-fx', icon: 'currency_exchange', perms: JC_ACC, country: 'feat:job-costing.foreign_currency' },
          { label: 'Site labour', link: RC + 'jc-site-labour', icon: 'groups', perms: JC_ALL, country: 'feat:job-costing.site_sheets' },   // v1.97.0
          { label: 'Camp and transport by job', link: RC + 'jc-shared', icon: 'airport_shuttle', perms: JC_ACC, country: 'feat:job-costing.shared_costs' },
          { label: 'Job cost by unit', link: RC + 'jc-units', icon: 'apartment', perms: JC_ACC, country: 'feat:job-costing.unit_costing' },
          { label: 'Manpower plan against actual', link: RC + 'jc-manpower', icon: 'groups_2', perms: JC_ALL, country: 'feat:job-costing.manpower_plan' },   // v1.98.0
          { label: 'Resource deployment', link: RC + 'jc-deployment', icon: 'precision_manufacturing', perms: JC_ALL, country: 'feat:job-costing.deployment' },
          { label: 'Job funding', link: RC + 'jc-funding', icon: 'account_balance', perms: JC_ACC, country: 'feat:job-costing.funding' },
          { label: 'Agency labour matching', link: RC + 'jc-agency', icon: 'badge', perms: JC_ACC, country: 'feat:job-costing.agency_labour' },
          { label: 'Customer statement (job-wise)', link: RC + 'jc-cust-statement', icon: 'receipt_long', perms: JC_ACC },   // v1.99.0
          { label: 'Supplier statement (job-wise)', link: RC + 'jc-supp-statement', icon: 'receipt', perms: JC_ACC },
          { label: 'Customer open items (job-wise)', link: RC + 'jc-cust-open', icon: 'pending', perms: JC_ACC },
          { label: 'Supplier open items (job-wise)', link: RC + 'jc-supp-open', icon: 'pending_actions', perms: JC_ACC },
          { label: 'Job outstanding incl. retention', link: RC + 'jc-outstanding', icon: 'account_balance_wallet', perms: JC_ACC },
          { label: 'Retention outstanding', link: RC + 'jc-retention-out', icon: 'lock_clock', perms: JC_ACC },
          { label: 'Retention release schedule', link: RC + 'jc-retention-stages', icon: 'event_available', perms: JC_ACC },
          { label: 'TDS on claims and subcontractor bills (India)', link: RC + 'jc-tds', icon: 'receipt_long', perms: JC_ACC },
          { label: 'Supplier balance (job-wise)', link: RC + 'jc-supp-balance', icon: 'account_balance', perms: JC_ACC },
          { label: 'Revenue register', link: RC + 'jc-revenue-register', icon: 'point_of_sale', perms: JC_ACC },
          { label: 'Sales register / quotations', link: RC + 'jc-sales-register', icon: 'sell', perms: JC_ALL },
          { label: 'Purchase register (job-wise)', link: RC + 'jc-purchase-register', icon: 'shopping_cart', perms: JC_ALL },
          { label: 'Job profit and loss', link: RC + 'jc-pnl', icon: 'stacked_line_chart', perms: JC_ACC },
          { label: 'Contract summary', link: RC + 'jc-contract-summary', icon: 'gavel', perms: JC_ACC },
          { label: 'Revenue by revenue type', link: RC + 'jc-revenue-type', icon: 'donut_small', perms: JC_ACC },
          { label: 'Estimated against actual – item-wise', link: RC + 'jc-est-item', icon: 'compare_arrows', perms: JC_ALL },
          { label: 'Billing status by billing method', link: RC + 'jc-billing-status', icon: 'request_page', perms: JC_ACC },
          { label: 'Materials issued to jobs', link: RC + 'jc-materials', icon: 'inventory_2', perms: JC_ALL },
          { label: 'Material purchase against usage', link: RC + 'jc-purchase-usage', icon: 'compare', perms: JC_ALL },
          { label: 'Production orders (job-wise)', link: RC + 'jc-mo', icon: 'precision_manufacturing', perms: JC_ALL },
          { label: 'Finished items with raw materials', link: RC + 'jc-finished-rm', icon: 'account_tree', perms: JC_ALL },
          { label: 'Labour and overtime', link: RC + 'jc-labour-ot', icon: 'schedule', perms: JC_ACC },
          { label: 'Item price history', link: RC + 'jc-price-history', icon: 'price_change', perms: JC_ALL, country: 'feat:job-costing.price_history' },
          { label: 'Monthly budget against actual', link: RC + 'jc-monthly-budget', icon: 'calendar_month', perms: JC_ALL, country: 'feat:job-costing.monthly_budget' },
          { label: 'Cost by product category (tree)', link: RC + 'jc-product-categ', icon: 'category', perms: JC_ACC },
          //JC-PHASE-REPORTS
        ] },
      ] },
      { key: 'jc-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Cost structure', items: [
          { label: 'Cost types', link: JC + 'r/costtype', icon: 'layers', perms: JC_ALL },
          { label: 'Cost categories', link: JC + 'r/category', icon: 'category', perms: JC_ALL },
          { label: 'Contract types', link: JC + 'r/contracttype', icon: 'gavel', perms: JC_ALL, country: 'feat:job-costing.contracts' },
          { label: 'Job types', link: JC + 'r/jobtype', icon: 'work', perms: JC_ALL },
          { label: 'Line layouts', hint: 'Price parts and information columns of estimate lines', link: JC + 'r/layout', icon: 'view_column', perms: JC_ALL, country: 'feat:job-costing.line_columns' },
          { label: 'Customers and subcontractors', link: JC + 'r/partnerjob', icon: 'diversity_2', perms: JC_ALL },
          { label: 'Item cost categories', link: JC + 'r/itemcost', icon: 'inventory_2', perms: JC_ALL },
          { label: 'Quantity formulas', hint: '2×(L+W)×H … for estimate lines', link: JC + 'r/formula', icon: 'functions', perms: JC_ALL, country: 'feat:job-costing.formulas' },   // v1.98.0
          //JC-PHASE-SETUP
          { label: 'Features', hint: 'Budget control, line columns, retention, billing methods, contract management …', link: JC + 'setup/features', icon: 'toggle_on', perms: JC_MGR },
          { label: 'Job Costing setup', hint: 'Job numbers, budget control, accounts, cost lock date', link: JC + 'setup', icon: 'tune', perms: JC_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.83.0 Garage app (workshop management)
  {
    title: 'Garage', suite: 'garage', apps: [
      { key: 'gr-home', label: 'Garage home', icon: 'home', parents: ['zeo-garage'], sections: [
        { title: 'Overview', items: [
          { label: 'Workshop dashboard', hint: 'Vehicles in the workshop, approvals, parts, ready for pickup, late, revenue, technicians on the clock', link: GR + 'home', icon: 'speed' },
        ] },
      ] },
      { key: 'gr-workshop', label: 'Workshop', icon: 'car_repair', sections: [
        { title: 'Front desk', items: [
          { label: 'Appointments', hint: 'Phone, WhatsApp, online and reminder bookings', link: GR + 'r/appointment', icon: 'event', perms: GR_ALL },
          { label: 'Job cards', hint: 'The job queue – list or board', link: GR + 'r/job', icon: 'assignment', perms: GR_ALL },
          { label: 'Waiting for approval', link: GR + 'r/job?status=approval', icon: 'approval', perms: GR_ADV },
          { label: 'Ready for pickup', link: GR + 'r/job?status=ready', icon: 'directions_car', perms: GR_ALL },
          { label: 'Vehicles', hint: 'Every vehicle with its service history', link: GR + 'r/vehicle', icon: 'directions_car_filled', perms: GR_ALL },
          { label: 'Customers', link: MS + 'r/partner', icon: 'diversity_2', perms: [...GR_ALL, 'mst_manager', 'mst_viewer'] },
        ] },
        { title: 'Shop floor', items: [
          { label: 'Inspections', link: GR + 'r/inspection', icon: 'fact_check', perms: GR_ALL, country: 'feat:garage.inspection' },
          { label: 'Work in progress', link: GR + 'r/job?status=in_progress', icon: 'build', perms: GR_ALL },
          { label: 'Waiting for parts', link: GR + 'r/job?status=parts', icon: 'inventory', perms: GR_ALL },
          { label: 'Technician time', link: GR + 'r/time', icon: 'timer', perms: GR_ALL, country: 'feat:garage.clock' },
        ] },
        { title: 'Customers', items: [
          { label: 'Service reminders', link: GR + 'r/reminder', icon: 'notifications_active', perms: GR_ALL, country: 'feat:garage.reminders' },
          { label: 'Messages (WhatsApp / SMS)', link: GR + 'r/message', icon: 'chat', perms: GR_ALL },
        ] },
      ] },
      { key: 'gr-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Garage', items: [
          { label: 'Job queue', link: RC + 'gar-queue', icon: 'view_kanban', perms: GR_ALL },
          { label: 'Job profitability', link: RC + 'gar-profit', icon: 'trending_up', perms: GR_MGR },
          { label: 'Technician productivity', link: RC + 'gar-technicians', icon: 'engineering', perms: GR_MGR },
          { label: 'Insurance claims', link: RC + 'gar-insurance', icon: 'shield', perms: GR_ALL, country: 'feat:garage.insurance' },
          { label: 'Revenue by job type', link: RC + 'gar-by-type', icon: 'pie_chart', perms: GR_ALL },
          { label: 'Revenue by labour operation', link: RC + 'gar-by-operation', icon: 'handyman', perms: GR_ALL },
          { label: 'Parts used on jobs', link: RC + 'gar-parts', icon: 'settings', perms: GR_ALL },
          { label: 'Service reminders due', link: RC + 'gar-reminders', icon: 'notifications', perms: GR_ALL },
          { label: 'Customer feedback', link: RC + 'gar-feedback', icon: 'star', perms: GR_ALL },
        ] },
      ] },
      { key: 'gr-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Workshop', items: [
          { label: 'Technicians', link: GR + 'r/technician', icon: 'engineering', perms: GR_ALL },
          { label: 'Bays', link: GR + 'r/bay', icon: 'garage', perms: GR_ALL },
          { label: 'Labour operations', hint: 'Flat-rate hours, usual parts, concern words', link: GR + 'r/service', icon: 'handyman', perms: GR_ALL },
          { label: 'Service packages', link: GR + 'r/package', icon: 'inventory_2', perms: GR_ALL, country: 'feat:garage.packages' },
          { label: 'Fleet contracts', link: GR + 'r/fleet', icon: 'local_shipping', perms: GR_ALL, country: 'feat:garage.fleet' },
          { label: 'Checklists', link: GR + 'r/checklist', icon: 'checklist', perms: GR_ALL, country: 'feat:garage.inspection' },
          { label: 'Fault codes (DTC)', link: GR + 'r/fault', icon: 'error', perms: GR_ALL, country: 'feat:garage.diagnostics' },
          { label: 'Makes and models', link: GR + 'r/brand', icon: 'directions_car', perms: GR_ALL },
          { label: 'Skills', link: GR + 'r/skill', icon: 'school', perms: GR_ALL },
          { label: 'Message texts', link: GR + 'r/template', icon: 'sms', perms: GR_ALL },
          { label: 'Parts (items)', link: MS + 'r/item', icon: 'category', perms: [...GR_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Features', link: GR + 'setup/features', icon: 'toggle_on', perms: GR_MGR },
          { label: 'Garage setup', hint: 'Labour rate, parts store, approvals, invoicing, reminders, WhatsApp, review link', link: GR + 'setup', icon: 'tune', perms: GR_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.77.0 Sales app
  {
    title: 'Sales', suite: 'sales', apps: [
      { key: 'sl-home', label: 'Sales home', icon: 'home', parents: ['zeo-sales'], sections: [
        { title: 'Overview', items: [
          { label: 'Sales home', hint: 'Sales this month, quotations, to deliver, to invoice, approvals', link: SL + 'home', icon: 'home' },
        ] },
      ] },
      { key: 'sl-orders', label: 'Orders', icon: 'receipt_long', sections: [
        { title: 'Selling', items: [
          { label: 'Quotations', link: SL + 'r/order?status=quote', icon: 'request_quote', perms: SL_ALL },
          { label: 'Quotation from an enquiry', hint: 'Upload or paste the customer\'s e-mail, PDF, Excel or photo (v1.79.4)', link: SL + 'capture/sales_quote', icon: 'document_scanner', perms: ['sal_manager', 'sal_user'] },
          { label: 'Order from a customer PO', hint: 'Upload the customer\'s LPO – matched and confirmed (v1.79.4)', link: SL + 'capture/sales_order', icon: 'document_scanner', perms: ['sal_manager', 'sal_user'] },
          { label: 'Sales orders', link: SL + 'r/order?status=confirmed', icon: 'shopping_cart', perms: SL_ALL },
          { label: 'All quotations and orders', link: SL + 'r/order', icon: 'list_alt', perms: SL_ALL },
          { label: 'Waiting for approval', link: SL + 'r/order?status=approval', icon: 'approval', perms: SL_MGR, country: 'feat:sales.approvals' },
          { label: 'On credit hold', link: SL + 'r/order?status=hold', icon: 'block', perms: SL_MGR, country: 'feat:sales.credit' },
          { label: 'Price agreements', link: SL + 'r/agreement', icon: 'handshake', perms: SL_ALL, country: 'feat:sales.agreements' },   // v1.83.3.1
          { label: 'Blanket orders', link: SL + 'r/order?kind=blanket', icon: 'inventory', perms: SL_ALL, country: 'feat:sales.blanket' },   // v1.83.3.1
          { label: 'Orders on hold', link: RC + 'sal-holds', icon: 'pause_circle', perms: SL_ALL, country: 'feat:sales.holds' },   // v1.83.3.1
          { label: 'Customers', link: MS + 'r/partner', icon: 'diversity_2', perms: [...SL_ALL, 'mst_manager', 'mst_viewer'] },
        ] },
        { title: 'Fulfilment and billing', items: [
          { label: 'Deliveries', link: SL + 'r/delivery', icon: 'local_shipping', perms: SL_ALL },
          { label: 'Pro-forma invoices', link: SL + 'r/proforma', icon: 'request_quote', perms: SL_ALL, country: 'feat:sales.proforma' },   // v1.103.0
          { label: 'Sales invoices', link: SL + 'r/invoice', icon: 'receipt', perms: SL_ALL },
          { label: 'Customer returns', link: SL + 'r/return', icon: 'assignment_return', perms: SL_ALL, country: 'feat:sales.returns' },
          { label: 'Commissions', link: SL + 'r/commission', icon: 'paid', perms: SL_ALL, country: 'feat:sales.commissions' },
        ] },
      ] },
      { key: 'sl-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Sales', items: [
          { label: 'Sales by customer', link: RC + 'sal-by-customer', icon: 'groups', perms: SL_ALL },
          { label: 'Sales by item', link: RC + 'sal-by-item', icon: 'category', perms: SL_ALL },
          { label: 'Sales by salesperson', link: RC + 'sal-by-salesperson', icon: 'badge', perms: SL_ALL },
          { label: 'Sales by month', link: RC + 'sal-by-month', icon: 'calendar_month', perms: SL_ALL },
          { label: 'Backorders', link: RC + 'sal-backorders', icon: 'pending_actions', perms: SL_ALL },
          { label: 'Delivered, not invoiced', link: RC + 'sal-to-invoice', icon: 'receipt_long', perms: SL_ALL },
          { label: 'Quotation conversion', link: RC + 'sal-conversion', icon: 'trending_up', perms: SL_ALL },
          { label: 'Commissions', link: RC + 'sal-commissions', icon: 'paid', perms: SL_MGR, country: 'feat:sales.commissions' },
          { label: 'Commission statements', link: SL + 'r/comm_statement', icon: 'request_quote', perms: SL_MGR, country: 'feat:sales.commissions' },   // v1.83.3.4; v1.101.2 the statements (was a report that does not exist); v1.106.11 the feature is "commissions" – "commission_plans" does not exist, so the option showed with the feature off and the page said "You have no access"
          { label: 'Warranties', link: RC + 'sal-warranties', icon: 'verified', perms: SL_ALL, country: 'feat:sales.warranty' },   // v1.83.3.4
          { label: 'Sales KPIs', link: RC + 'sal-kpis', icon: 'speed', perms: SL_ALL, country: 'feat:sales.kpis' },   // v1.83.3.4
          { label: 'Billing milestones', link: RC + 'sal-milestones', icon: 'flag', perms: SL_ALL, country: 'feat:sales.milestones' },   // v1.83.3.3
          { label: 'Retentions', link: RC + 'sal-retentions', icon: 'lock', perms: SL_ALL, country: 'feat:sales.retentions' },   // v1.83.3.3
          { label: 'Recurring invoices', link: RC + 'sal-recurring', icon: 'autorenew', perms: SL_ALL, country: 'feat:sales.recurring' },   // v1.83.3.3
          { label: 'Payment reminders', link: RC + 'sal-dunning', icon: 'mark_email_unread', perms: SL_ALL, country: 'feat:sales.dunning' },   // v1.83.3.3
          { label: 'Delivery schedule', link: RC + 'sal-schedule', icon: 'event_upcoming', perms: SL_ALL, country: 'feat:sales.schedules' },   // v1.83.3.2
          { label: 'Available to promise', link: RC + 'sal-atp', icon: 'event_available', perms: SL_ALL, country: 'feat:sales.atp' },   // v1.83.3.2
          { label: 'Shipments', link: RC + 'sal-shipments', icon: 'local_shipping', perms: SL_ALL },   // v1.83.3.2
          { label: 'Consignment stock at customers', link: RC + 'sal-consignment', icon: 'store', perms: SL_ALL, country: 'feat:sales.consignment' },   // v1.83.3.2
          { label: 'Price agreements', link: RC + 'sal-agreements', icon: 'handshake', perms: SL_ALL, country: 'feat:sales.agreements' },   // v1.83.3.1
          { label: 'Blanket orders', link: RC + 'sal-blankets', icon: 'inventory', perms: SL_ALL, country: 'feat:sales.blanket' },   // v1.83.3.1
          { label: 'Price history', link: RC + 'sal-price-history', icon: 'history', perms: SL_ALL, country: 'feat:sales.price_history' },   // v1.83.3.1
          { label: 'Margin simulation', link: RC + 'sal-margin-sim', icon: 'calculate', perms: SL_MGR, country: 'feat:sales.price_history' },   // v1.83.3.1
        ] },
      ] },
      { key: 'sl-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Selling', items: [
          { label: 'Price rules and promotions', link: SL + 'r/rule', icon: 'sell', perms: SL_ALL, country: 'feat:sales.price_rules' },
          { label: 'Commission plans', link: SL + 'r/commission_plan', icon: 'percent', perms: SL_MGR, country: 'feat:sales.commissions' },   // v1.83.3.4
          { label: 'Item warranties', link: SL + 'r/itemwarranty', icon: 'verified', perms: SL_ALL, country: 'feat:sales.warranty' },   // v1.83.3.4
          { label: 'Dunning levels', link: SL + 'r/dunninglevel', icon: 'stairs', perms: SL_ALL, country: 'feat:sales.dunning' },   // v1.83.3.3
          { label: 'Carriers', link: SL + 'r/carrier', icon: 'local_shipping', perms: SL_ALL, country: 'feat:sales.carriers' },   // v1.83.3.2
          { label: 'Order types and templates', link: SL + 'r/otype', icon: 'category', perms: SL_ALL, country: 'feat:sales.order_types' },   // v1.83.3.1
          { label: 'Customers\' item codes', link: SL + 'r/custitem', icon: 'qr_code_2', perms: SL_ALL, country: 'feat:sales.customer_codes' },   // v1.83.3.1
          { label: 'Hold reasons', link: SL + 'r/holdreason', icon: 'pause_circle', perms: SL_ALL, country: 'feat:sales.holds' },   // v1.83.3.1
          { label: 'Price changes', link: SL + 'r/pricechange', icon: 'history', perms: SL_ALL, country: 'feat:sales.price_history' },   // v1.83.3.1
          { label: 'Price books', hint: 'The shared price lists of Masters', link: SL + 'r/price_book', icon: 'menu_book', perms: SL_ALL, country: 'feat:sales.price_books' },
          { label: 'Payment terms', link: SL + 'r/payment_term', icon: 'schedule', perms: SL_ALL },
          { label: 'Items', link: MS + 'r/item', icon: 'category', perms: [...SL_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Sales teams', link: SL + 'r/team', icon: 'groups_2', perms: SL_ALL, country: 'feat:sales.commissions' },
          { label: 'Features', hint: 'Standard features on; switch on price rules, approvals, credit control, returns …', link: SL + 'setup/features', icon: 'toggle_on', perms: SL_MGR },
          { label: 'Sales setup', hint: 'Invoicing policy, credit control, approvals, default warehouse, commissions', link: SL + 'setup', icon: 'tune', perms: SL_MGR },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.76.0 Accounting app (the general ledger)
  {
    title: 'Accounting', suite: 'accounting', apps: [
      { key: 'gl-home', label: 'Accounting home', icon: 'home', parents: ['zeo-ledger'], sections: [
        { title: 'Overview', items: [
          { label: 'Accounting home', hint: 'Cash and bank, customers and suppliers, profit, VAT this period', link: GL + 'home', icon: 'home' },
        ] },
      ] },
      { key: 'gl-sales', label: 'Customers', icon: 'request_quote', sections: [
        { title: 'Customers', items: [
          { label: 'Customer invoices', link: GL + 'r/doc?kind=invoice', icon: 'receipt_long', perms: GL_AR },
          { label: 'Credit notes', link: GL + 'r/doc?kind=credit', icon: 'undo', perms: GL_AR },
          { label: 'Receipts', hint: 'Allocated to invoices; post-dated cheques', link: GL + 'r/payment?kind=receipt', icon: 'savings', perms: GL_AR },
          { label: 'Customers', link: MS + 'r/partner', icon: 'diversity_2', perms: [...GL_ALL, 'mst_manager', 'mst_viewer'] },
          { label: 'Customer ageing', link: RC + 'gl-ar-ageing', icon: 'hourglass_bottom', perms: GL_AR },
          { label: 'Customer ledger', hint: 'Every transaction of a customer with the running balance', link: RC + 'gl-customer-ledger', icon: 'receipt_long', perms: GL_AR },   // v1.79.3
          { label: 'Customer statement', hint: 'Open invoices with the post-dated cheques received and the net balance', link: RC + 'gl-customer-statement', icon: 'request_quote', perms: GL_AR },   // v1.79.3
        ] },
      ] },
      { key: 'gl-purchases', label: 'Suppliers', icon: 'shopping_bag', sections: [
        { title: 'Suppliers', items: [
          { label: 'Supplier bills', link: GL + 'r/doc?kind=bill', icon: 'description', perms: GL_AP },
          { label: 'Debit notes', link: GL + 'r/doc?kind=debit', icon: 'redo', perms: GL_AP },
          { label: 'Payments', hint: 'Allocated to bills; post-dated cheques issued', link: GL + 'r/payment?kind=payment', icon: 'payments', perms: GL_AP },
          { label: 'Supplier ageing', link: RC + 'gl-ap-ageing', icon: 'hourglass_bottom', perms: GL_AP },
          { label: 'Supplier ledger', hint: 'Every transaction of a supplier with the running balance', link: RC + 'gl-supplier-ledger', icon: 'receipt_long', perms: GL_AP },   // v1.79.3
          { label: 'Supplier statement', hint: 'Open bills with the post-dated cheques issued and the net balance', link: RC + 'gl-supplier-statement', icon: 'request_quote', perms: GL_AP },   // v1.79.3
        ] },
      ] },
      { key: 'gl-bank', label: 'Bank and cash', icon: 'account_balance_wallet', sections: [
        { title: 'Bank and cash', items: [
          { label: 'All receipts and payments', link: GL + 'r/payment', icon: 'swap_vert', perms: GL_ALL },
          { label: 'Post-dated cheques', link: GL + 'r/payment?status=pdc', icon: 'event', perms: GL_ALL, country: 'feat:accounting.pdc' },
          { label: 'Transfers between accounts', link: GL + 'r/payment?kind=transfer', icon: 'sync_alt', perms: GL_ACC },
          { label: 'Bank statements', hint: 'Match automatically, book charges', link: GL + 'r/statement', icon: 'account_balance', perms: GL_ACC, country: 'feat:accounting.bank_rec' },
          { label: 'Bank reconciliation', link: RC + 'gl-bank-rec', icon: 'rule', perms: GL_ACC },
          { label: 'Banking home', link: RC + 'gl-banking', icon: 'account_balance', perms: GL_ACC, country: 'feat:accounting.bank_rec' },   // v1.83.2.1
          { label: 'Bank reconciliation statement', link: RC + 'gl-bank-rec-at', icon: 'rule', perms: GL_ACC, country: 'feat:accounting.bank_rec' },   // v1.83.2.1
          { label: 'Bank and cash book', link: RC + 'gl-bank-book', icon: 'menu_book', perms: GL_ACC },   // v1.83.2.1
          { label: 'Daily cash position', link: RC + 'gl-cash-position', icon: 'monitoring', perms: GL_ACC },   // v1.83.2.1
          { label: 'PDC deposit slips', link: GL + 'r/deposit', icon: 'move_to_inbox', perms: GL_ACC, country: 'feat:accounting.pdc_slips' },   // v1.83.2.1
          { label: 'Post-dated cheques register', link: RC + 'gl-pdc-register', icon: 'event', perms: GL_ACC, country: 'feat:accounting.pdc' },   // v1.83.2.1
          { label: 'Returned cheques', link: RC + 'gl-bounced', icon: 'assignment_return', perms: GL_ACC, country: 'feat:accounting.pdc' },   // v1.83.2.1
          { label: 'Cheque register', link: RC + 'gl-cheque-register', icon: 'receipt', perms: GL_ACC, country: 'feat:accounting.bank_accounts' },   // v1.83.2.1
          { label: 'Petty cash top-ups', link: GL + 'r/topup', icon: 'local_atm', perms: GL_ALL, country: 'feat:accounting.petty_cash' },   // v1.83.2.1
          { label: 'Cash counts', link: GL + 'r/cashcount', icon: 'calculate', perms: GL_ACC, country: 'feat:accounting.petty_cash' },   // v1.83.2.1
          { label: 'Card and gateway settlements', link: GL + 'r/settlement', icon: 'credit_card', perms: GL_ACC, country: 'feat:accounting.card_settlements' },   // v1.83.2.1
          { label: 'IBAN changes', link: GL + 'r/ibanchange', icon: 'verified_user', perms: GL_ACC, country: 'feat:accounting.bank_accounts' },   // v1.83.2.1
          { label: 'Cash forecast', link: RC + 'gl-cash-forecast', icon: 'query_stats', perms: GL_ALL, country: 'feat:accounting.cash_forecast' },   // v1.83.2.3
          { label: 'Cash forecast items', link: RC + 'gl-cash-forecast-items', icon: 'list', perms: GL_ALL, country: 'feat:accounting.cash_forecast' },   // v1.83.2.3
          { label: 'Cash forecasts', link: GL + 'r/cashforecast', icon: 'insights', perms: GL_ALL, country: 'feat:accounting.cash_forecast' },   // v1.83.2.3
          { label: 'Forecast entries', link: GL + 'r/fcentry', icon: 'edit_calendar', perms: GL_ACC, country: 'feat:accounting.cash_forecast' },   // v1.83.2.3
          { label: 'Loans', link: GL + 'r/loan', icon: 'savings', perms: GL_ALL, country: 'feat:accounting.loans' },   // v1.83.2.2
          { label: 'Loan maturity', link: RC + 'gl-loan-maturity', icon: 'event_note', perms: GL_ALL, country: 'feat:accounting.loans' },   // v1.83.2.2
          { label: 'Loans against the ledger', link: RC + 'gl-loan-tie', icon: 'rule', perms: GL_ACC, country: 'feat:accounting.loans' },   // v1.83.2.2
          { label: 'Fixed deposits', link: GL + 'r/deposit_fd', icon: 'lock_clock', perms: GL_ALL, country: 'feat:accounting.fixed_deposits' },   // v1.83.2.2
          { label: 'Bank facilities', link: GL + 'r/facility', icon: 'account_balance', perms: GL_ALL, country: 'feat:accounting.facilities' },   // v1.83.2.2
          { label: 'Letters of credit and guarantee', link: GL + 'r/lclg', icon: 'verified', perms: GL_ALL, country: 'feat:accounting.facilities' },   // v1.83.2.2
        ] },
      ] },
      { key: 'gl-books', label: 'Books', icon: 'menu_book', sections: [
        { title: 'Books', items: [
          { label: 'Journal entries', link: GL + 'r/entry', icon: 'edit_note', perms: GL_ALL },
          { label: 'Recurring entries', link: GL + 'r/recurring', icon: 'event_repeat', perms: GL_ACC, country: 'feat:accounting.recurring' },
          { label: 'Journals from other apps', hint: 'Payroll, inventory, property … waiting to be posted', link: GL + 'r/journal?kind=outbox', icon: 'move_to_inbox', perms: GL_ACC },
          { label: 'Allocations', link: GL + 'r/allocrule', icon: 'call_split', perms: GL_ACC, country: 'feat:accounting.allocations' },   // v1.83.1.2
          { label: 'Journal templates', link: GL + 'r/jtemplate', icon: 'content_copy', perms: GL_ACC, country: 'feat:accounting.journal_templates' },   // v1.83.1.2
          { label: 'Prepayments and accruals', link: GL + 'r/schedule', icon: 'event_repeat', perms: GL_ACC, country: 'feat:accounting.schedules' },   // v1.83.1.2
          { label: 'Netting', link: GL + 'r/netting', icon: 'handshake', perms: GL_ACC, country: 'feat:accounting.netting' },   // v1.83.1.2
          { label: 'Write-offs', link: GL + 'r/writeoff', icon: 'remove_circle', perms: GL_ACC, country: 'feat:accounting.writeoffs' },   // v1.83.1.2
          { label: 'Month-end checklist', link: GL + 'r/closetask', icon: 'fact_check', perms: GL_ACC, country: 'feat:accounting.close_checklist' },   // v1.83.1.2
          { label: 'Asset revaluations', link: GL + 'r/assetreval', icon: 'trending_up', perms: GL_ACC, country: 'feat:accounting.asset_gl' },   // v1.83.1.3
          { label: 'Inter-company charges', link: GL + 'r/iccharge', icon: 'swap_horiz', perms: GL_ACC, country: 'feat:accounting.intercompany' },   // v1.83.1.3
          { label: 'Leases (IFRS 16)', link: GL + 'r/lease', icon: 'apartment', perms: GL_ACC, country: 'feat:accounting.leases' },   // v1.83.1.4
          { label: 'Expected credit loss (IFRS 9)', link: GL + 'r/ecl', icon: 'gpp_maybe', perms: ['gl_manager'], country: 'feat:accounting.ecl' },   // v1.83.1.4
        ] },
        { title: 'Tax', items: [
          { label: 'VAT returns', hint: 'VAT 201 by emirate; file and clear', link: GL + 'r/vat', icon: 'percent', perms: GL_ACC },
          { label: 'Corporate tax', hint: '9 % above AED 375,000; small business relief', link: GL + 'r/ct', icon: 'gavel', perms: GL_ACC, country: 'feat:accounting.corporate_tax' },
        ] },
      ] },
      { key: 'gl-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Financial statements', items: [
          { label: 'Trial balance', link: RC + 'gl-trial-balance', icon: 'balance', perms: GL_ALL },
          { label: 'Profit and loss', link: RC + 'gl-profit-loss', icon: 'trending_up', perms: GL_ALL },
          { label: 'Balance sheet', link: RC + 'gl-balance-sheet', icon: 'account_balance', perms: GL_ALL },
          { label: 'Cash flow', link: RC + 'gl-cash-flow', icon: 'water', perms: GL_ALL },
          { label: 'General ledger', link: RC + 'gl-general-ledger', icon: 'list_alt', perms: GL_ALL },
          { label: 'Journal register', link: RC + 'gl-journals', icon: 'view_list', perms: GL_ALL },
          { label: 'Budget against actual', link: RC + 'gl-budget', icon: 'insights', perms: GL_ALL, country: 'feat:accounting.budgets' },
        ] },
        { title: 'Analysis', items: [   // v1.79.3
          { label: 'Profit and loss by month', hint: 'A column for each month and the total', link: RC + 'gl-pl-monthly', icon: 'calendar_view_month', perms: GL_ALL },
          { label: 'Profit and loss – compared with last year', hint: 'Change and change %', link: RC + 'gl-pl-compare', icon: 'compare_arrows', perms: GL_ALL },
          { label: 'This year against last year – month, quarter, half year', hint: 'Variance and variance % month-wise', link: RC + 'gl-pl-variance', icon: 'stacked_line_chart', perms: GL_ALL },
          { label: 'Balance sheet – compared with last year', hint: 'At a date and one year earlier', link: RC + 'gl-bs-compare', icon: 'compare', perms: GL_ALL },
          { label: 'Profit and loss by cost centre', hint: 'A column for each cost centre and the total', link: RC + 'gl-pl-cost-centre', icon: 'hub', perms: GL_ALL, country: 'feat:accounting.cost_centres' },
          { label: 'Profit and loss by branch', hint: 'A column for each branch and the total', link: RC + 'gl-pl-branch', icon: 'store', perms: GL_ALL },
          { label: 'This year against last year by cost centre', hint: 'Month, quarter, half year with variance per cost centre', link: RC + 'gl-pl-variance-cc', icon: 'stacked_line_chart', perms: GL_ALL, country: 'feat:accounting.cost_centres' },
          { label: 'This year against last year by branch', hint: 'Month, quarter, half year with variance per branch', link: RC + 'gl-pl-variance-branch', icon: 'stacked_line_chart', perms: GL_ALL },
          { label: 'Trial balance by account group', hint: 'Tree: type › account group › account', link: RC + 'gl-tb-group', icon: 'account_tree', perms: GL_ALL },
          { label: 'Profit and loss – account group tree', hint: 'Income / expenses › account group › account', link: RC + 'gl-pl-tree', icon: 'account_tree', perms: GL_ALL },
          { label: 'Balance sheet – account group tree', hint: 'Assets / liabilities / equity › account group › account', link: RC + 'gl-bs-tree', icon: 'account_tree', perms: GL_ALL },
          { label: 'Trial balance – account group summary', hint: 'One line per account group', link: RC + 'gl-tb-group-summary', icon: 'summarize', perms: GL_ALL },
          { label: 'Budget against actual by month', hint: 'Per account, cost centre and month; by branch', link: RC + 'gl-budget-monthly', icon: 'stacked_bar_chart', perms: GL_ALL, country: 'feat:accounting.budgets' },
          { label: 'Financial ratios', hint: 'Liquidity, profitability, leverage, efficiency', link: RC + 'gl-ratios', icon: 'percent', perms: GL_ALL },
          { label: 'Exchange revaluation', link: RC + 'gl-revaluation', icon: 'currency_exchange', perms: GL_ACC, country: 'feat:accounting.multi_currency' },   // v1.83.2.4
          { label: 'Ageing in both currencies', link: RC + 'gl-ageing-fx', icon: 'hourglass_bottom', perms: GL_ALL, country: 'feat:accounting.currencies' },   // v1.83.2.4
          { label: 'Trial balance in the reporting currency', link: RC + 'gl-tb-reporting', icon: 'balance', perms: GL_ALL, country: 'feat:accounting.currencies' },   // v1.83.2.4
          { label: 'Profit and loss by dimension', link: RC + 'gl-pl-dimension', icon: 'category', perms: GL_ALL, country: 'feat:accounting.dimensions' },   // v1.83.1
          { label: 'Report by hierarchy', link: RC + 'gl-hierarchy', icon: 'account_tree', perms: GL_ALL, country: 'feat:accounting.hierarchies' },   // v1.83.1
          { label: 'Trial balance with audit adjustments', link: RC + 'gl-tb-audit', icon: 'fact_check', perms: GL_ALL, country: 'feat:accounting.audit_period' },   // v1.83.1.2
          { label: 'Statement of changes in equity', link: RC + 'gl-equity', icon: 'pie_chart', perms: GL_ALL },   // v1.83.1.2
          { label: 'Budget against actual and commitments', link: RC + 'gl-budget-control', icon: 'savings', perms: GL_ALL, country: 'feat:accounting.budget_versions' },   // v1.83.1.3
          { label: 'Fixed asset register against the ledger', link: RC + 'gl-asset-tie', icon: 'inventory_2', perms: GL_ALL, country: 'feat:accounting.asset_gl' },   // v1.83.1.3
          { label: 'Inter-company balances', link: RC + 'gl-ic-balances', icon: 'swap_horiz', perms: GL_ALL, country: 'feat:accounting.intercompany' },   // v1.83.1.3
          { label: 'Consolidated trial balance', link: RC + 'gl-consolidation', icon: 'account_balance', perms: GL_ALL, country: 'feat:accounting.consolidation' },   // v1.83.1.3
          { label: 'Trial balance by book', link: RC + 'gl-tb-book', icon: 'library_books', perms: GL_ALL, country: 'feat:accounting.parallel_books' },   // v1.83.1.4
          { label: 'Balance confirmations', link: RC + 'gl-confirmations', icon: 'mark_email_read', perms: GL_ALL },   // v1.83.1.4
          { label: 'Financial statements pack', link: RC + 'gl-statements-pack', icon: 'library_books', perms: GL_ALL, country: 'feat:accounting.statement_notes' },   // v1.83.1.4
          { label: 'Lease liabilities', link: RC + 'gl-lease-maturity', icon: 'apartment', perms: GL_ALL, country: 'feat:accounting.leases' },   // v1.83.1.4
        ] },
        { title: 'Designed statements', items: [   // v1.79.4 financial report designer
          { label: 'Financial report designer', hint: 'Statements laid out to the customer\'s requirement – open a design, then "Open the report"', link: GL + 'r/finreport', icon: 'design_services', perms: GL_ALL, country: 'feat:accounting.report_designer' },
        ] },
        { title: 'Tax and checks', items: [
          { label: 'VAT 201', link: RC + 'gl-vat201', icon: 'percent', perms: GL_ACC },
          { label: 'VAT audit file', link: RC + 'gl-vat-audit', icon: 'fact_check', perms: GL_ACC },
          { label: 'Corporate tax computation', link: RC + 'gl-corporate-tax', icon: 'gavel', perms: GL_ACC, country: 'feat:accounting.corporate_tax' },
          { label: 'Books integrity check', link: RC + 'gl-integrity', icon: 'verified', perms: GL_ACC },
        ] },
      ] },
      { key: 'gl-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Ledger', items: [
          { label: 'Chart of accounts', link: GL + 'r/account', icon: 'account_tree', perms: GL_ALL },
          { label: 'Journals and bank accounts', link: GL + 'r/journal', icon: 'menu_book', perms: GL_ALL },
          { label: 'Bank connections', hint: 'Host-to-host with your bank; Open Finance', link: GL + 'r/channel', icon: 'sync_alt', perms: GL_ALL, country: 'feat:accounting.bank_channels' },   // v1.101.2 (#231)
          { label: 'Taxes (VAT)', link: GL + 'r/tax', icon: 'percent', perms: GL_ALL },
          { label: 'Cost centres', link: GL + 'r/costcentre', icon: 'hub', perms: GL_ALL, country: 'feat:accounting.cost_centres' },
          { label: 'Budgets', link: GL + 'r/budget', icon: 'insights', perms: GL_ALL, country: 'feat:accounting.budgets' },
          { label: 'Financial report designer', link: GL + 'r/finreport', icon: 'design_services', perms: ['gl_manager'], alias: true, country: 'feat:accounting.report_designer' },   // v1.79.4
          { label: 'Exchange rates', link: GL + 'r/fxrate', icon: 'currency_exchange', perms: GL_ALL, country: 'feat:accounting.multi_currency' },
          { label: 'Currencies', link: GL + 'r/currency', icon: 'payments', perms: GL_ALL, country: 'feat:accounting.currencies' },   // v1.83.2.4
          { label: 'Customers\' and suppliers\' currencies', link: GL + 'r/partnercur', icon: 'currency_exchange', perms: GL_ALL, country: 'feat:accounting.currencies' },   // v1.83.2.4
          { label: 'Financial years and periods', hint: 'Year start, period dates, module locks, year end, reopen', link: GL + 'r/year', icon: 'calendar_month', perms: GL_ALL },
          { label: 'Posting rights by user', hint: 'Locked periods, periods back and ahead, date range, modules (v1.79.3)', link: GL + 'r/postright', icon: 'lock_person', perms: ['gl_manager', 'gl_accountant'], country: 'feat:accounting.period_locks' },
          { label: 'Dimensions', link: GL + 'r/dimtype', icon: 'category', perms: GL_ALL, country: 'feat:accounting.dimensions' },   // v1.83.1
          { label: 'Dimension values', link: GL + 'r/dimvalue', icon: 'label', perms: GL_ALL, country: 'feat:accounting.dimensions' },   // v1.83.1
          { label: 'Cross-validation rules', link: GL + 'r/dimcheck', icon: 'rule', perms: GL_ACC, country: 'feat:accounting.dimensions' },   // v1.83.1
          { label: 'Reporting hierarchies', link: GL + 'r/hierarchy', icon: 'account_tree', perms: GL_ALL, country: 'feat:accounting.hierarchies' },   // v1.83.1
          { label: 'Statistical accounts', link: GL + 'r/statacc', icon: 'straighten', perms: GL_ACC, country: 'feat:accounting.allocations' },   // v1.83.1.2
          { label: 'Budget versions', link: GL + 'r/budgetv', icon: 'savings', perms: GL_ALL, country: 'feat:accounting.budget_versions' },   // v1.83.1.3
          { label: 'Inter-company companies', link: GL + 'r/iclink', icon: 'domain', perms: ['gl_manager'], country: 'feat:accounting.intercompany' },   // v1.83.1.3
          { label: 'Consolidation groups', link: GL + 'r/consgroup', icon: 'workspaces', perms: ['gl_manager'], country: 'feat:accounting.consolidation' },   // v1.83.1.3
          { label: 'Opening balances', link: GL + 'r/opening', icon: 'upload_file', perms: ['gl_manager'], country: 'feat:accounting.opening_import' },   // v1.83.1.4
          { label: 'Banks', link: GL + 'r/bank', icon: 'account_balance', perms: GL_ALL, country: 'feat:accounting.bank_accounts' },   // v1.83.2.1
          { label: 'Bank rules', link: GL + 'r/bankrule', icon: 'rule_settings', perms: GL_ACC, country: 'feat:accounting.bank_import' },   // v1.83.2.1
          { label: 'Features', hint: 'Standard features on; switch on currencies, PDC, bank reconciliation, budgets …', link: GL + 'setup/features', icon: 'toggle_on', perms: ['gl_manager'] },
          { label: 'Accounting setup', hint: 'Currency, year start, VAT, TRN, lock date, account roles', link: GL + 'setup', icon: 'tune', perms: ['gl_manager'] },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.33.0 Asset Management app (one register with HR → Assets)
  {
    title: 'Asset Management', suite: 'assets', apps: [
      { key: 'am-home', label: 'Asset home', icon: 'home', parents: ['zeo-assets'], sections: [
        { title: 'Overview', items: [
          { label: 'Asset home', hint: 'Figures, overdue returns, warranties, my assets', link: AM + 'home', icon: 'home' },
          { label: 'Scan an asset', hint: 'Camera, USB scanner or typed code', link: AM + 'scan', icon: 'qr_code_scanner' },
          { label: 'Field (phone)', hint: 'My jobs, tickets with photo and GPS, counts – works offline', link: AM + 'field', icon: 'smartphone' },
        ] },
      ] },
      { key: 'am-register', label: 'Register', icon: 'inventory_2', sections: [
        { title: 'Assets', items: [
          { label: 'Assets', hint: 'Check out, move, transfer, reserve, dispose', link: AM + 'r/asset', icon: 'inventory_2' },
          { label: 'Reservations', hint: 'Bookings of pool assets', link: AM + 'r/reservation', icon: 'event_available', country: 'feat:assets.reservations' },
          { label: 'Movements', hint: 'Check-outs, check-ins, moves, transfers', link: AM + 'r/movement', icon: 'swap_horiz', perms: AST_ALL },
          { label: 'Print labels', hint: 'QR and barcode labels (PDF)', link: AM + 'labels', icon: 'qr_code_2', perms: AST_ALL },
        ] },
      ] },
      { key: 'am-maint', label: 'Maintenance', icon: 'build', sections: [
        { title: 'Maintenance', items: [
          { label: 'Work orders', hint: 'Preventive, corrective and breakdown work', link: AM + 'r/work_order', icon: 'construction', perms: AST_MNT, country: 'feat:assets.maintenance' },
          { label: 'Maintenance calendar', hint: 'Planned work by day', link: AM + 'calendar', icon: 'calendar_month', perms: AST_MNT, country: 'feat:assets.maintenance' },
          { label: 'Maintenance plans', hint: 'Recurring by date or meter', link: AM + 'r/plan', icon: 'event_repeat', perms: AST_MNT, country: 'feat:assets.maintenance' },
        ] },
      ] },
      { key: 'am-desk', label: 'Helpdesk', icon: 'support_agent', sections: [
        { title: 'Helpdesk', items: [
          { label: 'Tickets', hint: 'Breakdowns, complaints, incidents with SLA', link: AM + 'r/ticket', icon: 'support_agent', country: 'feat:assets.helpdesk' },
        ] },
      ] },
      { key: 'am-parts', label: 'Spare parts', icon: 'inventory', sections: [
        { title: 'Spare parts', items: [
          { label: 'Spare parts', hint: 'Parts and consumables, minimum stock', link: AM + 'r/part', icon: 'inventory', perms: AST_STORE, country: 'feat:assets.spare_parts' },
          { label: 'Item master', hint: 'Goods, services, spare parts, consumables, charges – one list for every app', link: MS + 'r/item', icon: 'category', perms: [...AST_ALL, 'mst_manager', 'mst_viewer'] },   // v1.43.0
          { label: 'Units of measure', link: MS + 'r/uom', icon: 'straighten', perms: [...AST_ALL, 'mst_manager'] },   // v1.43.0
          { label: 'Stores and locations (shared)', hint: 'One list of sites, rooms and stores for every app – Inventory will use it too', link: MS + 'r/location', icon: 'warehouse', perms: [...AST_ALL, 'mst_manager', 'mst_viewer'] },   // v1.67.4 (masters)
          { label: 'Stock valuation', hint: 'Value of the stock by item – average, FIFO or standard cost', link: MS + 'valuation', icon: 'price_check', perms: ['ast_manager', 'mst_manager', 'mst_viewer'] },   // v1.44.0
          { label: 'Business partners', hint: 'Customers, suppliers and contractors shared by every app', link: MS + 'r/partner', icon: 'diversity_2', perms: [...AST_ALL, 'mst_manager', 'mst_viewer'] },   // v1.42.0
          { label: 'Stock movements', hint: 'Receipts, issues, transfers', link: AM + 'r/stock_move', icon: 'sync_alt', perms: AST_STORE, country: 'feat:assets.spare_parts' },
          { label: 'Part requests', hint: 'Technicians ask the store', link: AM + 'r/part_request', icon: 'assignment', perms: AST_STORE, country: 'feat:assets.spare_parts' },
          { label: 'Stock counts', hint: 'Physical count of a store', link: AM + 'r/stock_count', icon: 'fact_check', perms: AST_STORE, country: 'feat:assets.spare_parts' },
        ] },
      ] },
      { key: 'am-verify', label: 'Counts', icon: 'fact_check', sections: [
        { title: 'Physical verification', items: [
          { label: 'Asset counts', hint: 'Plan, scan, approve', link: AM + 'r/audit', icon: 'fact_check' },
          { label: 'Count lines', hint: 'Found, missing, misplaced', link: AM + 'r/audit_line', icon: 'checklist', perms: AST_ALL },
        ] },
      ] },
      { key: 'am-finance', label: 'Finance', icon: 'account_balance', sections: [
        { title: 'Fixed assets', items: [
          { label: 'Depreciation runs', hint: 'Calculate, post, export the journal', link: AM + 'r/depreciation', icon: 'trending_down', perms: AST_FIN },
          { label: 'Capital costs (CWIP)', hint: 'Costs of assets under construction', link: AM + 'r/capital_cost', icon: 'construction', perms: AST_FIN, country: 'feat:assets.capital_costs' },
          { label: 'Part disposals', hint: 'Part of an asset sold or scrapped', link: AM + 'r/part_disposal', icon: 'call_split', perms: AST_FIN },   // v1.105.6
          { label: 'Meter readings', hint: 'Hours and km of assets depreciated by use', link: AM + 'r/reading', icon: 'speed', perms: AST_FIN },   // v1.105.6
        ] },
      ] },
      { key: 'am-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Registers', items: [
          { label: 'Assets', link: RC + 'ast-asset', icon: 'inventory_2', perms: AST_ALL },
          { label: 'Movements', link: RC + 'ast-movement', icon: 'swap_horiz', perms: AST_ALL },
          { label: 'Reservations', link: RC + 'ast-reservation', icon: 'event_available', perms: AST_ALL },
          { label: 'Asset counts', link: RC + 'ast-audit', icon: 'fact_check', perms: AST_ALL },
          { label: 'Depreciation runs', link: RC + 'ast-depreciation', icon: 'trending_down', perms: AST_FIN },
          { label: 'Fixed-asset schedule', hint: 'Cost, depreciation and book value by category – the note to the accounts', link: RC + 'ast-schedule', icon: 'table_chart', perms: AST_FIN },   // v1.105.6
          { label: 'Depreciation forecast', hint: 'Month by month for the period ahead', link: RC + 'ast-forecast', icon: 'query_stats', perms: AST_FIN },   // v1.105.6
          { label: 'Work orders', link: RC + 'ast-work-order', icon: 'construction', perms: AST_MNT },
          { label: 'Tickets', link: RC + 'ast-ticket', icon: 'support_agent', perms: AST_DESK },
          { label: 'Spare parts', link: RC + 'ast-part', icon: 'inventory', perms: AST_STORE },
          { label: 'Stock movements', link: RC + 'ast-stock-move', icon: 'sync_alt', perms: AST_STORE },
        ] },
      ] },
      { key: 'am-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Setup', items: [
          { label: 'Locations', hint: 'Sites, buildings, floors, rooms, stores', link: AM + 'r/location', icon: 'place', perms: AST_ALL },
          { label: 'Categories', hint: 'Depreciation rules and accounts', link: AM + 'r/category', icon: 'category', perms: ['ast_manager', 'ast_finance'] },
          { label: 'Teams', hint: 'Support and maintenance teams', link: AM + 'r/team', icon: 'groups', perms: ['ast_manager', 'ast_maint_planner', 'ast_helpdesk'], country: 'feat:assets.helpdesk|maintenance' },
          { label: 'Activity types', hint: 'Maintenance activities and checklists', link: AM + 'r/activity', icon: 'checklist', perms: ['ast_manager', 'ast_maint_planner'], country: 'feat:assets.maintenance' },
          { label: 'SLA rules', hint: 'Helpdesk response and fix times', link: AM + 'r/sla', icon: 'timer', perms: ['ast_manager', 'ast_helpdesk'], country: 'feat:assets.helpdesk' },
          { label: 'Import and mailbox', hint: 'Excel upload of assets and parts; e-mail to ticket', link: AM + 'import', icon: 'upload_file', perms: ['ast_manager', 'ast_coordinator', 'ast_storekeeper'] },
          { label: 'Asset Management setup', hint: 'Industry pack, settings, links, roles', link: AM + 'setup', icon: 'tune', perms: ['ast_manager'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of Asset Management', link: M + 'automation/app/assets/approvals', icon: 'approval', perms: FLOW_APR },
          { label: 'Notifications', hint: 'What Asset Management sends by e-mail and notification', link: M + 'automation/app/assets/notifications', icon: 'notifications', perms: FLOW_NTF },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.105.0 Documents app (the Document Center, an app of its own)
  {
    title: 'Documents', suite: 'documents', apps: [
      { key: 'dc-docs', label: 'Documents', icon: 'folder_copy', parents: ['documents'], sections: [
        { title: 'Documents', items: [
          { label: 'Folders', hint: 'Every document in one folder tree – your own folders and those of employees, projects, partners … when those apps are on', link: M + 'documents', icon: 'folder_copy' },
          { label: 'Search', hint: 'By number, title, category, content and the fields of a document', link: DC + 'search', icon: 'search' },
          { label: 'Waiting for me', hint: 'Documents to review, approve or sign, and documents sent to you', link: DC + 'inbox', icon: 'inbox' },
          { label: 'Expiry and renewal', hint: 'Documents expiring, with their reminders', link: DC + 'expiry', icon: 'event_busy' },
          { label: 'Correspondence', hint: 'Incoming and outgoing letters with their registers', link: DC + 'corr', icon: 'mail' },
          { label: 'Checklists', hint: 'The documents each employee, project or site must have', link: DC + 'checklists', icon: 'checklist' },
          { label: 'Upload links', hint: 'Ask someone outside the company to upload a document', link: DC + 'requests', icon: 'upload_file' },
          { label: 'Templates', hint: 'Letters and documents made from a template', link: DC + 'templates', icon: 'description' },
          { label: 'Signatures', hint: 'Documents sent for e-signature', link: DC + 'signatures', icon: 'draw' },
          { label: 'Trash', link: DC + 'trash', icon: 'delete' },
        ] },
        { title: 'Overview', items: [
          { label: 'Overview', hint: 'Documents by category, status and expiry', link: DC + 'overview', icon: 'analytics' },
        ] },
        { title: 'Setup', items: [
          { label: 'Settings', hint: 'Categories, numbering, workflows, fields, industry packs', link: DC + 'settings', icon: 'tune', perms: ['manage_dms'] },
          { label: 'Retention', hint: 'Reviews, legal holds, archive and disposal registers', link: DC + 'retention', icon: 'inventory', perms: ['manage_dms'] },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.21.0 HSE app (add-on 1.17.0 merged)
  {
    title: 'HSE', suite: 'hse', apps: [
      { key: 'hse-home', label: 'My safety', icon: 'health_and_safety', parents: ['zeo-hse'], sections: [
        { title: 'My safety', items: [
          { label: 'HSE home', hint: 'My approvals, actions and permits', link: H + 'home', icon: 'home' },
          { label: 'Report incident / near miss', link: H + 'report/incident', icon: 'report' },
          { label: 'Safety observation', link: H + 'report/observation', icon: 'visibility' },
          { label: 'Live permit board', link: H + 'board', icon: 'engineering' },
          { label: 'Documents', hint: 'Policies and procedures', link: H + 'r/documents', icon: 'description' },
        ] },
      ] },
      { key: 'hse-ops', label: 'Safety operations', icon: 'engineering', sections: [
        { title: 'Safety operations', items: [
          { label: 'Incidents', link: H + 'incidents', icon: 'personal_injury' },
          { label: 'Risk assessments', link: H + 'risks', icon: 'grid_on' },
          { label: 'Permits to work', link: H + 'permits', icon: 'assignment' },
          { label: 'BBS observations', link: H + 'observations', icon: 'visibility' },
          { label: 'Inspections', link: H + 'inspections', icon: 'fact_check', perms: HSE_STAFF },
          { label: 'Toolbox talks', link: H + 'toolbox', icon: 'record_voice_over', perms: HSE_STAFF },
          { label: 'Muster list', hint: 'Who is on site now (attendance)', link: H + 'links/muster', icon: 'groups', perms: HSE_STAFF },
        ] },
      ] },
      { key: 'hse-health', label: 'Health & environment', icon: 'eco', sections: [
        { title: 'Health and hygiene', items: [
          { label: 'Occupational health', link: H + 'r/health', icon: 'medical_services', perms: ['hse_occ_health', 'hse_manager'] },
          { label: 'Ergonomics', link: H + 'r/ergonomics', icon: 'accessibility_new', perms: ['hse_manager', 'hse_officer', 'hse_occ_health', 'hse_site_manager', 'hse_supervisor', 'hse_senior_mgmt'] },
          { label: 'Industrial hygiene', link: H + 'r/hygiene', icon: 'air', perms: ['hse_manager', 'hse_officer', 'hse_occ_health', 'hse_site_manager', 'hse_senior_mgmt'] },
          { label: 'Exposure limits', link: H + 'r/exposure-limits', icon: 'speed', perms: ['hse_manager', 'hse_officer', 'hse_occ_health'] },
        ] },
        { title: 'Environment and chemicals', items: [
          { label: 'Environmental monitoring', link: H + 'r/env-parameters', icon: 'eco', perms: HSE_ENV },
          { label: 'Aspects and impacts', link: H + 'r/env-aspects', icon: 'nature', perms: HSE_ENV },
          { label: 'Waste', link: H + 'r/waste', icon: 'delete', perms: [...HSE_ENV, 'hse_supervisor'] },
          { label: 'Chemicals and SDS', link: H + 'r/chemicals', icon: 'science' },
          { label: 'Item master', hint: 'Goods, services, spare parts, consumables, charges – one list for every app', link: MS + 'r/item', icon: 'category', perms: ['hse_manager', 'mst_manager', 'mst_viewer'] },   // v1.43.0
        ] },
      ] },
      // v1.67.27 (HSE scope): PPE, emergency, safety equipment and contractor workforce
      { key: 'hse-resources', label: 'PPE, emergency & equipment', icon: 'shield', sections: [
        { title: 'PPE', items: [
          { label: 'PPE issued', hint: 'Issue, acknowledge, return and replace', link: H + 'r/ppe-issues', icon: 'checkroom' },
          { label: 'PPE catalogue and stock', link: H + 'r/ppe-items', icon: 'inventory', perms: [...HSE_STAFF, 'hse_site_manager'] },
          { label: 'PPE matrix', hint: 'Which PPE each job needs', link: H + 'r/ppe-matrix', icon: 'table_view' },
        ] },
        { title: 'Emergency', items: [
          { label: 'Emergency plans', link: H + 'r/emergency-plans', icon: 'emergency' },
          { label: 'Emergency team', hint: 'Wardens, first aiders, controllers', link: H + 'r/emergency-team', icon: 'support' },
          { label: 'Assembly points', link: H + 'r/assembly-points', icon: 'where_to_vote' },
          { label: 'Emergency equipment', hint: 'Extinguishers, alarms, AEDs, first-aid kits', link: H + 'r/emergency-equipment', icon: 'fire_extinguisher', perms: [...HSE_STAFF, 'hse_site_manager'] },
          { label: 'Emergency drills', link: H + 'r/drills', icon: 'directions_run', perms: [...HSE_STAFF, 'hse_site_manager'] },
        ] },
        { title: 'Equipment and contractors', items: [
          { label: 'Safety equipment and certificates', hint: 'Lifting gear, scaffolds, harnesses – green / yellow / red tags', link: H + 'r/safety-equipment', icon: 'construction', perms: [...HSE_STAFF, 'hse_site_manager'] },
          { label: 'Contractor workers', hint: 'Induction, medical, cleared to work', link: H + 'r/contractor-workers', icon: 'engineering', perms: [...HSE_STAFF, 'hse_site_manager'] },
          { label: 'Contractor performance', hint: 'HSE score A–D per period', link: H + 'r/contractor-evaluations', icon: 'leaderboard', perms: [...HSE_STAFF, 'hse_site_manager', 'hse_senior_mgmt'] },
        ] },
      ] },
      { key: 'hse-assurance', label: 'Assurance & quality', icon: 'policy', sections: [
        { title: 'Assurance and quality', items: [
          { label: 'Audits', link: H + 'r/audits', icon: 'policy', perms: ['hse_auditor', 'hse_manager', 'hse_officer', 'hse_quality_manager', 'hse_site_manager', 'hse_senior_mgmt'] },
          { label: 'Quality nonconformities', link: H + 'r/quality', icon: 'rule' },
          { label: 'Compliance register', link: H + 'r/obligations', icon: 'gavel', perms: [...HSE_ENV, 'hse_site_manager'] },
          { label: 'Management of change', link: H + 'r/moc', icon: 'change_circle' },
        ] },
        { title: 'Performance', items: [
          { label: 'KPIs and objectives', link: H + 'r/kpis', icon: 'insights', perms: ['hse_manager', 'hse_officer', 'hse_site_manager', 'hse_senior_mgmt'] },
          { label: 'Management reviews', link: H + 'r/reviews', icon: 'groups', perms: ['hse_manager', 'hse_officer', 'hse_site_manager', 'hse_senior_mgmt'] },
        ] },
      ] },
      { key: 'hse-actions', label: 'Actions & claims', icon: 'task_alt', sections: [
        { title: 'Actions and claims', items: [
          { label: 'Corrective actions (CAPA)', link: H + 'actions', icon: 'task_alt' },
          { label: 'Claims', link: H + 'r/claims', icon: 'request_quote', perms: ['hse_claims_officer', 'hse_manager', 'hse_senior_mgmt'] },
          { label: 'HSE costs', hint: 'By site, cost centre and project', link: H + 'links/costs', icon: 'payments', perms: ['hse_claims_officer', 'hse_manager', 'hse_senior_mgmt'] },
          { label: 'Handovers', hint: 'Open HSE work of people who moved or leave', link: H + 'links/handovers', icon: 'swap_horiz', perms: ['hse_manager'] },
        ] },
        { title: 'Shared registers', items: [
          { label: 'Training and competency', link: H + 'r/competencies', icon: 'workspace_premium' },
          { label: 'Competency types', link: H + 'r/competency-types', icon: 'school', perms: HSE_STAFF },
        ] },
      ] },
      { key: 'hse-reports', label: 'Reports', icon: 'summarize', sections: [
        { title: 'Performance', items: [
          { label: 'HSE performance by month', link: RC + 'hse-monthly', icon: 'insights', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Incident register', link: RC + 'hse-incidents', icon: 'personal_injury', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Permit register', link: RC + 'hse-permits', icon: 'assignment', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Corrective actions (CAPA)', link: RC + 'hse-actions', icon: 'task_alt', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
        ] },
        { title: 'Registers', items: [
          { label: 'Audits', link: RC + 'hse-r-audits', icon: 'policy', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Chemicals and SDS', link: RC + 'hse-r-chemicals', icon: 'science', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Waste', link: RC + 'hse-r-waste', icon: 'delete', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Training and competency', link: RC + 'hse-r-competencies', icon: 'workspace_premium', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
          { label: 'Claims', link: RC + 'hse-r-claims', icon: 'request_quote', perms: [...HSE_STAFF, 'hse_senior_mgmt'] },
        ] },
      ] },
      { key: 'hse-setup', label: 'Setup', icon: 'tune', sections: [
        { title: 'Setup', items: [
          { label: 'Industry pack and review', link: H + 'setup/pack', icon: 'inventory_2', perms: ['hse_manager'] },
          { label: 'HSE settings and risk matrix', link: H + 'setup/settings', icon: 'tune', perms: ['hse_manager'] },
          { label: 'Sites, contractors, permit types, forms', link: H + 'setup/sites', icon: 'settings', perms: ['hse_manager'] },
          { label: 'Business partners', hint: 'Contractors and suppliers shared by every app', link: MS + 'r/partner', icon: 'diversity_2', perms: ['hse_manager', 'mst_manager', 'mst_viewer'] },   // v1.42.0
          { label: 'Links with other apps', hint: 'Learning, Projects, Attendance, Leave, Assets…', link: H + 'setup/links', icon: 'link', perms: ['hse_manager'] },
        ] },
        { title: 'Approvals and notifications', items: [   // v1.67.21 (item 1.62.8): the app's own approval rules and notifications
          { label: 'Approval rules', hint: 'Who approves the records of HSE', link: M + 'automation/app/hse/approvals', icon: 'approval', perms: [...FLOW_APR, 'hse_manager'] },
          { label: 'Notifications', hint: 'What HSE sends by e-mail and notification', link: M + 'automation/app/hse/notifications', icon: 'notifications', perms: FLOW_NTF },
        ] },
      ] },
    ],
  },
  // ================================================================ v1.20.0 Settings app: what the whole company shares (not HR only)
  {
    title: 'Settings', suite: 'settings', apps: [
      { key: 'settings', label: 'Company', icon: 'domain', parents: ['settings', 'country-settings', 'languages'], sections: [
        { title: 'Company', items: [
            { label: 'Company', link: M + 'settings/location-master', icon: 'domain', perms: ['view_company'] },
            { label: 'Branches', link: M + 'settings/branch-master', icon: 'store', perms: ['view_brnch_mstr'] },
            // v1.67.3 (apps) the company core without HR: departments, designations and the employee directory (with HR they are in HR › Employees)
            { label: 'Departments', link: M + 'sub-sidebar/department-master', icon: 'business', perms: ['view_dept_master'], country: '!app:hrms' },
            { label: 'Designations', link: M + 'sub-sidebar/designation-master', icon: 'badge', perms: ['view_desgntn_master'], country: '!app:hrms' },
            { label: 'Employee directory', hint: 'Name, code, branch, department, designation, contact and status of every employee', link: M + 'settings/employee-directory', icon: 'contacts', perms: ['view_emp_master', 'add_emp_master', 'change_emp_master'], country: '!app:hrms' },
            { label: 'Country settings', hint: 'Captions, features and rules of the company country', link: M + 'settings/country-settings', icon: 'public', perms: ['change_countrypacksettings'] },   // v1.14.0
            { label: 'Languages', hint: 'Languages of the company and translations of the screens', link: M + 'settings/languages', icon: 'translate', perms: ['change_term'] },   // v1.15.0
            { label: 'States / emirates', link: M + 'settings/state-master', icon: 'map', perms: ['view_state_mstr'], country: 'states' },   // v1.14.0 (caption follows the country)
            { label: 'Document numbering', link: M + 'settings/document-numbering', icon: 'pin', perms: ['view_documentnumbering'] },
            // v1.67.8 (fixes) item 4: the accounting integration for a company without Payroll (Property, HR expense claims, Asset Management
            // post journals too); with Payroll it stays in Payroll › Accounting
            { label: 'Accounting integration', hint: 'Accounting app, account mapping and journals of the apps that post to accounting; close the books (books closed up to)', link: M + 'salary-options/accounting', icon: 'account_balance_wallet', perms: ['view_accounting', 'post_accounting', 'manage_accounting'], country: '!app:payroll,app:hrms|assets|property' },
            { label: 'Print templates', hint: 'Designs of every printed document', link: M + 'settings/print-templates', icon: 'print', perms: ['*admin', 'manage_printtemplate'] },   // v1.62.0 print
            { label: 'Field access', hint: 'Hide a field, or show it read only, for chosen users or roles – any screen of any app', link: M + 'settings/field-access', icon: 'visibility_off', perms: ['*admin'] },   // v1.105.2
            { label: 'AI settings', hint: 'Built-in (free) or an external AI for Ask ZEO and documents', link: M + 'settings/ai-settings', icon: 'smart_toy', perms: ['*admin'] },   // v1.16.0
            { label: 'Ask ZEO', hint: 'What Ask ZEO may do, its use this month, who asked what and every change made via Ask ZEO', link: M + 'settings/ask-zeo', icon: 'forum', perms: ['*admin'] },   // v1.71.0
          ] },
      ] },
      // v1.29.0: workflow automation – rules, approvals, scheduled actions, logs (My approvals is open to every user)
      { key: 'st-flow', label: 'Automation', icon: 'bolt', parents: ['automation'], sections: [
        { title: 'Overview', items: [
            { label: 'Dashboard', hint: 'Rules, runs, failures, pending approvals', link: M + 'automation', icon: 'space_dashboard', perms: ['view_workflow'] },
            { label: 'My approvals', hint: 'Requests waiting for your decision', link: M + 'automation/approvals', icon: 'how_to_reg' },
          ] },
        { title: 'Build', items: [
            { label: 'Workflow rules', hint: 'Trigger → conditions → actions, for every app', link: M + 'automation/rules', icon: 'account_tree', perms: ['view_workflow'] },
            { label: 'Approval rules – all apps', hint: 'Every app: approval levels, escalation and approval flows (administrator)', link: M + 'automation/approval-rules', icon: 'fact_check', perms: FLOW_APR },   // v1.67.21 (item 1.62.8): was Approval flows
            { label: 'Notifications – all apps', hint: 'Every app: e-mail templates, alerts and the rules that notify (administrator)', link: M + 'automation/notifications', icon: 'mail', perms: FLOW_NTF },   // was Notification templates
          ] },
        { title: 'Monitor', items: [
            { label: 'Execution log', hint: 'Every run, action results, errors, retries', link: M + 'automation/runs', icon: 'receipt_long', perms: ['view_workflowrun'] },
            { label: 'Scheduled actions', hint: 'Waits, delayed starts, overdue', link: M + 'automation/scheduled', icon: 'schedule_send', perms: ['view_scheduledaction'] },
            { label: 'Configuration changes', hint: 'Who changed which rule, when', link: M + 'automation/audit', icon: 'history', perms: ['view_flowaudit'] },
          ] },
      ] },
      // v1.21.0: which apps the company uses, with the industry of each
      { key: 'st-apps', label: 'Apps', icon: 'apps', sections: [
        { title: 'Apps', items: [
            { label: 'Apps', hint: 'Activate HR, Payroll, Projects, CRM, Property, Maintenance, Asset Management and HSE, with the industry of each and what each needs', link: M + 'settings/apps', icon: 'apps', perms: ['*admin', 'manage_apps'] },
            { label: 'Features', hint: 'Every app starts with its basics; switch on more features of any app here', link: M + 'settings/features', icon: 'toggle_on', perms: ['*admin', 'manage_apps'] },   // v1.106.13 one place for every app
          ] },
      ] },
      // v1.23.0 ZEO Cloud: the account owner's subscription and sign-in rules
      { key: 'st-account', label: 'Subscription', icon: 'workspace_premium', country: 'cloud:owner', sections: [
        { title: 'Account', items: [
            { label: 'Subscription', hint: 'Plan, apps, limits and usage, renewal, invoices', link: M + 'settings/subscription', icon: 'workspace_premium', country: 'cloud:owner' },
            { label: 'Security', hint: 'Who can be a user: any e-mail or only company e-mails', link: M + 'settings/security', icon: 'shield', country: 'cloud:owner' },
          ] },
      ] },
      // v1.28.0 Enterprise: the licence file of this server (server administrators)
      { key: 'st-licence', label: 'Licence', icon: 'verified', country: 'licence:admin', sections: [
        { title: 'Licence', items: [
            { label: 'Licence', hint: 'Installation ID, licence file, limits and usage, renewal', link: M + 'settings/licence', icon: 'verified', country: 'licence:admin' },
          ] },
      ] },
      { key: 'st-users', label: 'Users & rights', icon: 'manage_accounts', sections: [
        { title: 'Users & rights', items: [
            { label: 'Users', link: M + 'settings/user-master', icon: 'manage_accounts', perms: ['view_customuser'] },
            { label: 'Permission groups', link: M + 'settings/user-grouping-master', icon: 'groups', perms: ['view_group'] },
            { label: 'Assign permissions', link: M + 'settings/permission-assigned', icon: 'admin_panel_settings', perms: ['view_permission'] },
            { label: 'Branch permissions', link: M + 'settings/branch-permissions', icon: 'account_tree', perms: ['view_userbranchaccess'] },
            { label: 'My sign-in and out of office', hint: 'Authenticator app, where you are signed in, who approves while you are away', link: M + 'settings/my-account', icon: 'phonelink_lock' },   // v1.52.0
            { label: 'Out of office rules', hint: 'Out of office automatically when an approver\'s leave is approved; approvals back when they return', link: M + 'settings/out-of-office', icon: 'event_busy', perms: ['zeo_company_admin', 'change_leavepolicy'], country: 'app:hrms' },   // v1.67.19 (apps) set by approved leave   // v1.62.11 (item 95)
            { label: 'Sign-in security', hint: 'Password rules, lock, authenticator app, unlock users, view as a user', link: M + 'settings/sign-in-security', icon: 'admin_panel_settings', perms: ['zeo_company_admin'] },   // v1.52.0
            { label: 'Single sign-on', hint: 'Sign in with Microsoft (Office 365), Google Workspace or SAML', link: M + 'settings/single-sign-on', icon: 'key', perms: ['zeo_company_admin'] },   // v1.54.0
            { label: 'Security dashboard', hint: 'Users without the authenticator, wrong passwords, sign-ins, API keys, exports, security events', link: M + 'settings/security-dashboard', icon: 'security', perms: ['zeo_company_admin'] },   // v1.62.0
            { label: 'Give access', hint: 'Logins for employees with and without e-mail: link, WhatsApp code, slip, generated password, kiosk', link: M + 'settings/give-access', icon: 'how_to_reg', perms: ['give_access', 'change_emp_master'] },   // v1.62.0
            { label: 'Bank-detail changes', hint: 'Changes of bank accounts waiting for a second person', link: M + 'settings/bank-changes', icon: 'account_balance', perms: ['approve_bank_change', 'change_employeebankdetail'], country: 'app:hrms' },   // v1.67.3 (apps)   // v1.62.0
          ] },
        { title: 'Administration', items: [   // v1.52.0
            { label: 'Setup of the apps', hint: 'The setup wizard of every app in order – what is finished, what is still open', link: M + 'settings/app-setup', icon: 'checklist', perms: ['zeo_company_admin'] },   // v1.102.0 every app's wizard (the HR guide moved to HR › Setup)   // v1.67.3 (apps) the HR setup   // v1.56.0
            { label: 'Integrations', hint: 'Hand documents to Odoo, Zoho, Business Central, Sage or any software – status comes back', link: M + 'settings/integrations', icon: 'hub', perms: ['zeo_company_admin'] },   // v1.102.0
            { label: 'API keys and webhooks', hint: 'Let other systems read ZEO and hear about changes', link: M + 'settings/api-keys-webhooks', icon: 'webhook', perms: ['zeo_company_admin'] },
            { label: 'Data workbook', hint: 'Load a company from one Excel workbook – template, check, load in the background, history', link: M + 'settings/data-workbook', icon: 'upload_file', perms: ['zeo_company_admin'] },   // v1.62.0 workbook
            { label: 'Import history', hint: 'Every import from a file – undo an import', link: M + 'settings/import-history', icon: 'history', perms: ['zeo_company_admin'] },
            { label: 'Export data', hint: 'All the company’s history from a date to today, as Excel or CSV files another software can import', link: M + 'zeo-masters/r/data_export', icon: 'cloud_download', perms: ['zeo_company_admin'] },   // v1.105.8 the Property team's 1.105.4 Export data (it was only in their built file)
            { label: 'Custom modules', hint: 'Your own registers and their Blueprint – states and who moves a record', link: M + 'settings/custom-modules', icon: 'widgets', perms: ['zeo_company_admin'] },   // v1.67.26 (item 237)
            { label: 'Developer mode', hint: 'Switch on ZEO Developer – formulas, scripts and packages for this company', link: M + 'settings/developer-mode', icon: 'code', perms: ['zeo_company_admin'], country: '!dev:on' },   // v1.74.0 ZEO Developer
            { label: 'Developer', hint: 'Scripts, rate tables, reports, print layouts, scheduled calculations, demo apps, packages, approvals, run log', link: M + 'settings/developer', icon: 'code', perms: ['zeo_company_admin'], country: 'dev:on' },   // v1.74.0 ZEO Developer
            { label: 'Teams and Slack', hint: 'Company events posted to a Teams or Slack channel', link: M + 'settings/teams-slack', icon: 'forum', perms: ['zeo_company_admin'] },   // v1.67.26 (item 237)
            { label: 'Custom domain', hint: 'Open ZEO at your own address, e.g. hr.yourcompany.com', link: M + 'settings/custom-domain', icon: 'language', perms: ['zeo_company_admin'] },   // v1.67.26 (item 237)
            { label: 'Data retention and privacy', hint: 'Anonymise employees who left; export all data about a person', link: M + 'settings/data-retention', icon: 'privacy_tip', perms: ['zeo_company_admin'] },   // v1.53.0
            { label: 'Log and history retention', hint: 'How long logs and history are kept – preview, Clean now, nightly job, archive', link: M + 'settings/history-retention', icon: 'cleaning_services', perms: ['zeo_company_admin', 'clean_history'] },   // v1.62.0
            { label: 'Archive and delete', hint: 'Archive old paid documents, closed orders, payroll, punches, expired documents and logs – Excel and files in a ZIP, restore, delete later', link: M + 'settings/archive', icon: 'inventory', perms: ['zeo_company_admin', 'clean_history'] },   // v1.105.7
            { label: 'Test company', hint: 'A company with this setup and no data, to try changes and train', link: M + 'settings/test-company', icon: 'science', perms: ['zeo_company_admin'] },   // v1.53.0
            { label: 'System health', hint: 'Database, background jobs, scheduler, e-mail, storage, backups, licence', link: M + 'settings/system-health', icon: 'monitor_heart', perms: ['zeo_company_admin'] },
          ] },
      ] },
      { key: 'st-email', label: 'E-mail', icon: 'forward_to_inbox', sections: [
        { title: 'E-mail', items: [
            { label: 'E-mail configuration', link: M + 'settings/email-configuration', icon: 'forward_to_inbox', perms: ['view_emailconfiguration'] },
            { label: 'Messages and tags', hint: 'Reply mailbox for messages sent from records; colour tags', link: M + 'settings/messages-and-tags', icon: 'sell', perms: ['view_emailconfiguration'] },   // v1.45.0
            { label: 'WhatsApp, SMS and push', hint: 'Your own WhatsApp / SMS gateway and Firebase project (optional)', link: M + 'settings/whatsapp-sms-push', icon: 'chat', perms: ['view_emailconfiguration'] },   // v1.51.0
            { label: 'Audit log', hint: 'Who changed what, on every record of every app', link: M + 'settings/audit-log', icon: 'manage_search', perms: ['view_audit_log'] },   // v1.46.0
          ] },
      ] },
    ],
  },
];

/** v1.105.4 a Reports home in every app (as HR's): its reports by section, search, favourites and recently run – the first item of the
 *  app's Reports menu. Shown to whoever may see one of the app's reports (the union of their rights). */
export const REPORT_HOME_SUITES: Suite[] = [];
/** v1.105.4 the suite of an app of the app kit (its address) – for the app's own dashboards */
export const SUITE_OF_APP: Record<string, string> = { 'zeo-ledger': 'accounting', 'zeo-sales': 'sales', 'zeo-purchase': 'purchase', 'zeo-inventory': 'inventory',
  'zeo-manufacturing': 'manufacturing', 'zeo-garage': 'garage', 'zeo-job-costing': 'jobcosting', 'zeo-pos': 'pos', 'zeo-crm': 'crm', 'zeo-property': 'property',
  'zeo-maintenance': 'maintenance', 'zeo-assets': 'assets' };
/** v1.105.4 the place of a suite's dashboards (the key of the dashboards' defaults) */
export const DASH_PLACE_OF_SUITE: Record<string, string> = { accounting: 'ledger', jobcosting: 'job-costing' };
for (const g of MAIN_GROUPS) {
  const suite = g.suite;
  if (!suite || ['hrms', 'common', 'settings', 'documents', 'people'].includes(suite)) { continue; }
  const rep = g.apps.find(a => a.key.endsWith('-reports'));
  if (!rep || !rep.sections) { continue; }
  const items = g.apps.flatMap(a => (a.sections || []).flatMap(x => x.items)).filter(i => !i.alias && (i.link || '').startsWith(RC));
  if (!items.length) { continue; }
  const open = items.some(i => !i.perms || !i.perms.length);
  const perms = open ? undefined : Array.from(new Set(items.flatMap(i => i.perms || [])));
  rep.sections.unshift({ title: 'Overview', items: [
    { label: 'Reports home', hint: 'Every report of the app by section – search, favourites and recently run', link: M + 'report-options/home/' + suite, icon: 'home', perms },
    // v1.105.4 the app's dashboards: design cards from its reports (numbers, charts, tables) and choose the one that opens first
    { label: 'Dashboards', hint: 'Dashboards made of report cards – design your own and make it the default', link: M + 'report-options/dashboards/' + suite, icon: 'space_dashboard', perms },
  ] });
  REPORT_HOME_SUITES.push(suite);
}
export const ALL_APPS: MenuApp[] = MAIN_GROUPS.flatMap(g => g.apps);

function clean(url: string): string { return (url || '').split('?')[0].split('#')[0].replace(/\/+$/, ''); }

/**
 * v1.40.1 (bug: dashboard cards opened the Reports sidebar): a report opened from the Home dashboard (a card, a figure,
 * "See all") stays in Home – no Reports menu. Set by the main sidebar on navigation; a pick in a menu or the launcher clears it.
 */
let dashKeepKey: string | null = null;
let menuPickedFlag = false;
export function dashKeep(key: string | null): void { dashKeepKey = key; }
export function dashKept(): string | null { return dashKeepKey; }
// v1.106.9 the pick counts only for the navigation it starts: the left-bar link starts its navigation before its (click) marks the
// pick, so the mark stayed and was taken by the NEXT click – Accounting › Customers › Customers then opened in Projects › Customers & AMC
let menuPickedAt = 0;
// v1.106.13 (QA 2/16) which app was picked: its landing page can be listed in another app too (Attendance opens on My attendance,
// which is also in My work) – the pick opened the other app's menu
let menuPickedKey = '';
export function menuPicked(key?: string): void { menuPickedFlag = true; menuPickedAt = Date.now(); dashKeepKey = null; menuPickedKey = key || ''; }
export function pickedAppKey(): string { return menuPickedKey; }
export function takeMenuPicked(): boolean { const f = menuPickedFlag && Date.now() - menuPickedAt < 800; menuPickedFlag = false; return f; }
export function isReportUrl(url: string): boolean { return /\/report-options\//.test(clean(url) + '/'); }
/** v1.40.1 (bug: Leave → "My leave" switched the menu to Self service): a page listed in several apps stays in the app
 *  the user is in. The main sidebar sets the current app before resolving a new address. */
// v1.106.9 kept for the browser tab (sessionStorage): a refresh (F5) of a page listed in several apps – Sales › Customers, Purchase ›
// Suppliers (Business partners), Items – stays in the app the user was in; before, the reload put it in the first app listing the page
// (Projects › Customers & AMC) with another option highlighted
let preferKey = (() => { try { return sessionStorage.getItem('zeo:app') || ''; } catch { return ''; } })();
export function preferApp(key: string | null | undefined): void {
  preferKey = key || '';
  try { if (preferKey) { sessionStorage.setItem('zeo:app', preferKey); } } catch { /* storage off */ }
}

/** The app a URL belongs to: exact menu item first, then longest item prefix, then the module part of the URL. */
/** v1.67.3 (apps): is the app's suite active (Settings and the shared apps always)? A page listed in an inactive app and in an
 *  active one (Departments: HR › Employees and, without HR, Settings › Company) belongs to the active one. */
function suiteOn(app: MenuApp): boolean {
  const a = ZEO_FLAGS.apps; if (!a) { return true; }
  const g = MAIN_GROUPS.find(x => x.apps.includes(app)); const s = (g?.suite || 'hrms') as string;
  return s === 'common' || s === 'settings' || a.includes(s);
}
/** v1.67.9 (screens): the suites of every app that lists this page (exact item or a record page under it) – a page shared by
 *  several apps (business partners, items) is "off" only when none of them is active */
/** v1.79.4: reports made by a company (designed statements gl-fr-<id>) are in no menu – the app of the reports with the same prefix */
const REPORT_OWNER: Record<string, string> = { 'gl-fr-': 'gl-trial-balance' };   // prefix → a report of the owning app's menu
function reportOwner(u: string): MenuApp | null {
  if (!u.startsWith(RC)) { return null; }
  const key = u.slice(RC.length);
  const pre = Object.keys(REPORT_OWNER).find(p => key.startsWith(p));
  if (pre) { return ALL_APPS.find(a => (a.sections || []).some(x => x.items.some(i => !i.alias && i.link === RC + REPORT_OWNER[pre]))) || null; }
  // v1.105.2 a report that is not in its app's menu (Property has 45 reports, 21 in the menu) opened in the HR Reports menu and under the
  // HR setup pop-up: it belongs to the app whose menu has reports with the same prefix (prop-, sal-, pur- …)
  const p2 = key.split('-')[0] + '-';
  if (p2.length < 3) { return null; }
  return ALL_APPS.find(a => (a.sections || []).some(x => x.items.some(i => !i.alias && (i.link || '').startsWith(RC + p2)))) || null;
}
export function urlSuites(url: string): string[] {
  const u = clean(url); const out = new Set<string>();
  const owner = reportOwner(u);
  if (owner) { out.add((MAIN_GROUPS.find(g => g.apps.includes(owner))?.suite || 'hrms') as string); }
  for (const g of MAIN_GROUPS) {
    for (const app of g.apps) {
      if ((app.sections || []).some(x => x.items.some(i => !i.alias && (u === i.link || u.startsWith(i.link + '/'))))) { out.add(g.suite || 'hrms'); }
    }
  }
  return Array.from(out);
}
let ownerAsk = false;
/** v1.105.4 the app a report belongs to by the menus (not the app the user is in) – for an app's Reports home */
export function reportApp(url: string): MenuApp | null { ownerAsk = true; try { return appForUrl(url); } finally { ownerAsk = false; } }
/** v1.106.9 (bulk test gap 40): the user's rights as the menus last read them, so a page listed in several apps (Business partners is in
 *  Sales, Purchase, Accounting, Projects …) opens in an app where the user sees that entry – not in Projects with
 *  "No pages available for your rights" for an accountant, a salesperson or a buyer */
let menuAccessNow: { admin: boolean; codes: Set<string> } | null = null;
export function setMenuAccess(a: { admin: boolean; codes: Set<string> } | null): void { menuAccessNow = a && !(a as any).failed ? a : null; }
/** v1.106.9 the address with its query in a fixed order (kind=outbox&x=1), for menu links that carry a query */
function withQuery(url: string): string {
  const raw = (url || '').split('#')[0]; const i = raw.indexOf('?');
  if (i < 0) { return clean(raw); }
  const q = Array.from(new URLSearchParams(raw.slice(i + 1)).entries()).sort((a, b) => (a[0] + '=' + a[1]).localeCompare(b[0] + '=' + b[1]));
  return clean(raw.slice(0, i)) + (q.length ? '?' + q.map(([k, v]) => k + '=' + v).join('&') : '');
}
export function appForUrl(url: string): MenuApp | null {
  const u = clean(url);
  // v1.106.9 a menu link with a query (Accounting › Books › Journals from other apps = r/journal?kind=outbox) belongs to its own app:
  // the query was dropped first, so the page matched "Journals and bank accounts" (r/journal) of Setup – a click on Books › Journals
  // from other apps moved the user into the Setup menu with another option highlighted
  const uq = withQuery(url);
  if (uq.includes('?') && !(dashKeepKey && isReportUrl(u) && !ownerAsk)) {
    const hit = ALL_APPS.filter(a => (a.sections || []).some(x => x.items.some(i => !i.alias && (i.link || '').includes('?') && withQuery(i.link) === uq && flagsOk(i.country))));
    if (hit.length) { return hit.find(a => a.key === preferKey) || (ZEO_FLAGS.apps ? hit.find(a => suiteOn(a)) : null) || hit[0]; }
  }
  // v1.40.1; v1.105.4 an app's Reports home (and the app of a report asked by that home) is never kept in Home
  if (dashKeepKey && isReportUrl(u) && !/\/report-options\/home\/./.test(u) && !ownerAsk) { const k = ALL_APPS.find(a => a.key === dashKeepKey); if (k) { return k; } }
  // v1.106.9 (gap 40): every app that lists this exact address; with the rights known, only those where the user sees the entry
  const exact: { app: MenuApp; it: MenuItem }[] = [];
  for (const app of ALL_APPS) { for (const s of app.sections || []) { for (const it of s.items) { if (!it.alias && it.link === u) { exact.push({ app, it }); } } } }
  if (exact.length > 1 && menuAccessNow && !menuAccessNow.admin) {
    const vis = exact.filter(x => itemVisible(x.it.perms, menuAccessNow, x.it.link));
    if (vis.length && vis.length < exact.length) {
      const mine = vis.find(x => x.app.key === preferKey);
      if (mine) { return mine.app; }
      if (ZEO_FLAGS.apps) { const on = vis.find(x => suiteOn(x.app) && flagsOk(x.it.country)); if (on) { return on.app; } }
      return vis[0].app;
    }
  }
  if (ZEO_FLAGS.apps) {   // v1.67.3 (apps)
    const on = ALL_APPS.find(a => suiteOn(a) && (a.sections || []).some(x => x.items.some(i => !i.alias && i.link === u && flagsOk(i.country))));
    const off = ALL_APPS.find(a => !suiteOn(a) && (a.sections || []).some(x => x.items.some(i => !i.alias && i.link === u)));
    if (on && off) { return on; }
  }
  let best: { app: MenuApp; len: number } | null = null;
  const sub: { app: MenuApp; len: number }[] = [];   // v1.67.9 (screens)
  for (const app of ALL_APPS) {
    for (const s of app.sections || []) {
      for (const it of s.items) {
        if (it.alias) { continue; }
        if (u === it.link) {
          if (!preferKey || app.key === preferKey) { return app; }
          const mine = ALL_APPS.find(a => a.key === preferKey && (a.sections || []).some(x => x.items.some(i => !i.alias && i.link === u)));
          return mine || app;   // v1.40.1
        }
        if (u.startsWith(it.link + '/')) { sub.push({ app, len: it.link.length }); if (!best || it.link.length > best.len) { best = { app, len: it.link.length }; } }
      }
    }
  }
  if (best) {
    // v1.67.9 (screens) item 19: a record page under a shared list (e.g. …/zeo-masters/r/partner/12) belongs to several apps;
    // the first one found was taken even when the company does not have it (a Property-only company opened a business
    // partner and the shell moved to Property home, the page "belonged" to Projects) – the app the user came from, else an
    // app that is on, else the first
    const same = sub.filter(x => x.len === best!.len);
    const pref = same.find(x => x.app.key === preferKey);
    if (pref) { return pref.app; }
    if (ZEO_FLAGS.apps) { const on = same.find(x => suiteOn(x.app)); if (on) { return on.app; } }
    return best.app;
  }
  const owned = reportOwner(u);   // v1.79.4 a designed statement (gl-fr-<id>) belongs to Accounting
  if (owned) { return owned; }
  const seg = u.replace(M, '').split('/')[0];
  return ALL_APPS.find(a => (a.parents || []).includes(seg)) || null;
}

/**
 * v1.14.0: country condition of a menu item / app. `allows` is CountryPackService.allows (pass it in, this file has no injector).
 * Captions are localised with CountryPackService.text by the menus ("States / emirates" → "States / regions").
 */
export function countryVisible(country: string | undefined, allows?: (expr: string) => boolean): boolean {
  return !country || !allows || allows(country);
}

/** v1.56.1: what a login with no rights and no employee record still sees (release checklist Part C, U10) */
const BARE_LOGIN_LINKS = /\/main-sidebar\/(home|self-service\/profile)(\/|$)/;
export function itemVisible(perms: string[] | undefined, access: { admin: boolean; codes: Set<string> } | null, link?: string): boolean {
  if (!perms || !perms.length) { return !(ZEO_FLAGS.bareLogin && link !== undefined) || BARE_LOGIN_LINKS.test(link); }
  if (!access) { return false; }          // v1.13.0: rights not loaded yet → hide gated items
  if (access.admin) { return true; }
  if (perms.includes('*staff')) { return access.codes.size > 0; }
  if (perms.some(p => access.codes.has(p))) { return true; }
  // v1.105.1 an app screen whose record type the user may view (Settings › Permission groups: the View tick), and that app's home
  const m = /\/(zeo-[\w-]+)\/(?:r\/([\w-]+)|(home|dashboard))(?:\/|$)/.exec(link || '');
  if (m) { return access.codes.has(m[2] ? `open:${m[1]}/${m[2]}` : `open:${m[1]}`); }
  return false;
}
