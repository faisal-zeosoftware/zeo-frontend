import { environment } from '../../environments/environment';
import { Component, ViewChild } from '@angular/core';
import { CountryService } from '../country.service';
import { AuthenticationService } from '../login/authentication.service';
import { HttpClient } from '@angular/common/http';
import { LeaveService } from '../leave-master/leave.service';
import { DesignationService } from '../designation-master/designation.service';
import { SessionService } from '../login/session.service';
import { EmployeeService } from '../employee-master/employee.service';
import {UserMasterService} from '../user-master/user-master.service';
import { MatOption } from '@angular/material/core';
import { MatSelect } from '@angular/material/select';
import { DepartmentService } from '../department-report/department.service';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { CatogaryService } from '../catogary-master/catogary.service';
import {combineLatest, Subscription } from 'rxjs';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { EFFECTIVE_HINT, openRuleHistory } from '../shared-ui/z-rule-history';   // v1.67.12 (effective)

@Component({
  selector: 'app-pay-structure',
  templateUrl: './pay-structure.component.html',
  styleUrls: ['./pay-structure.component.css', '../leave-policy/leave-policy.css', '../payroll-plus/pay162.css']
})
export class PayStructureComponent {

  
  
  private dataSubscription?: Subscription;


  allSelected = false;


  Departments: any[] = [];
  Categories: any[] = [];
  Designations: any[] = [];

overtimepol:any []=[];
Policyget:any []=[];


working_days:any='';
salary_calculation_type:any='';
fixed_working_days:any='';
attendance_cycle_type:any='';
cycle_start_day:any='';
cycle_end_day:any='';
payday_type:any='';
payday:any='';
payroll_start_month:any='';
// branch:any='';
branch: number[] = [];


      
       policy:any='';
       order:any='';
       is_active:  boolean = false;

       rule_type:any='';
       base_type:any='';
       threshold_hours:any='';
       is_extended:  boolean = false;

    Users:any []=[];


selectedFile!: File | null;

hasAddPermission: boolean = false;
hasDeletePermission: boolean = false;
hasViewPermission: boolean =false;
hasEditPermission: boolean = false;


  Branchs:any []=[];


  Employee: any[] = [];


  allSelectedbR=false;
  allSelectedBrach=false;
  allSelecteddept=false;
  allSelectedcat=false;
  allSelectedEmp=false;
  allSelecteddes=false;


    @ViewChild('select') select: MatSelect | undefined;
    @ViewChild('selectDept') selectDept: MatSelect | undefined;
    @ViewChild('selectBrach') selectBrach: MatSelect | undefined;
    @ViewChild('selectCat') selectCat: MatSelect | undefined;
    @ViewChild('selectEmp') selectEmp: MatSelect | undefined;
    @ViewChild('selectDes') selectDes: MatSelect | undefined;



designation: number[] = [];
department: number[] = [];
category: number[] = [];


branches: any[] = [];


  

userId: number | null | undefined;
userDetails: any;
userDetailss: any;
schemas: string[] = []; // Array to store schema names

// Search
searchQuery: string = '';

// Pagination
currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)          // change if you want more/fewer rows per page
totalPages: number = 1;

// Filtered + paginated list used by the table
filteredPayStructures: any[] = [];

/** Called every time the search box changes */
onSearchChange(): void {
  this.currentPage = 1;          // reset to first page on new search
  this.applyFilterAndPagination();
}

/** Filter the full list, then paginate */
applyFilterAndPagination(): void {
  let filtered = [...this.overtimepol];

  // ----- SEARCH -----
  if (this.searchQuery && this.searchQuery.trim()) {
    const q = this.searchQuery.toLowerCase().trim();

    filtered = filtered.filter(item => {
      // Search across the most useful columns
      return (
        (item.working_days && item.working_days.toString().toLowerCase().includes(q)) ||
        (item.salary_calculation_type && item.salary_calculation_type.toLowerCase().includes(q)) ||
        (item.fixed_working_days != null && item.fixed_working_days.toString().includes(q)) ||
        (item.attendance_cycle_type && item.attendance_cycle_type.toLowerCase().includes(q)) ||
        (item.cycle_start_day != null && item.cycle_start_day.toString().includes(q)) ||
        (item.cycle_end_day != null && item.cycle_end_day.toString().includes(q)) ||
        (item.payday_type && item.payday_type.toLowerCase().includes(q)) ||
        (item.payday != null && item.payday.toString().includes(q)) ||
        (item.payroll_start_month && item.payroll_start_month.toString().toLowerCase().includes(q)) ||
        (item.branch && item.branch.toString().toLowerCase().includes(q)) ||
        (item.designation && item.designation.toString().toLowerCase().includes(q)) ||
        (item.department && item.department.toString().toLowerCase().includes(q)) ||
        (item.category && item.category.toString().toLowerCase().includes(q))
      );
    });
  }

  // ----- PAGINATION -----
  this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));

  // Safety: if current page is now beyond the last page
  if (this.currentPage > this.totalPages) {
    this.currentPage = this.totalPages;
  }

  const start = (this.currentPage - 1) * this.pageSize;
  const end = start + this.pageSize;

  this.filteredPayStructures = filtered.slice(start, end);
}

