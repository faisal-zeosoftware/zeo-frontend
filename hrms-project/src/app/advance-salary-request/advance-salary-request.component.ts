import { inject as lnInject } from '@angular/core';
import { Router as LnRouter } from '@angular/router';
import { LnUiService } from '../loan-ui/ln-ui.service';   // v1.62.0 talent-ops
import { Component, ViewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthenticationService } from '../login/authentication.service';
import { SessionService } from '../login/session.service';
import { LeaveService } from '../leave-master/leave.service';
import { DesignationService } from '../designation-master/designation.service';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { EmployeeService } from '../employee-master/employee.service';
import { environment } from '../../environments/environment';
import { DepartmentServiceService } from '../department-master/department-service.service';

import {combineLatest, Subscription } from 'rxjs';
import { openZForm } from '../shared-ui/z-form.component';   // v1.62.10 (item 166)
import { advanceRequestForm, pauseForm, resumeForm } from '../shared-ui/z-request-forms';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
@Component({
  selector: 'app-advance-salary-request',
  templateUrl: './advance-salary-request.component.html',
  styleUrls: ['./advance-salary-request.component.css', '../loan-ui/ln.css']   // v1.62.0 talent-ops
})
export class AdvanceSalaryRequestComponent {
  // v1.62.0 talent-ops: the register reads /payroll-plus/api/loan-desk/requests/?kind=advance; the forms stay as they were
  ln = lnInject(LnUiService);
  private lnRouter = lnInject(LnRouter);
  lnRows: any[] = [];
  lnSum: any = {};
  lnLoading = true;
  lnMsg = '';
  lnTab = 'all';
  lnBranches: number[] = [];
  lnTabs = [{ k: 'all', label: 'All' }, { k: 'in_approval', label: 'In approval' }, { k: 'running', label: 'Approved' },
            { k: 'closed', label: 'Deducted' }, { k: 'rejected', label: 'Rejected' }];
  private lnIn(r: any, k: string): boolean {
    if (k === 'all') { return true; }
    if (k === 'running') { return ['approved', 'paused'].includes(r.stage); }
    if (k === 'closed') { return r.stage === 'deducted'; }
    if (k === 'rejected') { return r.stage === 'rejected' || r.stage === 'cancelled'; }
    return r.stage === k;
  }
  get lnShown(): any[] {
    const q = (this.searchQuery || '').toLowerCase().trim();
    return this.lnRows.filter(r => this.lnIn(r, this.lnTab) && (!q || [r.number, r.employee, r.code, r.note, r.branch].join(' ').toLowerCase().includes(q)));
  }
  lnCount(k: string): number { return this.lnRows.filter(r => this.lnIn(r, k)).length; }
  async lnLoad(): Promise<void> {
    try { const r: any = await this.ln.get('requests', { kind: 'advance', branch_id: this.lnBranches }); this.lnRows = r.rows || []; this.lnSum = r.summary || {}; this.lnMsg = ''; }
    catch (e) { this.lnMsg = this.ln.err(e, this.ln.t('The advance salary requests could not be loaded.')); }
    this.lnLoading = false;
  }
  lnGo(url: string): void { this.lnRouter.navigate([url]); }
  lnAct(what: string, r: any): void {
    const row = (this.DocRequest || []).find((x: any) => x.id === r.id) || { id: r.id };
    if (what === 'pause') { this.openPauseModal(row); } else if (what === 'resume') { this.openResumeModal(row); } else { this.openEditModal(row); }
  }
  async lnDelete(r: any): Promise<void> {
    if (await this.ln.remove('advance-salary-request', r.id, this.ln.t('advance salary request {0} of {1}', [r.number, r.employee]))) { await this.lnLoad(); }
  }

  

  private dataSubscription?: Subscription;
  
        private apiUrl = `${environment.apiBaseUrl}`;

  allSelected=false;

     branch: any = '';

     branches:any []=[];

   automaticNumbering: boolean = false;




   document_number: number | string | null = null;
  reason:any='' ;
  total:any='' ;

  remarks:any='' ;
  requested_amount: any = '';
  employee: any = '';
  created_by: any = '';

  rejection_reason:any='';

  pause_start_date:any='';

  resume_date:any='';

  pause_reason:any='';


  is_compensatory: boolean = false;

  registerButtonClicked: boolean = false;



  LeaveapprovalLevels: any[] = [];

  Employee: any[] = [];

  DocRequest: any[] = [];

  Users: any[] = [];
  DocType: any[] = [];

