import { zFormThenReload } from '../shared-ui/z-forms';   // v1.62.10 (item 175)
import { OVERTIME_POLICY_FORM } from '../shared-ui/z-forms-setup';   // v1.62.10 (item 175)
import { ChangeDetectorRef, Component, ViewChild } from '@angular/core';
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

@Component({
  selector: 'app-overtime-policy',
  templateUrl: './overtime-policy.component.html',
  styleUrl: './overtime-policy.component.css'
})
export class OvertimePolicyComponent {
  joinList(v: any): string { return Array.isArray(v) ? v.map((x: any) => (x && typeof x === 'object') ? (x.name || x.label || x.id) : x).join(', ') : (v == null ? '' : String(v).split(',').map(x => x.trim()).filter(Boolean).join(', ')); }   // v1.73.2

  private dataSubscription?: Subscription;

  level:any='';
  role:any='';
  approver:any='';


overtimepol:any []=[];

  Approvers:any []=[];
  Branches:any []=[];
  Departments:any []=[];
  Designations: any[] = [];
  Categories:any []=[];

department: number[] = [];
designation: number[] = [];
category: number[] = [];
branch: number[] = [];

       rate_multiplier:any='';
       ot_type:any='';
       name:any='';
       is_active:  boolean = false;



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



  

userId: number | null | undefined;
userDetails: any;
userDetailss: any;
schemas: string[] = []; // Array to store schema names

// Search
searchQuery: string = '';

// Pagination
currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
totalPages: number = 1;

// Data displayed in table
filteredLoanTypes: any[] = [];


onSearchChange(): void {
  this.currentPage = 1;
  this.applyFilterAndPagination();
}


applyFilterAndPagination(): void {

  // Always start from the complete API result
  let filtered = [...this.overtimepol];

  // =========================
  // SEARCH
  // =========================
  const q = this.searchQuery?.trim().toLowerCase();

  if (q) {
    filtered = filtered.filter((item: any) => {

      return (
        // Name
        String(item.name ?? '')
          .toLowerCase()
          .includes(q) ||

        // OT Type
        String(item.ot_type ?? '')
          .toLowerCase()
          .includes(q) ||

        // Rate multiplier
        String(item.rate_multiplier ?? '')
          .toLowerCase()
          .includes(q) ||

        // Branch
        this.searchArrayOrValue(item.branch, q) ||

        // Department
        this.searchArrayOrValue(item.department, q) ||

        // Designation
        this.searchArrayOrValue(item.designation, q) ||

        // Category
        this.searchArrayOrValue(item.category, q) ||

        // Active status
        (item.is_active === true && 'active'.includes(q)) ||

        (item.is_active === false && 'inactive'.includes(q))
      );
    });
  }

  // =========================
  // PAGINATION
  // =========================
  this.totalPages = Math.max(
    1,
    Math.ceil(filtered.length / this.pageSize)
  );

  // Make sure current page is valid
  if (this.currentPage > this.totalPages) {
    this.currentPage = this.totalPages;
  }

  if (this.currentPage < 1) {
    this.currentPage = 1;
  }

  const startIndex = (this.currentPage - 1) * this.pageSize;
  const endIndex = startIndex + this.pageSize;

  // IMPORTANT:
  // Only this array should be displayed in the table
  this.filteredLoanTypes = filtered.slice(startIndex, endIndex);
}


// Handles both array and normal string/number values
searchArrayOrValue(value: any, search: string): boolean {

  if (Array.isArray(value)) {
    return value.some((item: any) =>
      String(item ?? '')
        .toLowerCase()
        .includes(search)
    );
  }

  return String(value ?? '')
    .toLowerCase()
    .includes(search);
}


previousPage(): void {

  if (this.currentPage > 1) {
    this.currentPage--;

    this.applyFilterAndPagination();

    // Optional: scroll table to top
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
}


nextPage(): void {

  if (this.currentPage < this.totalPages) {
    this.currentPage++;

    this.applyFilterAndPagination();

    // Optional: scroll table to top
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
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
   private cdr: ChangeDetectorRef,   // v1.73.2: the screen is drawn again once the rights are known (a non-administrator saw an empty page)

  ) {}

  ngOnInit(): void {

    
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
  this.loadDEpartments();
});

    // this.loadLoanTypes();
    // this.loadLoanApprovalLevels();
    this.loadLoanapprover();

     this.loadUsers();
    //  this.loadBranch();

     this.loadDesignations();
     this.loadCAtegory();

    //  this.loadovertimepolicy();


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
                const permissionsData: any = await this.DesignationService.getMyPermissions(selectedSchema).toPromise();   // v1.73.2 speed: ?me=1 – own row only (an administrator's full list took seconds, the page stayed empty)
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
                  } else if ((Array.isArray(firstItem.groups) && firstItem.groups.length > 0) || (Array.isArray(firstItem.codes) && firstItem.codes.length > 0)) {
                    const groupPermissions = [...(firstItem.groups || []).flatMap((group: any) => group.permissions || []),
                                              ...(firstItem.codes || []).map((c: string) => ({ codename: c }))];
                    console.log('Group Permissions:', groupPermissions);
    
                   
                    this.hasAddPermission = this.checkGroupPermission('add_overtimepolicy', groupPermissions);
                    console.log('Has add permission:', this.hasAddPermission);
                    
                    this.hasEditPermission = this.checkGroupPermission('change_overtimepolicy', groupPermissions);
                    console.log('Has edit permission:', this.hasEditPermission);
      
                   this.hasDeletePermission = this.checkGroupPermission('delete_overtimepolicy', groupPermissions);
                   console.log('Has delete permission:', this.hasDeletePermission);
      
    
                    this.hasViewPermission = this.checkGroupPermission('view_overtimepolicy', groupPermissions);
                    console.log('Has view permission:', this.hasViewPermission);
    
    
                  } else {
                    console.debug('No permission groups for this user.');   // v1.17.0 (audit M12): normal for an employee, not an error
                  }
                } else {
                  console.error('Permissions data is not an array or is empty.', permissionsData);
                }
                this.cdr.markForCheck(); this.cdr.detectChanges();
    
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
  


  

  registerButtonClicked = false;