previousPage(): void {
  if (this.currentPage > 1) {
    this.currentPage--;
    this.applyFilterAndPagination();
  }
}

nextPage(): void {
  if (this.currentPage < this.totalPages) {
    this.currentPage++;
    this.applyFilterAndPagination();
  }
}
  
  constructor(
    private leaveservice: LeaveService, 
    private authService: AuthenticationService,
    
    private userService: UserMasterService,

    private http: HttpClient,
    private DesignationService: DesignationService,
private sessionService: SessionService,
private employeeService: EmployeeService,
private DepartmentServiceService:DepartmentServiceService,
   private categoryService: CatogaryService,

  ) {}

  // v1.73.8: how many employees each payroll rule applies to (the most specific match), from the payroll health check
  cover: Record<number, { employees: number; names: string[] }> = {};
  loadCover(): void {
    const sch = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    this.http.get<any>(`${environment.apiBaseUrl}/payroll-plus/extras/api/rules/?schema=${sch}`).subscribe({
      next: d => { this.cover = {}; for (const r of d?.rules || []) { this.cover[r.id] = { employees: r.employees, names: r.names || [] }; } },
      error: () => { /* the column shows – */ } });
  }
  ngOnInit(): void {
    this.loadCover();

      this.loadDeparmentBranch();
    
 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.employeeService.selectedSchema$,
  this.employeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchEmployees(schema, branchIds);  
    

  }
});

 // Listen for sidebar changes so the dropdown updates instantly
 this.employeeService.selectedBranches$.subscribe(ids => {
  this.loadDeparmentBranch();
  // this.loadDEpartments();
  this.loadOvertimepolicy();
  this.loadDEpartments();
  this.loadDesignations();
  this.loadCAtegory();

});

  


    this.userId = this.sessionService.getUserId();
    if (this.userId !== null) {
      this.authService.getUserData(this.userId).subscribe(
        async (userData: any) => {
          this.userDetails = userData; // Store user details in userDetails property
    
    
          console.log('User ID:', this.userId); // Log user ID
          console.log('User Details:', this.userDetails); // Log user details
    
          // Check if user is_superuser is true or false
          let isSuperuser = this.userDetails.is_superuser || false; // Default to false if is_superuser is undefined
          const selectedSchema = this.authService.getSelectedSchema();
          if (!selectedSchema) {
            console.error('No schema selected.');
            return;
          }
        
        
          if (isSuperuser) {
            console.log('User is superuser or ESS user');
            
            // Grant all permissions
            this.hasViewPermission = true;
            this.hasAddPermission = true;
            this.hasDeletePermission = true;
            this.hasEditPermission = true;
        
            // Fetch designations without checking permissions
            // this.fetchDesignations(selectedSchema);
          } else {
            console.log('User is not superuser');
    
            const selectedSchema = this.authService.getSelectedSchema();
            if (selectedSchema) {
             
              
              
              try {
                const permissionsData: any = await this.DesignationService.getDesignationsPermission(selectedSchema).toPromise();
                console.log('Permissions data:', permissionsData);
    
                if (Array.isArray(permissionsData) && permissionsData.length > 0) {
                  const firstItem = permissionsData[0];
    
                  if (firstItem.is_superuser) {
                    console.log('User is superuser according to permissions API');
                    // Grant all permissions
                    this.hasViewPermission = true;
                    this.hasAddPermission = true;
                    this.hasDeletePermission = true;
                    this.hasEditPermission = true;
                  } else if (firstItem.groups && Array.isArray(firstItem.groups) && firstItem.groups.length > 0) {
                    const groupPermissions = firstItem.groups.flatMap((group: any) => group.permissions);
                    console.log('Group Permissions:', groupPermissions);
    
                   
                    this.hasAddPermission = this.checkGroupPermission('add_paystructure', groupPermissions);
                    console.log('Has add permission:', this.hasAddPermission);
                    
                    this.hasEditPermission = this.checkGroupPermission('change_paystructure', groupPermissions);
                    console.log('Has edit permission:', this.hasEditPermission);
      
                   this.hasDeletePermission = this.checkGroupPermission('delete_paystructure', groupPermissions);
                   console.log('Has delete permission:', this.hasDeletePermission);
      
    
                    this.hasViewPermission = this.checkGroupPermission('view_paystructure', groupPermissions);
                    console.log('Has view permission:', this.hasViewPermission);
    
    
                  } else {
                    console.debug('No permission groups for this user.');   // v1.17.0 (audit M12): normal for an employee, not an error
                  }
                } else {
                  console.error('Permissions data is not an array or is empty.', permissionsData);
                }
    
                // Fetching designations after checking permissions
                // this.fetchDesignations(selectedSchema);
              }
              
              catch (error) {
                console.error('Error fetching permissions:', error);
              }
            } else {
              console.error('No schema selected.');
            }
              
          }
        },
        (error) => {
          console.error('Failed to fetch user details:', error);
        }
      );
  }
}
  
  checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
  return groupPermissions.some(permission => permission.codename === codeName);
  }
  

