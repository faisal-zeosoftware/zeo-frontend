import { Component, OnDestroy, OnInit } from '@angular/core';
import { ZModuleMenuComponent } from '../shared-ui/z-module-menu.component';
import { ZSetupGateNoticeComponent } from '../shared-ui/z-setup-gate';   // v1.62.1 the shared template shows the self-service notice
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { Subscription, combineLatest } from 'rxjs';
import { ModuleMenuItem, ModuleOptionsComponent } from '../hr-modules/module-options/module-options.component';
import { CrudPageComponent } from '../hr-modules/crud-page/crud-page.component';
import { HrPermissionService } from '../hr-modules/hr-permission.service';
import { ActivatedRoute } from '@angular/router';
import { OrgKey, OrgSettingsService } from './org-settings.service';
import { COST_CENTER_ORG_PAGE, DIVISION_PAGE, EMPLOYMENT_TYPE_PAGE, GRADE_PAGE, LOCATION_PAGE, POSITION_PAGE, SECTION_PAGE } from './org-structure.config';

/** menu item that only shows while its organisation setting is on */
export interface OrgMenuItem extends ModuleMenuItem { org?: OrgKey; fixed?: boolean; }   // fixed: label not renamed by the org label

export const ORG_STRUCTURE_MENU: OrgMenuItem[] = [
  { path: 'overview', label: 'Overview', icon: 'corporate_fare', model: 'dept_master' },   // v1.62.0 people: structure overview first
  { path: 'settings', label: 'Settings', icon: 'tune', model: 'dept_master' },
  { path: 'employees', label: 'Employee organisation', icon: 'account_tree', model: 'emp_master' },
  { path: 'locations', label: 'Locations', icon: 'place', model: 'dept_master', org: 'locations' },
  { path: 'location-level', label: 'Location level', icon: 'layers', model: 'dept_master', org: 'locations', fixed: true },   // v1.30.0
  { path: 'location-access', label: 'Location access', icon: 'admin_panel_settings', model: 'dept_master', org: 'locations', fixed: true },
  { path: 'location-numbering', label: 'Location numbering', icon: 'pin', model: 'dept_master', org: 'locations', fixed: true },
  { path: 'divisions', label: 'Divisions', icon: 'domain', model: 'dept_master', org: 'divisions' },
  { path: 'sections', label: 'Sections', icon: 'view_module', model: 'dept_master', org: 'sections' },
  { path: 'cost-centers', label: 'Cost centres', icon: 'savings', model: 'dept_master', org: 'cost_centers' },
  { path: 'grades', label: 'Grades', icon: 'military_tech', model: 'dept_master', org: 'grades' },
  { path: 'positions', label: 'Job positions', icon: 'work', model: 'dept_master', org: 'job_positions' },
  { path: 'employment-types', label: 'Employment types', icon: 'badge', model: 'dept_master', org: 'employment_types' },
  { path: 'hierarchy', label: 'Reporting hierarchy', icon: 'lan', model: 'emp_master' },
  { path: 'policy-acknowledgements', label: 'Policy acknowledgements', icon: 'task', model: 'companypolicy' },
  { path: 'country-policies', label: 'Country policies', icon: 'public', model: 'leavepolicy' },
  // v1.15.1: 'My policies' left this sub-menu – it is one page for everybody at /main-sidebar/my-policies (main menu → Overview)
];

/** Same sub-sidebar as the other modules; items of switched-off org fields are hidden and named by their label. */
@Component({
  selector: 'app-org-structure-options',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatSidenavModule, ZModuleMenuComponent, ZSetupGateNoticeComponent],   // v1.40.1: the shared template shows z-module-menu
  templateUrl: '../hr-modules/module-options/module-options.component.html',
  styleUrl: '../hr-modules/module-options/module-options.component.css',
})
export class OrgStructureOptionsComponent extends ModuleOptionsComponent implements OnInit, OnDestroy {
  private sub?: Subscription;

  constructor(route: ActivatedRoute, private permsSvc: HrPermissionService, private org: OrgSettingsService) { super(route, permsSvc); }

  override ngOnInit(): void {
    super.ngOnInit();
    const all = this.items as OrgMenuItem[];
    this.sub = this.org.settings$.subscribe(s => {
      for (const i of all) {
        if (!i.org) { continue; }
        const on = this.org.isOn(i.org, s);
        this.permsSvc.canView(i.model, i.selfService).subscribe(v => (this.visible[i.path] = v && on));
        const base = ORG_STRUCTURE_MENU.find(m => m.path === i.path)!.label;
        const lab = this.org.label(i.org, s);
        i.label = !i.fixed && lab && !base.toLowerCase().startsWith(lab.toLowerCase()) ? lab + (/(s|re)$/.test(lab) ? '' : 's') : base;
      }
    });
    this.org.load().subscribe();
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }
}

const page = (path: string, config: any) => ({ path, component: CrudPageComponent, data: { config } });

/**
 * Add `...ORG_STRUCTURE_ROUTES` to HR_MODULE_ROUTES (main-sidebar children):
 *   /main-sidebar/org-structure/<page>   and   /main-sidebar/my-policies (ESS, no sub-menu)
 */
export const ORG_STRUCTURE_ROUTES: Routes = [
  {
    path: 'org-structure',
    component: OrgStructureOptionsComponent,
    data: { title: 'Organisation', base: '/main-sidebar/org-structure', menu: ORG_STRUCTURE_MENU.map(m => ({ ...m })) },
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },   // v1.62.0 people (was settings)
      { path: 'overview', loadComponent: () => import('../people62/org-overview.component').then(m => m.OrgOverviewComponent) },
      { path: 'settings', loadComponent: () => import('./org-settings.component').then(m => m.OrgSettingsComponent) },
      { path: 'employees', loadComponent: () => import('./org-assign.component').then(m => m.OrgAssignComponent) },
      page('locations', LOCATION_PAGE),
      { path: 'location-level', loadComponent: () => import('./location-level.component').then(m => m.LocationControlComponent) },      // v1.30.0
      { path: 'location-access', loadComponent: () => import('./location-level.component').then(m => m.LocationAccessComponent) },
      { path: 'location-numbering', loadComponent: () => import('./location-level.component').then(m => m.LocationNumberingComponent) },
      page('divisions', DIVISION_PAGE),
      page('sections', SECTION_PAGE),
      page('cost-centers', COST_CENTER_ORG_PAGE),
      page('grades', GRADE_PAGE),
      page('positions', POSITION_PAGE),
      page('employment-types', EMPLOYMENT_TYPE_PAGE),
      { path: 'hierarchy', loadComponent: () => import('./org-hierarchy.component').then(m => m.OrgHierarchyComponent) },
      { path: 'policy-acknowledgements', loadComponent: () => import('./policy-ack.component').then(m => m.PolicyAckComponent) },
      { path: 'country-policies', loadComponent: () => import('./country-policies.component').then(m => m.CountryPoliciesComponent) },
      { path: 'my-policies', loadComponent: () => import('./my-policies.component').then(m => m.MyPoliciesComponent) },
    ],
  },
  { path: 'my-policies', loadComponent: () => import('./my-policies.component').then(m => m.MyPoliciesComponent), data: { ownPage: true } },   // no sub-menu around it: the page keeps clear of the top bar
];