CreateOverTimePolicy(): void {
  this.registerButtonClicked = true;

  const formData = new FormData();
  // ✅ EXACT backend field names
  formData.append('name', this.name);
  formData.append('ot_type', this.ot_type);
  formData.append('rate_multiplier', this.rate_multiplier);
  formData.append('is_active', String(this.is_active));

  this.branch.forEach((id: number) =>
  formData.append('branch', id.toString())
);

this.department.forEach((id: number) =>
  formData.append('department', id.toString())
);

this.designation.forEach((id: number) =>
  formData.append('designation', id.toString())
);

this.category.forEach((id: number) =>
  formData.append('category', id.toString())
);

  this.employeeService.registerOverTimePolicy(formData).subscribe(
    (response) => {
      console.log('Registration successful', response);
      alert('OverTime Policy has been added');
      window.location.reload();
    },
    (error) => {
      console.error('Added failed', error);

      let errorMessage = 'Enter all required fields!';

      // ✅ Handle backend validation or field-specific errors
      if (error.error && typeof error.error === 'object') {
        const messages: string[] = [];
        for (const [key, value] of Object.entries(error.error)) {
          if (Array.isArray(value)) messages.push(`${key}: ${value.join(', ')}`);
          else if (typeof value === 'string') messages.push(`${key}: ${value}`);
          else messages.push(`${key}: ${JSON.stringify(value)}`);
        }
        if (messages.length > 0) errorMessage = messages.join('\n');
      } else if (error.error?.detail) {
        errorMessage = error.error.detail;
      }

      alert(errorMessage);
    }
  );
}

// ===============================
// CREATE MODAL - BRANCH
// ===============================

isAllCreateBranchesSelected(): boolean {
  return this.branch?.length === this.Branches.length && this.Branches.length > 0;
}