// Define this in your component
availableDays = [
  { key: 'SUN', label: 'SUN' },
  { key: 'MON', label: 'MON' },
  { key: 'TUE', label: 'TUE' },
  { key: 'WED', label: 'WED' },
  { key: 'THU', label: 'THU' },
  { key: 'FRI', label: 'FRI' },
  { key: 'SAT', label: 'SAT' }
];

// Ensure this is an array
selectedWorkingDays: string[] = ['MON', 'TUE', 'WED', 'THU', 'FRI']; 

toggleDay(dayKey: string): void {
  const index = this.selectedWorkingDays.indexOf(dayKey);
  if (index > -1) {
      // If it's already there, remove it
      this.selectedWorkingDays.splice(index, 1);
  } else {
      // If not, add it
      this.selectedWorkingDays.push(dayKey);
  }
}

isDaySelected(dayKey: string): boolean {
  return this.selectedWorkingDays.includes(dayKey);
}

  registerButtonClicked = false;

  onSalaryTypeChange() {
  if (this.salary_calculation_type === 'CALENDAR_DAYS') {
    this.fixed_working_days = null;
  }
}


/** v1.67.16 (bug list 11/11 item 11): the form is checked before it is sent and says, in words, what is missing – a refused
 *  save (e.g. no "Start your first payroll from") showed only "payroll_start_month: This field is required." and the new pay
 *  structure did not appear, which read as "saved but not listed". */
psErrors(): string[] {
  const out: string[] = [];
  if (!this.selectedWorkingDays?.length) { out.push('Pick the days of the work week.'); }
  if (!this.salary_calculation_type) { out.push('Choose the salary calculation type.'); }
  if (this.salary_calculation_type && this.salary_calculation_type !== 'CALENDAR_DAYS' && !(Number(this.fixed_working_days) > 0)) {
    out.push('Enter the days a month is paid on (for example 26 or 30).');
  }
  if (!this.attendance_cycle_type) { out.push('Choose the attendance cycle type.'); }
  if (this.attendance_cycle_type === 'CUSTOM') {
    const a = Number(this.cycle_start_day), b = Number(this.cycle_end_day);
    if (!(a >= 1 && a <= 31) || !(b >= 1 && b <= 31)) { out.push('Enter the cycle start and end day (1 to 31), for example 26 and 25.'); }
  }
  if (!this.payroll_start_month) { out.push('Choose the month of the first payroll ("Start your first payroll from").'); }
  return out;
}

static PS_LABELS: Record<string, string> = { payroll_start_month: 'Start your first payroll from', salary_calculation_type: 'Salary calculation type',
  fixed_working_days: 'Days', attendance_cycle_type: 'Attendance cycle type', cycle_start_day: 'Cycle start day', cycle_end_day: 'Cycle end day',
  working_days: 'Work week', branch: 'Branch', department: 'Department', category: 'Category', designation: 'Designation', payday: 'Pay day',
  non_field_errors: '' };

