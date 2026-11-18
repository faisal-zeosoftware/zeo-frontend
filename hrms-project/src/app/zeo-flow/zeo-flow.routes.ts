/** v1.29.0 – Workflow automation pages: /main-sidebar/automation/… */
import { Routes } from '@angular/router';
import { FlowAuditComponent, FlowDashboardComponent, FlowRulesComponent, FlowRunsComponent, FlowScheduledComponent, FlowTemplatesComponent } from './flow-pages.component';
import { FlowEditorComponent } from './flow-editor.component';
import { FlowApprovalFlowsComponent, FlowApprovalsComponent } from './flow-approvals.component';
import { FlowAppComponent } from './flow-apps.component';

export const FLOW_ROUTES: Routes = [
  { path: '', component: FlowDashboardComponent, data: { title: 'Automation' } },
  { path: 'rules', component: FlowRulesComponent, data: { title: 'Workflow rules' } },
  { path: 'rules/:id', component: FlowEditorComponent, data: { title: 'Workflow rule' } },
  { path: 'runs', component: FlowRunsComponent, data: { title: 'Execution log' } },
  { path: 'scheduled', component: FlowScheduledComponent, data: { title: 'Scheduled actions' } },
  { path: 'approvals', component: FlowApprovalsComponent, data: { title: 'Approvals' } },
  // v1.67.21 (item 1.62.8): Notifications and Approval rules per app, and the administrator's combined view of all apps.
  // The old addresses (Approval flows, Notification templates) open the combined views; the full-page lists stay reachable.
  { path: 'approval-rules', component: FlowAppComponent, data: { title: 'Approval rules', kind: 'approvals' } },
  { path: 'notifications', component: FlowAppComponent, data: { title: 'Notifications', kind: 'notifications' } },
  { path: 'app/:app/approvals', component: FlowAppComponent, data: { title: 'Approval rules', kind: 'approvals' } },
  { path: 'app/:app/notifications', component: FlowAppComponent, data: { title: 'Notifications', kind: 'notifications' } },
  { path: 'approval-flows', redirectTo: 'approval-rules', pathMatch: 'full' },
  { path: 'templates', redirectTo: 'notifications', pathMatch: 'full' },
  { path: 'approval-flows/list', component: FlowApprovalFlowsComponent, data: { title: 'Approval flows' } },
  { path: 'templates/list', component: FlowTemplatesComponent, data: { title: 'Notification templates' } },
  { path: 'audit', component: FlowAuditComponent, data: { title: 'Configuration changes' } },
];