isSomeCreateBranchesSelected(): boolean {
  return (
    this.branch?.length > 0 &&
    this.branch?.length < this.Branches.length
  );
}

toggleAllCreateBranches(): void {
  if (this.isAllCreateBranchesSelected()) {
    this.branch = [];
  } else {
    this.branch = this.Branches.map(x => x.id);
  }
}


// ===============================
// CREATE MODAL - DEPARTMENT
// ===============================

isAllCreateDepartmentsSelected(): boolean {
  return this.department?.length === this.Departments.length &&
         this.Departments.length > 0;
}

isSomeCreateDepartmentsSelected(): boolean {
  return (
    this.department?.length > 0 &&
    this.department?.length < this.Departments.length
  );
}

toggleAllCreateDepartments(): void {
  if (this.isAllCreateDepartmentsSelected()) {
    this.department = [];
  } else {
    this.department = this.Departments.map(x => x.id);
  }
}


// ===============================
// CREATE MODAL - CATEGORY
// ===============================

isAllCreateCategoriesSelected(): boolean {
  return this.category?.length === this.Categories.length &&
         this.Categories.length > 0;
}

isSomeCreateCategoriesSelected(): boolean {
  return (
    this.category?.length > 0 &&
    this.category?.length < this.Categories.length
  );
}

toggleAllCreateCategories(): void {
  if (this.isAllCreateCategoriesSelected()) {
    this.category = [];
  } else {
    this.category = this.Categories.map(x => x.id);
  }
}


// ===============================
// CREATE MODAL - DESIGNATION
// ===============================

isAllCreateDesignationsSelected(): boolean {
  return this.designation?.length === this.Designations.length &&
         this.Designations.length > 0;
}

isSomeCreateDesignationsSelected(): boolean {
  return (
    this.designation?.length > 0 &&
    this.designation?.length < this.Designations.length
  );
}

toggleAllCreateDesignations(): void {
  if (this.isAllCreateDesignationsSelected()) {
    this.designation = [];
  } else {
    this.designation = this.Designations.map(x => x.id);
  }
}

isAllBranchesSelected(): boolean {
  return this.editAsset.branch?.length === this.Branches.length;
}

isSomeBranchesSelected(): boolean {
  return (
    this.editAsset.branch?.length > 0 &&
    this.editAsset.branch?.length < this.Branches.length
  );
}

toggleAllBranches(): void {
  if (this.isAllBranchesSelected()) {
    this.editAsset.branch = [];
  } else {
    this.editAsset.branch = this.Branches.map(x => x.id);
  }
}

isAllDepartmentsSelected(): boolean {
  return this.editAsset.department?.length === this.Departments.length;
}

isSomeDepartmentsSelected(): boolean {
  return (
    this.editAsset.department?.length > 0 &&
    this.editAsset.department?.length < this.Departments.length
  );
}

toggleAllDepartments(): void {
  if (this.isAllDepartmentsSelected()) {
    this.editAsset.department = [];
  } else {
    this.editAsset.department = this.Departments.map(x => x.id);
  }
}

isAllCategoriesSelected(): boolean {
  return this.editAsset.category?.length === this.Categories.length;
}

isSomeCategoriesSelected(): boolean {
  return (
    this.editAsset.category?.length > 0 &&
    this.editAsset.category?.length < this.Categories.length
  );
}

toggleAllCategories(): void {
  if (this.isAllCategoriesSelected()) {
    this.editAsset.category = [];
  } else {
    this.editAsset.category = this.Categories.map(x => x.id);
  }
}

isAllDesignationsSelected(): boolean {
  return this.editAsset.designation?.length === this.Designations.length;
}

isSomeDesignationsSelected(): boolean {
  return (
    this.editAsset.designation?.length > 0 &&
    this.editAsset.designation?.length < this.Designations.length
  );
}