CreatePayStructure(): void {
  this.registerButtonClicked = true;
  const missing = this.psErrors();
  if (missing.length) { alert(missing.join('\n')); return; }

  const formData = new FormData();

  // ============================================
  // Working days
  // ============================================
  formData.append(
    'working_days',
    JSON.stringify(this.selectedWorkingDays || [])
  );

  // ============================================
  // Salary calculation
  // ============================================
  formData.append(
    'salary_calculation_type',
    this.salary_calculation_type || ''
  );

  if (this.salary_calculation_type !== 'CALENDAR_DAYS') {
    formData.append(
      'fixed_working_days',
      String(this.fixed_working_days ?? '')
    );
  }

  // ============================================
  // Attendance cycle
  // ============================================
  formData.append(
    'attendance_cycle_type',
    this.attendance_cycle_type || ''
  );

  if (this.attendance_cycle_type === 'CUSTOM') {
    formData.append(
      'cycle_start_day',
      String(this.cycle_start_day ?? '')
    );

    formData.append(
      'cycle_end_day',
      String(this.cycle_end_day ?? '')
    );
  }

  // ============================================
  // Payroll start month
  // ============================================
  if (this.payroll_start_month) {
    const formattedDate =
      this.payroll_start_month.length === 7
        ? `${this.payroll_start_month}-01`
        : this.payroll_start_month;

    formData.append(
      'payroll_start_month',
      formattedDate
    );
  }

  // ============================================
  // BRANCH
  // IMPORTANT: append each ID separately
  // ============================================
  if (Array.isArray(this.branch)) {
    this.branch.forEach((branchId: any) => {
      formData.append(
        'branch',
        String(Number(branchId))
      );
    });
  }

  // ============================================
  // DEPARTMENT
  // ============================================
  if (Array.isArray(this.department)) {
    this.department.forEach((departmentId: any) => {
      formData.append(
        'department',
        String(Number(departmentId))
      );
    });
  }

  // ============================================
  // CATEGORY
  // ============================================
  if (Array.isArray(this.category)) {
    this.category.forEach((categoryId: any) => {
      formData.append(
        'category',
        String(Number(categoryId))
      );
    });
  }

  // ============================================
  // DESIGNATION
  // ============================================
  if (Array.isArray(this.designation)) {
    this.designation.forEach((designationId: any) => {
      formData.append(
        'designation',
        String(Number(designationId))
      );
    });
  }

  // ============================================
  // DEBUG
  // ============================================
  console.log('===== CREATE PAY STRUCTURE =====');

  formData.forEach((value, key) => {
    console.log(key, value);
  });

  // ============================================
  // API
  // ============================================
  this.employeeService.registerPayStructure(formData).subscribe(
    (response) => {
      console.log('Registration successful:', response);

      alert('Pay structure added.');
      this.iscreateovertimepolicy = false;
      this.reloadList();   // v1.26.0: no full page reload
    },
    (error) => {
      console.error('Create Pay Structure failed:', error);
      console.error('Backend error:', error.error);

      let errorMessage = 'Enter all required fields!';

      if (error.error && typeof error.error === 'object') {

        const messages: string[] = [];

        Object.entries(error.error).forEach(
          ([key, value]: [string, any]) => {

            const lbl = PayStructureComponent.PS_LABELS[key] ?? key.replace(/_/g, ' ');   // v1.67.16: the field's name, not its key
            if (Array.isArray(value)) {
              messages.push(
                lbl ? `${lbl}: ${value.join(', ')}` : value.join(', ')
              );
            } else if (typeof value === 'string') {
              messages.push(
                lbl ? `${lbl}: ${value}` : value
              );
            } else {
              messages.push(
                `${key}: ${JSON.stringify(value)}`
              );
            }
          }
        );

        if (messages.length > 0) {
          errorMessage = messages.join('\n');
        }

      } else if (error.error?.detail) {
        errorMessage = error.error.detail;
      }

      alert(errorMessage);
    }
  );
}

// Add to your class
get calculatedPayDate(): string {
  if (!this.payroll_start_month || !this.payday) return '';

  try {
    const date = new Date(this.payroll_start_month);
    // Setting the day from the 'payday' input
    date.setDate(this.payday);
    
    // Format: "26 Jan 2026"
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch (e) {
    return '';
  }
}

get formattedPayPeriod(): string {
  if (!this.payroll_start_month) return '';
  const date = new Date(this.payroll_start_month);
  return date.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric'
  });
}