  filteredEmployees: any[] = [];


hasAddPermission: boolean = false;
hasDeletePermission: boolean = false;
hasViewPermission: boolean =false;
hasEditPermission: boolean = false;

userId: number | null | undefined;
userDetails: any;
userDetailss: any;
schemas: string[] = []; // Array to store schema names

  constructor(
    private http: HttpClient,
    private authService: AuthenticationService,
    private sessionService: SessionService,
    private leaveService:LeaveService,
    private DesignationService: DesignationService,
    private employeeService: EmployeeService,
    private DepartmentServiceService: DepartmentServiceService 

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
    this.loadEmp(); 
 
  });



      const selectedSchema = this.authService.getSelectedSchema();
      if (selectedSchema) {

     
      this.LoadUsers(selectedSchema);
      this.LoadLeaveApprovalLevel(selectedSchema);

      this.LoadDocType(selectedSchema);
      // this.LoadEmployee(selectedSchema);
      // this.LoadDocRequest(selectedSchema);
      // this.loadDeparmentBranch();

      
      }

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

               
                this.hasAddPermission = this.checkGroupPermission('add_advancesalaryrequest', groupPermissions);
                console.log('Has add permission:', this.hasAddPermission);
                
                this.hasEditPermission = this.checkGroupPermission('change_advancesalaryrequest', groupPermissions);
                console.log('Has edit permission:', this.hasEditPermission);
  
               this.hasDeletePermission = this.checkGroupPermission('delete_advancesalaryrequest', groupPermissions);
               console.log('Has delete permission:', this.hasDeletePermission);
  

                this.hasViewPermission = this.checkGroupPermission('view_advancesalaryrequest', groupPermissions);
                console.log('Has view permission:', this.hasViewPermission);


              } else {
                console.debug('No permission groups for this user.');   // v1.17.0 (audit M12): normal for an employee, not an error
              }
            } else {
              console.error('Permissions data is not an array or is empty.', permissionsData);
            }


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

    // this.fetchingApprovals();


    this.authService.getUserSchema(this.userId).subscribe(
        (userData: any) => {
            this.userDetailss = userData;
            this.schemas = userData.map((schema: any) => schema.schema_name);
            console.log('scehmas-de',userData)
        },
        (error) => {
            console.error('Failed to fetch user schemas:', error);
        }
    );
} else {
    console.error('User ID is null.');
}

      
   
    }


    
// checkViewPermission(permissions: any[]): boolean {
//   const requiredPermission = 'add_leaveapprovallevels' ||'change_leaveapprovallevels' 
//   ||'delete_leaveapprovallevels' ||'view_leaveapprovallevels';
  
  
//   // Check user permissions
//   if (permissions.some(permission => permission.codename === requiredPermission)) {
//     return true;
//   }
  
//   // Check group permissions (if applicable)
//   // Replace `// TODO: Implement group permission check`
//   // with your logic to retrieve and check group permissions
//   // (consider using a separate service or approach)
//   return false; // Replace with actual group permission check
//   }
  
  
  
  
  checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
  return groupPermissions.some(permission => permission.codename === codeName);
  }


    selectedEmployee: number | null = null;


onBranchChange(event: any): void {

  const selectedBranchId = event.target.value;
  const selectedSchema = localStorage.getItem('selectedSchema');

  this.branch = selectedBranchId;

   /* ------------------ FILTER EMPLOYEES ------------------ */
  if (!selectedBranchId) {
    this.filteredEmployees = this.Employee;
    this.employee = '';
  } else {

    const selectedBranch = this.branches.find(
      b => Number(b.id) === Number(selectedBranchId)
    );

    if (selectedBranch) {
      this.filteredEmployees = this.Employee.filter(emp =>
        emp.emp_branch_id == selectedBranch.id ||
        emp.emp_branch_id == selectedBranch.branch_name
      );
    } else {
      this.filteredEmployees = [];
    }

    this.employee = '';
  }


  /* ------------------ DOCUMENT NUMBERING ------------------ */

  if (!selectedBranchId || !selectedSchema) {
    this.automaticNumbering = false;
    this.document_number = '';
    return;
  }

  const type = 'advance_salary_request';

  const apiUrl =
    `${this.apiUrl}/organisation/api/document-numbering/?branch_id=${selectedBranchId}&type=${type}&schema=${selectedSchema}`;

  this.http.get<any>(apiUrl).subscribe({

    next: (response) => {

      console.log('Document numbering response:', response);

      // FIX HERE
      let data: any = null;

      if (Array.isArray(response)) {

        data = response.find(
          (item: any) =>
            item.type === 'advance_salary_request'
        );

      } else if (typeof response === 'object') {

        // Handle object with numeric keys
        const values = Object.values(response);

        data = values.find(
          (item: any) =>
            item.type === 'advance_salary_request'
        );
      }

      console.log('Matched numbering data:', data);

      if (data) {

        this.automaticNumbering = !!data.automatic_numbering;

        if (this.automaticNumbering) {

          // AUTO MODE
          this.document_number = '';

        } else {

          // MANUAL MODE
          this.document_number = '';
        }

      } else {

        this.automaticNumbering = false;
        this.document_number = '';
      }
    },

    error: (err) => {

      console.error('Document numbering error:', err);

      this.automaticNumbering = false;
      this.document_number = '';
    }
  });
}





  
 
  
  

    LoadLeaveApprovalLevel(selectedSchema: string) {
      this.leaveService.getDocReqApprovalLevel(selectedSchema).subscribe(
        (data: any) => {
          this.LeaveapprovalLevels = data;
        
          console.log('employee:', this.LeaveapprovalLevels);
        },
        (error: any) => {
          console.error('Error fetching categories:', error);
        }
      );
    }
  
 
  
    LoadUsers(selectedSchema: string) {
      this.leaveService.getUsers(selectedSchema).subscribe(
        (data: any) => {
          this.Users = data;
        
          console.log('employee:', this.Users);
        },
        (error: any) => {
          console.error('Error fetching categories:', error);
        }
      );
    }

    
    // LoadEmployee(selectedSchema: string) {
    //   this.leaveService.getemployeesMaster(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.Employee = data;
        
    //       console.log('employee:', this.Employee);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching Employee:', error);
    //     }
    //   );
    // }