toggleAllDesignations(): void {
  if (this.isAllDesignationsSelected()) {
    this.editAsset.designation = [];
  } else {
    this.editAsset.designation = this.Designations.map(x => x.id);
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

fetchEmployees(schema: string, branchIds: number[]): void {

  this.isLoading = true;

  this.employeeService.getovertimepolicyNew(schema, branchIds).subscribe({

    next: (data: any) => {

      this.overtimepol = Array.isArray(data) ? data : [];

      // Reset to first page whenever fresh data arrives
      this.currentPage = 1;

      // Apply search + pagination
      this.applyFilterAndPagination();

      this.isLoading = false;
    },

    error: (err) => {

      console.error('Fetch error:', err);

      this.overtimepol = [];
      this.filteredLoanTypes = [];

      this.currentPage = 1;
      this.totalPages = 1;

      this.isLoading = false;
    }

  });
}

  




    loadLoanapprover(): void {
  
      const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
    
      console.log('schemastore',selectedSchema )
      // Check if selectedSchema is available
      if (selectedSchema) {
        this.employeeService.getLoanapprover(selectedSchema).subscribe(
          (result: any) => {
            this.Approvers = result;
            console.log(' fetching Loantypes:');
    
          },
          (error) => {
            console.error('Error fetching Companies:', error);
          }
        );
      }
      }


      // non-ess-users usermaster services

      loadUsers(callback?: Function): void {
    
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
    this.userService.getApprover(selectedSchema).subscribe(
      (result: any) => {
        this.Users = result;
        console.log(' fetching Companies:');
            if (callback) callback();

      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
  }

     mapUsersNameToId() {

  if (!this.Users || !this.editAsset?.approver) return;

  const emp = this.Users.find(
    (e: any) => e.username === this.editAsset.approver
  );

  if (emp) {
    this.editAsset.approver = emp.id;  // convert to ID for dropdown
  }

  console.log("Mapped employee_id:", this.editAsset.approver);
}
    



      
      iscreateovertimepolicy: boolean = false;




      openPopus():void{
    zFormThenReload(OVERTIME_POLICY_FORM); return;   // v1.62.10 (item 175) new-design form (was the old pop-up)
        this.iscreateovertimepolicy = true;

                  this.branch = [];

  // ✅ Auto select first branch
  if (this.Branches && this.Branches.length > 0) {

    this.branch = [this.Branches[0].id];

        this.allSelectedBrach = false;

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

openEditModal(asset: any): void {
    zFormThenReload(OVERTIME_POLICY_FORM, { id: asset?.id }); return;   // v1.62.10 (item 175) new-design form

  this.editAsset = {
    ...asset,

    branch: this.Branches
      .filter(b => asset.branch?.includes(b.branch_name))
      .map(b => b.id),

    department: this.Departments
      .filter(d => asset.department?.includes(d.dept_name))
      .map(d => d.id),

    category: this.Categories
      .filter(c => asset.category?.includes(c.ctgry_title))
      .map(c => c.id),

    designation: this.Designations
      .filter(d => asset.designation?.includes(d.desgntn_job_title))
      .map(d => d.id)
  };

  console.log(this.editAsset);

  this.isEditModalOpen = true;
}

  closeEditModal(): void {
    this.isEditModalOpen = false;
    this.editAsset = {};
  }


  async deleteSelectedPayrollAprlvl() {
    const selectedEmployeeIds = this.overtimepol
      .filter(employee => employee.selected)
      .map(employee => employee.id);

    if (selectedEmployeeIds.length === 0) {
      alert('No States selected for deletion.');
      return;
    }

    if ((await zConfirm('Are you sure you want to delete the selected OverTime Policy ?'))) {

    let total = selectedEmployeeIds.length;
    let completed = 0;

      selectedEmployeeIds.forEach(categoryId => {
        this.employeeService.deleteOvertimepolicy(categoryId).subscribe(
          () => {
            console.log(' overtime policy deleted successfully:', categoryId);
            // Remove the deleted employee from the local list
            this.overtimepol = this.overtimepol.filter(employee => employee.id !== categoryId);

                      completed++;

            if (completed === total) {          
            alert(' Overtime policy deleted successfully');
            window.location.reload();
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

    this.employeeService.updatelovertimepolicy(this.editAsset.id, this.editAsset).subscribe(
      (response) => {
        alert(' OverTime Policy updated successfully!');
        this.closeEditModal();
        window.location.reload();
      },
(error) => {
  console.error('Error updating Policy:', error);

  let errorMsg = 'Update failed';

  const backendError = error?.error;

  if (backendError && typeof backendError === 'object') {
    // Convert the object into a readable string
    errorMsg = Object.keys(backendError)
      .map(key => `${key}: ${backendError[key].join(', ')}`)
      .join('\n');
  }

  alert(errorMsg);
}
    );
  }


            //  loadBranch(): void {
            
            //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
            
            //   console.log('schemastore',selectedSchema )
            //   // Check if selectedSchema is available
            //   if (selectedSchema) {
            //     this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
            //       (result: any) => {
            //         this.Branches = result;
            //         console.log(' fetching Companies:');
            
            //       },
            //       (error) => {
            //         console.error('Error fetching Companies:', error);
            //       }
            //     );
            //   }
            //   }

              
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
            this.Branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
          } else {
            this.Branches = result; // Fallback: show all if nothing is selected in sidebar
          }
          // Inside the subscribe block of loadDeparmentBranch
          if (this.Branches.length === 1) {
            this.branch = [this.Branches[0].id];  // multi-select needs an array (was a number -> mat-select error with one branch)
          }
  
          console.log('Filtered branches for selection:', this.Branches);
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching branches:', error);
        }
      );
    }
  }

                  loadDEpartments(callback?: Function): void {
              
                    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
                    const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

                    console.log('schemastore',selectedSchema )
                    // Check if selectedSchema is available
                    if (selectedSchema) {
                      this.DepartmentServiceService.getDepartmentsMasterNew(selectedSchema,savedIds ).subscribe(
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

                  loadDesignations(): void {
              
                      const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
                    
                      console.log('schemastore',selectedSchema )
                      // Check if selectedSchema is available
                      if (selectedSchema) {
                        this.employeeService.getDesignations(selectedSchema).subscribe(
                          (result: any) => {
                            this.Designations = result;
                            console.log(' fetching Companies:');
                    
                          },
                          (error) => {
                            console.error('Error fetching Companies:', error);
                          }
                        );
                      }
                      }


                    loadCAtegory(): void {
              
                      const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
                    
                      console.log('schemastore',selectedSchema )
                      // Check if selectedSchema is available
                      if (selectedSchema) {
                        this.categoryService.getcatogarys(selectedSchema).subscribe(
                          (result: any) => {
                            this.Categories = result;
                            console.log(' fetching Companies:');
                    
                          },
                          (error) => {
                            console.error('Error fetching Companies:', error);
                          }
                        );
                      }
                      }
            
          


                toggleAllSelection(): void {
                if (this.select) {
                  if (this.allSelectedbR) {
                    
                    this.select.options.forEach((item: MatOption) => item.select());
                  } else {
                    this.select.options.forEach((item: MatOption) => item.deselect());
                  }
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
          
                toggleAllSelectionBrach(): void {
                  if (this.selectBrach) {
                    if (this.allSelectedBrach) {
                      this.selectBrach.options.forEach((item: MatOption) => item.select());
                    } else {
                      this.selectBrach.options.forEach((item: MatOption) => item.deselect());
                    }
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
            
                
                toggleAllSelectionEmp(): void {
                  if (this.selectEmp) {
                    if (this.allSelectedEmp) {
                      this.selectEmp.options.forEach((item: MatOption) => item.select());
                    } else {
                      this.selectEmp.options.forEach((item: MatOption) => item.deselect());
                    }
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

 branchsearch: string = '';

filterBranches(): any[] {

  if (!this.branchsearch || this.branchsearch.trim() === '') {
    return this.Branches;
  }

  const search = this.branchsearch.toLowerCase().trim();

  return this.Branches.filter((branch: any) =>
    branch.branch_name.toLowerCase().includes(search)
  );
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

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedPayrollAprlvl();
  }
}