loadOvertimepolicy(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.employeeService.getOvertimePolicy(selectedSchema, savedIds).subscribe(
      (result: any) => {
        this.Policyget = result;
        
        if (callback) callback();
      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
  }



  // loadovertimepolicy(): void {
    
  //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
  //   console.log('schemastore',selectedSchema )
  //   // Check if selectedSchema is available
  //   if (selectedSchema) {
  //     this.employeeService.getovertimepolicy(selectedSchema).subscribe(
  //       (result: any) => {
  //         this.overtimepol = result;
  //         console.log(' fetching Loantypes:');
  
  //       },
  //       (error) => {
  //         console.error('Error fetching Companies:', error);
  //       }
  //     );
  //   }
  //   }

    isLoading: boolean = false;

/** v1.26.0 – refresh the pay structure list in place (every save used to reload the whole app). */
reloadList(): void {
  let ids: number[] = [];
  try { ids = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]'); } catch { ids = []; }
  this.fetchEmployees(localStorage.getItem('selectedSchema') || '', ids);
}

fetchEmployees(schema: string, branchIds: number[]): void {
  this.isLoading = true;
  this.employeeService.getPayStrNew(schema, branchIds).subscribe({
    next: (data: any) => {
      this.overtimepol = data || [];
      this.currentPage = 1;
      this.applyFilterAndPagination();   // ← important
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Fetch error:', err);
      this.isLoading = false;
    }
  });
}

    isAllDepartmentsSelected(): boolean {
  return (
    this.Departments.length > 0 &&
    Array.isArray(this.department) &&
    this.department.length === this.Departments.length
  );
}

isSomeDepartmentsSelected(): boolean {
  return (
    Array.isArray(this.department) &&
    this.department.length > 0 &&
    this.department.length < this.Departments.length
  );
}

toggleAllDepartments(): void {
  if (this.isAllDepartmentsSelected()) {
    this.department = [];
  } else {
    this.department = this.Departments.map(
      (department: any) => department.id
    );
  }
}

isAllCategoriesSelected(): boolean {
  return (
    this.Categories.length > 0 &&
    Array.isArray(this.category) &&
    this.category.length === this.Categories.length
  );
}

isSomeCategoriesSelected(): boolean {
  return (
    Array.isArray(this.category) &&
    this.category.length > 0 &&
    this.category.length < this.Categories.length
  );
}

toggleAllCategories(): void {
  if (this.isAllCategoriesSelected()) {
    this.category = [];
  } else {
    this.category = this.Categories.map(
      (category: any) => category.id
    );
  }
}


isAllBranchesSelected(): boolean {
  return (
    this.branches.length > 0 &&
    Array.isArray(this.branch) &&
    this.branch.length === this.branches.length
  );
}

isSomeBranchesSelected(): boolean {
  return (
    Array.isArray(this.branch) &&
    this.branch.length > 0 &&
    this.branch.length < this.branches.length
  );
}

toggleAllBranches(): void {
  if (this.isAllBranchesSelected()) {
    this.branch = [];
  } else {
    this.branch = this.branches.map(
      (branch: any) => branch.id
    );
  }
}


  

  departmentsearch: string = '';

  filterDepartment(): any[] {

  if (!this.departmentsearch || this.departmentsearch.trim() === '') {
    return this.Departments;
  }

  const search = this.departmentsearch.toLowerCase().trim();

  return this.Departments.filter((department: any) =>
    department.dept_name.toLowerCase().includes(search)
  );
}


  categorysearch: string = '';

  filterCategory(): any[] {

  if (!this.categorysearch || this.categorysearch.trim() === '') {
    return this.Categories;
  }

  const search = this.categorysearch.toLowerCase().trim();

  return this.Categories.filter((category: any) =>
    category.ctgry_title.toLowerCase().includes(search)
  );
}

  designationsearch: string = '';

  filterDesignation(): any[] {

  if (!this.designationsearch || this.designationsearch.trim() === '') {
    return this.Designations;
  }

  const search = this.designationsearch.toLowerCase().trim();

  return this.Designations.filter((designation: any) =>
    designation.desgntn_job_title.toLowerCase().includes(search)
  );
}

  toggleAllSelection(): void {
    if (this.select) {
      if (this.allSelected) {

        this.select.options.forEach((item: MatOption) => item.select());
      } else {
        this.select.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

  


      
      iscreateovertimepolicy: boolean = false;




      openPopus():void{
        this.iscreateovertimepolicy = true;
                      this.branch = [];

  // ✅ Auto select first branch
  if (this.branches && this.branches.length > 0) {

    this.branch = [this.branches[0].id];

  }
        

      }
    
      closeapplicationModal():void{
        this.iscreateovertimepolicy = false;

      }




      



  showEditBtn: boolean = false;

  EditShowButtons() {
    this.showEditBtn = !this.showEditBtn;
  }


  Delete: boolean = false;
  allSelecteds: boolean = false;

  toggleCheckboxes() {
    this.Delete = !this.Delete;
  }

  toggleSelectAllEmployees() {
    this.allSelecteds = !this.allSelecteds;
    this.overtimepol.forEach(employee => employee.selected = this.allSelecteds);

  }

  onCheckboxChange(employee: number) {
    // No need to implement any logic here if you just want to change the style.
    // You can add any additional logic if needed.
  }



  isEditModalOpen: boolean = false;
  editAsset: any = {}; // holds the asset being edited

  // openEditModal(asset: any): void {
  //   this.editAsset = { ...asset }; // copy asset data
  //   this.isEditModalOpen = true;

  // }


openEditModal(asset: any): void {
  this.editAsset = { ...asset };

  if (this.editAsset.payroll_start_month) {
    this.editAsset.payroll_start_month = this.editAsset.payroll_start_month.substring(0, 7);
  }

  if (typeof this.editAsset.working_days === 'string') {
    try {
      this.editAsset.working_days = JSON.parse(this.editAsset.working_days);
    } catch {
      this.editAsset.working_days = [];
    }
  }

  // ✅ map names -> ids using each lookup list's name field
  this.editAsset.branch = this.mapNamesToIds(
    this.editAsset.branch, this.branches, 'branch_name'
  );
  this.editAsset.department = this.mapNamesToIds(
    this.editAsset.department, this.Departments, 'dept_name'
  );
  this.editAsset.category = this.mapNamesToIds(
    this.editAsset.category, this.Categories, 'ctgry_title'
  );
  this.editAsset.designation = this.mapNamesToIds(
    this.editAsset.designation, this.Designations, 'desgntn_job_title'
  );

  this.isEditModalOpen = true;
}

/**
 * Converts whatever shape the API returns (names, ids, objects, JSON string,
 * comma string) into a plain number[] of ids matching entries in `list`
 * by comparing against `list[i][nameKey]`.
 */
private mapNamesToIds(value: any, list: any[], nameKey: string): number[] {
  if (value === null || value === undefined || value === '') return [];

  let arr: any[];

  if (Array.isArray(value)) {
    arr = value;
  } else if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      arr = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      arr = value.split(',').map(v => v.trim());
    }
  } else {
    arr = [value];
  }

  const ids: number[] = [];

  arr.forEach((entry: any) => {
    // Case 1: entry is already a numeric id
    if (typeof entry === 'number' || (typeof entry === 'string' && !isNaN(Number(entry)) && entry.trim() !== '')) {
      const num = Number(entry);
      if (!isNaN(num) && list.some(item => item.id === num)) {
        ids.push(num);
        return;
      }
    }

    // Case 2: entry is an object like { id, name }
    if (entry && typeof entry === 'object' && entry.id !== undefined) {
      ids.push(Number(entry.id));
      return;
    }

    // Case 3: entry is a plain name string -> look up matching id
    const match = list.find(
      (item: any) => (item[nameKey] || '').toString().trim().toLowerCase() ===
                      (entry || '').toString().trim().toLowerCase()
    );
    if (match) {
      ids.push(match.id);
    }
  });

  return ids;
}


private normalizeIds(value: any): number[] {
  if (value === null || value === undefined || value === '') return [];

  if (Array.isArray(value)) {
    return value
      .map((v: any) => (v && typeof v === 'object' ? Number(v.id) : Number(v)))
      .filter((v: number) => !isNaN(v));
  }

  if (typeof value === 'string') {
    // try JSON array first e.g. "[1,2,3]" or "[{\"id\":1}, ...]"
    try {
      const parsed = JSON.parse(value);
      return this.normalizeIds(parsed);
    } catch {
      // fallback: comma separated "1,2,3"
      return value
        .split(',')
        .map(v => Number(v.trim()))
        .filter(v => !isNaN(v));
    }
  }

  const num = Number(value);
  return isNaN(num) ? [] : [num];
}


// ---- Edit modal: Branch ----
isAllBranchesSelectedEdit(): boolean {
  return (
    this.branches.length > 0 &&
    Array.isArray(this.editAsset.branch) &&
    this.editAsset.branch.length === this.branches.length
  );
}
isSomeBranchesSelectedEdit(): boolean {
  return (
    Array.isArray(this.editAsset.branch) &&
    this.editAsset.branch.length > 0 &&
    this.editAsset.branch.length < this.branches.length
  );
}
toggleAllBranchesEdit(): void {
  this.editAsset.branch = this.isAllBranchesSelectedEdit()
    ? []
    : this.branches.map((b: any) => b.id);
}

// ---- Edit modal: Department ----
isAllDepartmentsSelectedEdit(): boolean {
  return (
    this.Departments.length > 0 &&
    Array.isArray(this.editAsset.department) &&
    this.editAsset.department.length === this.Departments.length
  );
}
isSomeDepartmentsSelectedEdit(): boolean {
  return (
    Array.isArray(this.editAsset.department) &&
    this.editAsset.department.length > 0 &&
    this.editAsset.department.length < this.Departments.length
  );
}
toggleAllDepartmentsEdit(): void {
  this.editAsset.department = this.isAllDepartmentsSelectedEdit()
    ? []
    : this.Departments.map((d: any) => d.id);
}

// ---- Edit modal: Category ----
isAllCategoriesSelectedEdit(): boolean {
  return (
    this.Categories.length > 0 &&
    Array.isArray(this.editAsset.category) &&
    this.editAsset.category.length === this.Categories.length
  );
}
isSomeCategoriesSelectedEdit(): boolean {
  return (
    Array.isArray(this.editAsset.category) &&
    this.editAsset.category.length > 0 &&
    this.editAsset.category.length < this.Categories.length
  );
}
toggleAllCategoriesEdit(): void {
  this.editAsset.category = this.isAllCategoriesSelectedEdit()
    ? []
    : this.Categories.map((c: any) => c.id);
}

// ---- Edit modal: Designation ----
isAllDesignationsSelectedEdit(): boolean {
  return (
    this.Designations.length > 0 &&
    Array.isArray(this.editAsset.designation) &&
    this.editAsset.designation.length === this.Designations.length
  );
}
isSomeDesignationsSelectedEdit(): boolean {
  return (
    Array.isArray(this.editAsset.designation) &&
    this.editAsset.designation.length > 0 &&
    this.editAsset.designation.length < this.Designations.length
  );
}
toggleAllDesignationsEdit(): void {
  this.editAsset.designation = this.isAllDesignationsSelectedEdit()
    ? []
    : this.Designations.map((d: any) => d.id);
}


  // Toggle logic specifically for the editAsset object
toggleEditDay(dayKey: string): void {
  if (!this.editAsset.working_days) this.editAsset.working_days = [];
  const index = this.editAsset.working_days.indexOf(dayKey);
  if (index > -1) {
    this.editAsset.working_days.splice(index, 1);
  } else {
    this.editAsset.working_days.push(dayKey);
  }
}

editEffFrom = '';             // v1.67.12 (effective): the day the change applies from ('' = a correction)
effHint = EFFECTIVE_HINT;
payHistory(): void { if (this.editAsset?.id) { openRuleHistory('pay_structure', this.editAsset.id, ''); } }   // v1.67.12 (effective)

updatePayStr(): void {

  let formattedPayrollDate = '';

  if (this.editAsset.payroll_start_month) {

    // If value is YYYY-MM from month input
    if (this.editAsset.payroll_start_month.length === 7) {
      formattedPayrollDate = this.editAsset.payroll_start_month + '-01';
    } 
    else {
      formattedPayrollDate = this.editAsset.payroll_start_month;
    }

  }


  const payload = {
    ...this.editAsset,

    payroll_start_month: formattedPayrollDate,

    working_days: Array.isArray(this.editAsset.working_days) ? this.editAsset.working_days : []   // v1.67.19: a list, not a JSON text inside JSON
  };


  console.log("UPDATE PAYLOAD:", payload);


  this.employeeService.updatelPayStructure(
    this.editAsset.id,
    payload,
    this.editEffFrom   // v1.67.12 (effective)
  ).subscribe(
    (response) => {
      alert('Pay Structure updated successfully!');
      this.closeEditModal();
      this.reloadList();   // v1.26.0: no full page reload
    },
    (error) => {
      console.error('Update failed', error);
      alert(JSON.stringify(error.error));
    }
  );
}

  closeEditModal(): void {
    this.isEditModalOpen = false;
    this.editAsset = {};
    this.editEffFrom = '';   // v1.67.12 (effective)
  }


  async deleteSelectedPayrollAprlvl() {
    const selectedEmployeeIds = this.overtimepol
      .filter(employee => employee.selected)
      .map(employee => employee.id);

    if (selectedEmployeeIds.length === 0) {
      alert('No States selected for deletion.');
      return;
    }

    if ((await zConfirm('Are you sure you want to delete the selected OverTime Rule ?'))) {

    let total = selectedEmployeeIds.length;
    let completed = 0;

      selectedEmployeeIds.forEach(categoryId => {
        this.employeeService.deletePayStr(categoryId).subscribe(
          () => {
            console.log(' Pay structure deleted successfully:', categoryId);
            // Remove the deleted employee from the local list
            this.overtimepol = this.overtimepol.filter(employee => employee.id !== categoryId);

                      completed++;

            if (completed === total) {          
            alert(' Overtime policy deleted successfully');
            this.reloadList();   // v1.26.0: no full page reload
            }

          },
          (error) => {
            console.error('Error deleting Overtime policy:', error);
            alert('Error deleting overtime policy: ' + error.statusText);
          }
        );
      });
    }
  }

  updateOverTimePolicy(): void {
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema || !this.editAsset.id) {
      alert('Missing schema or asset ID');
      return;
    }
  
    // FORCE the data types and keys here
    const finalData = {
      rule_type: this.editAsset.rule_type,
      base_type: this.editAsset.base_type,
      threshold_hours: this.editAsset.threshold_hours,
      is_extended: this.editAsset.is_extended,
      is_active: this.editAsset.is_active,
      // FIX 1: Ensure this is a number
      order: Number(this.editAsset.order), 
      // FIX 2: Ensure the key is lowercase 'policy' and has a value
      policy: this.editAsset.policy || this.editAsset.Policy 
    };
  
    // Double check: if policy is still missing, alert the user
    if (!finalData.policy) {
      alert("Please select a Policy");
      return;
    }
  
    this.employeeService.updatelovertimeRule(this.editAsset.id, finalData).subscribe(
      (response) => {
        alert('OverTime Policy updated successfully!');
        this.closeEditModal();
        this.reloadList();   // v1.26.0: no full page reload
      },
      (error) => {
        console.error('Error updating Policy:', error);
        // Enhanced error display
        const backendError = error?.error;
        if (backendError && typeof backendError === 'object') {
          const errorMsg = Object.keys(backendError)
            .map(key => `${key}: ${backendError[key]}`)
            .join('\n');
          alert(errorMsg);
        } else {
          alert('Update failed');
        }
      }
    );
  }
         
  
  isAllDesignationsSelected(): boolean {
  return (
    this.Designations.length > 0 &&
    Array.isArray(this.designation) &&
    this.designation.length === this.Designations.length
  );
}

isSomeDesignationsSelected(): boolean {
  return (
    Array.isArray(this.designation) &&
    this.designation.length > 0 &&
    this.designation.length < this.Designations.length
  );
}

toggleAllDesignations(): void {
  if (this.isAllDesignationsSelected()) {
    this.designation = [];
  } else {
    this.designation = this.Designations.map(
      (designation: any) => designation.id
    );
  }
}



    // branches:any []=[];

    branchsearch: string = '';

filterBranches(): any[] {
  if (!this.branchsearch || this.branchsearch.trim() === '') {
    return this.branches;
  }

  const search = this.branchsearch.toLowerCase().trim();

  return this.branches.filter((branch: any) =>
    branch.branch_name?.toLowerCase().includes(search)
  );
}


        
  loadDeparmentBranch(callback?: Function): void {
    const selectedSchema = this.authService.getSelectedSchema();
    
    if (selectedSchema) {
      this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
        (result: any[]) => {
          // 1. Get the sidebar selected IDs from localStorage
          const sidebarSelectedIds: number[] = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
  
          // 2. Filter the API result to only include branches selected in the sidebar
          // If sidebar is empty, you might want to show all, or show none. 
          // Usually, we show only the selected ones:
          if (sidebarSelectedIds.length > 0) {
            this.branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
          } else {
            this.branches = result; // Fallback: show all if nothing is selected in sidebar
          }
          // Inside the subscribe block of loadDeparmentBranch
if (this.branches.length === 1 && !this.branch) {
  this.branch = this.branches[0].id;
}
  
          console.log('Filtered branches for selection:', this.branches);
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching branches:', error);
        }
      );
    }
  }

   toggleAllSelectiondept(): void {
    if (this.selectDept) {
      if (this.allSelecteddept) {
        this.selectDept.options.forEach((item: MatOption) => item.select());
      } else {
        this.selectDept.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

  loadDEpartments(callback?: Function): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
    const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.DepartmentServiceService.getDepartmentsMasterNew(selectedSchema, savedIds).subscribe(
        (result: any) => {
          this.Departments = result;
          console.log(' fetching Companies:');
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
  }

  toggleAllSelectionDes(): void {
    if (this.selectDes) {
      if (this.allSelecteddes) {
        this.selectDes.options.forEach((item: MatOption) => item.select());
      } else {
        this.selectDes.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

loadDesignations(callback?: Function): void {

  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    this.employeeService.getDesignations(selectedSchema).subscribe(
      (result: any) => {
        this.Designations = result;

        if (callback) {
          callback();
        }
      },
      (error) => {
        console.error(error);
      }
    );
  }
}

  toggleAllSelectioncat(): void {
    if (this.selectCat) {
      if (this.allSelectedcat) {
        this.selectCat.options.forEach((item: MatOption) => item.select());
      } else {
        this.selectCat.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

loadCAtegory(callback?: Function): void {

  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    this.categoryService.getcatogarys(selectedSchema).subscribe(
      (result: any) => {
        this.Categories = result;

        if (callback) {
          callback();
        }
      },
      (error) => {
        console.error(error);
      }
    );
  }
}
    
          






  // ------------------------------------------------------------------ v1.62.0 payroll: readable pay structure rules
  psName(p: any): string {
    const b = (p.branch || []).join(', ');
    const extra = [...(p.department || []), ...(p.category || []), ...(p.designation || [])];
    return (b || 'All branches') + (extra.length ? ' – ' + extra.slice(0, 2).join(', ') + (extra.length > 2 ? ' …' : '') : '');
  }
  psScope(p: any): string {
    const parts: string[] = [];
    if (p.department?.length) { parts.push('Departments: ' + p.department.join(', ')); }
    if (p.category?.length) { parts.push('Categories: ' + p.category.join(', ')); }
    if (p.designation?.length) { parts.push('Designations: ' + p.designation.join(', ')); }
    return parts.length ? parts.join(' · ') : 'Every employee of the branch';
  }
  psWeek(p: any): string {
    // v1.67.17: a working week stored as text ("MON, TUE") made the screen fail – read both
    const w = p.working_days; const d: string[] = Array.isArray(w) ? w : (typeof w === 'string' && w ? w.split(/[\s,;]+/).filter(Boolean) : []);
    const n: any = { SUN: 'Sun', MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat' };
    return d.length ? 'Work week: ' + d.map(x => n[x] || x).join(', ') : 'Work week from the branch week calendar';
  }
  psDays(p: any): string {
    switch (p.salary_calculation_type) {
      case 'FIXED_DAYS': return `Fixed ${p.fixed_working_days || 30} days a month`;
      case 'ORGANIZATION_DAYS': return `Company working days (${p.fixed_working_days || '–'} a month)`;
      default: return 'Calendar days of the month';
    }
  }
  psCycle(p: any): string {
    if (p.attendance_cycle_type === 'CUSTOM' && p.cycle_start_day) {
      return `${this.psOrd(p.cycle_start_day)} to ${this.psOrd(p.cycle_end_day || p.cycle_start_day - 1)} of the next month`;
    }
    return 'Calendar month (1st to last day)';
  }
  psOt(v: string): string { return ({ ATTENDANCE: 'Attendance', MANUAL: 'Entered by HR', COMBINED: 'Attendance and HR entries' } as any)[v] || '–'; }
  psOrd(n: number): string { const s = ['th', 'st', 'nd', 'rd']; const v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  async psDelete(p: any): Promise<void> {
    if (!(await zConfirm(`Delete the pay structure of ${this.psName(p)}? Its employees are then paid on calendar days.`))) { return; }
    this.employeeService.deletePayStr(p.id).subscribe({
      next: () => { this.overtimepol = this.overtimepol.filter((x: any) => x.id !== p.id); this.reloadList(); },
      error: (e: any) => alert(e?.error?.detail || 'The pay structure could not be deleted.'),
    });
  }
}