loadEmp(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

  if (selectedSchema) {
    this.employeeService.getemployeesMasterNew(selectedSchema, savedIds).subscribe(
      (data: any) => {
        this.Employee = data;
        this.filteredEmployees = data; // ✅ IMPORTANT

        if (callback) callback();
      },
      (error) => {
        console.error('Error fetching Employees:', error);
      }
    );
  }
}
    
  
  

    LoadDocType(selectedSchema: string) {
      this.leaveService.getDocType(selectedSchema).subscribe(
        (data: any) => {
          this.DocType = data;
        
          console.log('DocType:', this.DocType);
        },
        (error: any) => {
          console.error('Error fetching DocType:', error);
        }
      );
    }
  


    
    // LoadDocRequest(selectedSchema: string) {
    //   this.leaveService.getAdvSalaryRequest(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.DocRequest = data;
        
    //       console.log('DocRequest:', this.DocRequest);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching DocType:', error);
    //     }
    //   );
    // }
  

    isLoading: boolean = false;

    fetchEmployees(schema: string, branchIds: number[]): void {
      this.lnBranches = branchIds || []; this.lnLoad();   // v1.62.0 talent-ops
      this.isLoading = true;
      this.leaveService.getAdvSalaryRequestNew(schema, branchIds).subscribe({

    next: (data: any) => {
      this.DocRequest = data;
      this.isLoading = false;
      this.currentPage = 1;        // ← reset to page 1
      this.updatePagination();      // ← apply pagination
    },
        error: (err) => {
          console.error('Fetch error:', err);
          this.isLoading = false;
        }
      });
    }
  



    SetLeaveApprovaLevel(): void {
      this.registerButtonClicked = true;
      // if (!this.name || !this.code || !this.valid_to) {
      //   return;
      // }
    
      const formData = new FormData();
     formData.append('document_number', this.document_number?.toString() || '');
      formData.append('reason', this.reason);
      formData.append('branch', this.branch);


  
  
      formData.append('remarks', this.remarks);
    
      formData.append('requested_amount', this.requested_amount);
      formData.append('employee', this.employee);
      formData.append('created_by', this.created_by);

     
  
        this.isLoading = true;
    
    
      this.leaveService.CreateAdvSalaryRequest(formData).subscribe(
        (response) => {
           this.isLoading = false;
          console.log('Registration successful', response);
  
  
          alert('Advanced salary Request  has been Sent');
  
          window.location.reload();
        },  
    (error) => {
       this.isLoading = false;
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








    isPauseModalOpen: boolean = false;
    isResumeModalOpen: boolean = false;

    iscreateLoanApp: boolean = false;




  // v1.62.10 (item 166): New / Edit / Pause / Resume open the shared form (same endpoints and fields as the old pop-ups); the list reloads after a save
  async zOpen(cfg: any, record?: any): Promise<void> {
    if (await openZForm(cfg, record)) {
      await this.lnLoad();
      const sch = this.authService.getSelectedSchema();
      if (sch) { this.fetchEmployees(sch, JSON.parse(localStorage.getItem('selectedBranchIds') || '[]')); }
    }
  }
  private zNo(row: any): string { return row?.document_number || (this.lnRows || []).find((x: any) => x.id === row?.id)?.number || ''; }

    openPopus():void{
      this.zOpen(advanceRequestForm()); return;   // v1.62.10 (item 166)
      this.iscreateLoanApp = true;
      this.document_number = null;
      this.automaticNumbering = false;
      this.branch = ''; 

              // Auto select first branch
  if (this.branches && this.branches.length > 0) {
    this.branch = this.branches[0].id;

    // Trigger employee filtering + document numbering
    this.onBranchChange({
      target: { value: this.branch }
    });
  } else {
    this.branch = '';
  }

    }
  
    closeapplicationModal():void{
      this.iscreateLoanApp = false;

    }

selectedLoanId: number | null = null;



openPauseModal(loan: any): void {
  this.zOpen(pauseForm('advance', loan.id, this.zNo(loan))); return;   // v1.62.10 (item 166)
this.selectedLoanId = loan.id;
this.pause_start_date = '';
this.pause_reason = '';
this.isPauseModalOpen = true;
}
closePauseModal(): void {
this.isPauseModalOpen = false;
}



openResumeModal(loan: any): void {
  this.zOpen(resumeForm('advance', loan.id, this.zNo(loan))); return;   // v1.62.10 (item 166)
this.selectedLoanId = loan.id;
this.resume_date = '';
this.isResumeModalOpen = true;
}

closeResumeModal(): void {
this.isResumeModalOpen = false;
}



// -------------------- Submit Pause --------------------

submitPauseLoan(): void {
if (!this.selectedLoanId) {
  alert('Loan ID is missing!');
  return;
}

const pauseData = {
  pause_start_date: this.pause_start_date,
  pause_reason: this.pause_reason,
  resume_date: null // resume date is not set during pause
};

this.leaveService.pauseAdvsalaryApplication(this.selectedLoanId, pauseData).subscribe(
  (response) => {
    alert('Advance salary request application paused successfully!');
    this.closePauseModal();
    // this.loadLoanApplications();
    window.location.reload();
  },
  (error) => {
    console.error('Pause failed:', error);
    alert('Failed to pause the Advance salary request application.');
  }
);
}

// -------------------- Submit Resume --------------------

submitResumeLoan(): void {
if (!this.selectedLoanId) {
  alert('Loan ID is missing!');
  return;
}

const resumeData = {
  resume_date: this.resume_date,
  pause_start_date: null, // clear pause date when resuming
  pause_reason: null
};

this.leaveService.resumeAdvsalaryApplication(this.selectedLoanId, resumeData).subscribe(
  (response) => {
    alert('Advance salary request application resumed successfully!');
    this.closeResumeModal();
    // this.loadLoanApplications();
    window.location.reload();

  },
  (error) => {
    console.error('Resume failed:', error);
    alert('Failed to resume the Advance salary request application.');
  }
);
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
this.DocRequest.forEach(employee => employee.selected = this.allSelecteds);

}

onCheckboxChange(employee: number) {
// No need to implement any logic here if you just want to change the style.
// You can add any additional logic if needed.
}


mapEmployeeNameToId() {

  if (!this.Employee || !this.editAsset.employee) return;

  const emp = this.Employee.find(
    (e: any) =>
      e.emp_code === this.editAsset.employee ||
      e.emp_first_name === this.editAsset.employee
  );

  if (emp) {
    this.editAsset.employee = emp.id;
  }

}


isEditModalOpen: boolean = false;
editAsset: any = {}; // holds the asset being edited

openEditModal(asset: any): void {
  this.zOpen(advanceRequestForm(), { id: asset.id }); return;   // v1.62.10 (item 166)

  this.editAsset = { ...asset };

  this.mapBranchesNameToId();
  this.mapEmployeeNameToId();


  this.isEditModalOpen = true;
}

closeEditModal(): void {
this.isEditModalOpen = false;
this.editAsset = {};
}


async deleteSelectedAssetType() {
const selectedEmployeeIds = this.DocRequest
.filter(employee => employee.selected)
.map(employee => employee.id);

if (selectedEmployeeIds.length === 0) {
alert('No States selected for deletion.');
return;
}

if ((await zConfirm('Are you sure you want to delete the selected  Advance Salary Request ?'))) {
      let total = selectedEmployeeIds.length;
    let completed = 0;
selectedEmployeeIds.forEach(categoryId => {
  this.employeeService.deletepayrolladvSalary(categoryId).subscribe(
    () => {
      console.log(' Advance Salary Request  deleted successfully:', categoryId);
      // Remove the deleted employee from the local list
      this.DocRequest = this.DocRequest.filter(employee => employee.id !== categoryId);
      completed++;
       if (completed === total) {
      alert(' Advance Salary Request  deleted successfully');
      window.location.reload();
       }

    },
    (error) => {
      console.error('Error deleting  Advance Salary Request :', error);
        alert('Error deleting  Advance Salary Request : ' + error.statusText);

    }
  );
});
}
}


updateAssetType(): void {
const selectedSchema = localStorage.getItem('selectedSchema');
if (!selectedSchema || !this.editAsset.id) {
alert('Missing schema or asset ID');
return;
}

this.employeeService.updatepayrolladvSalary(this.editAsset.id, this.editAsset).subscribe(
(response) => {
  alert(' Advance Salary Request  updated successfully!');
  this.closeEditModal();
  window.location.reload();
},
(error) => {
  console.error('Error updating advance salary request:', error);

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
            if (this.branches.length === 1) {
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

    
  mapBranchesNameToId() {
  if (!this.branches || !this.editAsset?.branch) return;

  const Bran = this.branches.find(
    (b: any) => b.branch_name === this.editAsset.branch
  );

  if (Bran) {
    this.editAsset.branch = Bran.id;  // convert to ID for dropdown
  }

  console.log("Mapped employee_id:", this.editAsset.branch);
}

// Search Employee
  employeeSearch: string = '';

  searchFilteredEmployees(): any[] {
    if (!this.employeeSearch || this.employeeSearch.trim() === '') {
      return this.filteredEmployees;
    }

    const search = this.employeeSearch.toLowerCase().trim();

    return this.filteredEmployees.filter((emp: any) =>
      (emp.emp_code && emp.emp_code.toLowerCase().includes(search)) ||
      (emp.emp_first_name && emp.emp_first_name.toLowerCase().includes(search)) ||
      (emp.emp_last_name && emp.emp_last_name.toLowerCase().includes(search))
    );
  }

    searchQuery: string = '';
//   get filteredDocRequest(): any[] {
//   if (!this.searchQuery || this.searchQuery.trim() === '') {
//     return this.DocRequest;
//   }

//   const search = this.searchQuery.toLowerCase().trim();

//   return this.DocRequest.filter((docs: any) =>
//     String(docs.document_number ?? '').toLowerCase().includes(search) ||
//     String(docs.branch ?? '').toLowerCase().includes(search) ||
//     String(docs.requested_amount ?? '').toLowerCase().includes(search) ||
//     String(docs.remarks ?? '').toLowerCase().includes(search) ||
//     String(docs.reason ?? '').toLowerCase().includes(search) ||
//     String(docs.status ?? '').toLowerCase().includes(search) ||
//     String(docs.employee ?? '').toLowerCase().includes(search)
//   );
// }



// ==================== PAGINATION ====================
currentPage: number = 1;
itemsPerPage: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
pagedLeaveRequests: any[] = [];

/** Filtered list based on search (replaces old getter) */
get filteredDocRequest(): any[] {
  if (!this.searchQuery || this.searchQuery.trim() === '') {
    return this.DocRequest;
  }

  const search = this.searchQuery.toLowerCase().trim();

  return this.DocRequest.filter((docs: any) =>
    String(docs.document_number ?? '').toLowerCase().includes(search) ||
    String(docs.branch ?? '').toLowerCase().includes(search) ||
    String(docs.requested_amount ?? '').toLowerCase().includes(search) ||
    String(docs.remarks ?? '').toLowerCase().includes(search) ||
    String(docs.reason ?? '').toLowerCase().includes(search) ||
    String(docs.status ?? '').toLowerCase().includes(search) ||
    String(docs.employee ?? '').toLowerCase().includes(search)
  );
}

get totalPages(): number {
  return Math.ceil(this.filteredDocRequest.length / this.itemsPerPage);
}


updatePagination(): void {
  const startIndex = (this.currentPage - 1) * this.itemsPerPage;
  const endIndex = startIndex + this.itemsPerPage;
  this.pagedLeaveRequests = this.filteredDocRequest.slice(startIndex, endIndex);
}

nextPage(): void {
  if (this.currentPage < this.totalPages) {
    this.currentPage++;
    this.updatePagination();
  }
}

previousPage(): void {
  if (this.currentPage > 1) {
    this.currentPage--;
    this.updatePagination();
  }
}

goToPage(page: number): void {
  this.currentPage = page;
  this.updatePagination();
}

// Reset to page 1 when search changes
onSearchChange(): void {
  this.currentPage = 1;
  this.updatePagination();
}
// ====================================================


}
