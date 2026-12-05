import { HttpClient } from '@angular/common/http';
import { Component, ViewChild } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { EmployeeService } from '../employee-master/employee.service';
import { UserMasterService } from '../user-master/user-master.service';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { DesignationService } from '../designation-master/designation.service';
import { SessionService } from '../login/session.service';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { LeaveService } from '../leave-master/leave.service';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window


/** v1.37.1: the server's reason, readable (it used to be swallowed – the user saw nothing happen). */
function apiErrorText(error: any): string {
  const d = error?.error;
  if (!d) { return error?.message || error?.statusText || 'Request failed'; }
  if (typeof d === 'string') { return d.slice(0, 300); }
  if (d.detail) { return String(d.detail); }
  return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');
}

@Component({
  selector: 'app-approval-level',
  templateUrl: './approval-level.component.html',
  styleUrl: './approval-level.component.css'
})
export class ApprovalLevelComponent {

  
  @ViewChild('select') select: MatSelect | undefined;
  // @ViewChild('approverSelect') approverSelect: any;

  allSelected=false;

  Branches: any[] = []; // Array to store schema names



  level: any = '';
  role: any = '';
  approver: any = '';
  request_type: any = '';
  branch: any = '';
  approval_type: any = '';

 
  Users:any []=[];
  RequestType:any []=[];
  ApprovalLEvel:any []=[];


    isLoading: boolean = false;


  registerButtonClicked = false;
  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any;

hasAddPermission: boolean = false;
hasDeletePermission: boolean = false;
hasViewPermission: boolean =false;
hasEditPermission: boolean = false;

schemas: string[] = []; // Array to store schema names

// Search
searchQuery: string = '';

// Pagination
currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
totalPages: number = 1;

// Filtered + paginated list used by the table
filteredApprovalLEvel: any[] = [];

onSearchChange(): void {
  this.currentPage = 1;
  this.applyFilterAndPagination();
}

applyFilterAndPagination(): void {
  let filtered = [...this.ApprovalLEvel];

  // ----- SEARCH -----
  if (this.searchQuery && this.searchQuery.trim()) {
    const q = this.searchQuery.toLowerCase().trim();

    filtered = filtered.filter(item => {
      // Approval type
      const typeMatch =
        (item.approval_type && item.approval_type.toLowerCase().includes(q)) ||
        (item.approval_type === 'no_approval' && 'no approval'.includes(q)) ||
        (item.approval_type === 'reporting_manager' && 'reporting manager'.includes(q)) ||
        (item.approval_type === 'multi_approval' && 'multi approval'.includes(q));

      // Request type
      const requestTypeMatch =
        (item.request_type && item.request_type.toString().toLowerCase().includes(q));

      // Branch names (array)
      const branchMatch = Array.isArray(item.branch)
        ? item.branch.some((b: any) =>
            (b || '').toString().toLowerCase().includes(q)
          )
        : (item.branch || '').toString().toLowerCase().includes(q);

      // Levels (approver / level number)
      const levelsMatch = Array.isArray(item.levels)
        ? item.levels.some((lvl: any) =>
            (lvl.approver || '').toString().toLowerCase().includes(q) ||
            (lvl.role || '').toString().toLowerCase().includes(q) ||
            (lvl.level != null && lvl.level.toString().includes(q))
          )
        : false;

      return typeMatch || requestTypeMatch || branchMatch || levelsMatch;
    });
  }

  // ----- PAGINATION -----
  this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));

  if (this.currentPage > this.totalPages) {
    this.currentPage = this.totalPages;
  }

  const start = (this.currentPage - 1) * this.pageSize;
  const end = start + this.pageSize;

  this.filteredApprovalLEvel = filtered.slice(start, end);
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
    private http: HttpClient,
    private authService: AuthenticationService,
    private employeeService: EmployeeService,
    private userService: UserMasterService,
    private DepartmentServiceService: DepartmentServiceService,
    private DesignationService: DesignationService,
    private sessionService: SessionService,
    private leaveService:LeaveService,



    


) {}

ngOnInit(): void {

  const selectedSchema = this.authService.getSelectedSchema();

  this.loadUsers();
  this.loadRequestType();
  this.loadApprovalLevelGen();
  // this.LoadBranch();

    // Listen for sidebar changes so the dropdown updates instantly
    this.employeeService.selectedBranches$.subscribe(ids => {
      this.loadDeparmentBranch(); 
    });

  this.userId = this.sessionService.getUserId();
  if (this.userId !== null) {
    this.authService.getUserData(this.userId).subscribe(
      async (userData: any) => {
        this.userDetails = userData; // Store user details in userDetails property
        // this.username = this.userDetails.username;
     
  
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
  
                 
                  this.hasAddPermission = this.checkGroupPermission('add_approvallevel', groupPermissions);
                  console.log('Has add permission:', this.hasAddPermission);
                  
                  this.hasEditPermission = this.checkGroupPermission('change_approvallevel', groupPermissions);
                  console.log('Has edit permission:', this.hasEditPermission);
    
                 this.hasDeletePermission = this.checkGroupPermission('delete_approvallevel', groupPermissions);
                 console.log('Has delete permission:', this.hasDeletePermission);
    
  
                  this.hasViewPermission = this.checkGroupPermission('view_approvallevel', groupPermissions);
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


  
  checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
  return groupPermissions.some(permission => permission.codename === codeName);
  }
  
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

mapApproverNameToId() {
  if (!this.Users || !this.editAsset?.levels) return;

  this.editAsset.levels = this.editAsset.levels.map((lvl: any) => {

    // already ID → keep
    if (typeof lvl.approver === 'number') return lvl;

    // username → convert to ID
    const found = this.Users.find(
      (u: any) => u.username === lvl.approver
    );

    return {
      ...lvl,
      approver: found ? found.id : null
    };
  });

  console.log('Mapped Approvers:', this.editAsset.levels);
}

  loadRequestType(callback?: Function): void {
    
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.DepartmentServiceService.getReqType(selectedSchema).subscribe(
        (result: any) => {
          this.RequestType = result;
          console.log(' fetching Companies:');
           if (callback) callback();
  
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
    }


   mapReqTypeNameToId() {
  if (!this.RequestType || !this.editAsset?.request_type) return;

  const req = this.RequestType.find(
    (r: any) => r.name === this.editAsset.request_type
  );

  if (req) {
    this.editAsset.request_type = req.id;  // convert to ID for dropdown
  }

  console.log("Mapped employee_id:", this.editAsset.request_type);
}


  
      
loadApprovalLevelGen(): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    this.isLoading = true;
    this.DepartmentServiceService.getApprovalLEvelGen(selectedSchema).subscribe(
      (result: any) => {
        this.ApprovalLEvel = result || [];
        this.currentPage = 1;
        this.applyFilterAndPagination();   // ← important
        this.isLoading = false;
      },
      (error) => {
        console.error('Error fetching Approval Levels:', error);
        this.isLoading = false;
      }
    );
  }
}


    


    levels: any[] = [
  {
    level: '',
    role: '',
    approver: '',
    escalate_to: '',
    escalate_after_days: 0,
    escalate_after_hours: 0,
    escalate_after_minutes: 0
  }
];

addLevel() {
  this.levels.push({
    level: '',
    role: '',
    approver: '',
    escalate_to: '',
    escalate_after_days: 0,
    escalate_after_hours: 0,
    escalate_after_minutes: 0
  });
}

removeLevel(index: number) {
  this.levels.splice(index, 1);
}


// registerApproveLevel(): void {
//   this.registerButtonClicked = true;

//   const companyData = {
//     level: this.level,
//     role: this.role,
//     approver: this.approver,
//     request_type: this.request_type,
//     approval_type: this.approval_type,
//     branch: this.branch,
//     // Add other form field values to the companyData object
//   };

//   this.employeeService.registerApproveLevel(companyData).subscribe(
//     (response) => {
//       console.log('Registration successful', response);
//       alert('Approval Level has been assigned successfully!');
//       window.location.reload();
//     },
//     (error) => {
//       console.error('Approval level assignment failed:', error);

//       let errorMessage = 'Something went wrong.';

//       // ✅ Handle backend validation or field-level errors
//       if (error.error && typeof error.error === 'object') {
//         const messages: string[] = [];

//         for (const [key, value] of Object.entries(error.error)) {
//           if (Array.isArray(value)) {
//             messages.push(`${key}: ${value.join(', ')}`);
//           } else if (typeof value === 'string') {
//             messages.push(`${key}: ${value}`);
//           } else {
//             messages.push(`${key}: ${JSON.stringify(value)}`);
//           }
//         }

//         if (messages.length > 0) {
//           errorMessage = messages.join('\n');
//         }
//       } else if (error.error?.detail) {
//         // Handles backend messages like { "detail": "Invalid data" }
//         errorMessage = error.error.detail;
//       }

//       alert(`Registration failed!\n\n${errorMessage}`);
//     }
//   );
// }


registerApproveLevel(): void {
  this.registerButtonClicked = true;

  // v1.40.1: validate before calling the API (the empty level row of "No approval" used to be sent as approver 0 -> 'Invalid pk "0"')
  const branches: number[] = Array.isArray(this.branch) ? this.branch : (this.branch ? [Number(this.branch)] : []);
  if (!this.request_type || !branches.length || !this.approval_type) {
    alert('Please fill in request type, branch and approval type.');
    return;
  }
  if (this.approval_type === 'multi_approval') {
    const missing = this.levels.findIndex(l => !l.approver || Number(l.approver) === 0);
    if (!this.levels.length) { alert('Add at least one approval level.'); return; }
    if (missing >= 0) { alert(`Level ${missing + 1}: choose an approver.`); return; }
  }

  // ✅ Ensure level numbering
  const formattedLevels = this.levels.map((lvl, index) => ({
    ...lvl,
    level: index + 1,
    approver: lvl.approver ? Number(lvl.approver) : null,
    escalate_to: lvl.escalate_to ? Number(lvl.escalate_to) : null
  }));

  const companyData: any = {
    request_type: Number(this.request_type),
    branch: branches,
    approval_type: this.approval_type,
  };
  if (this.approval_type === 'multi_approval') {
    companyData.levels = formattedLevels;   // v1.40.1: "No approval" / "Reporting manager" get their fixed level from the server
  }

  this.employeeService.registerApproveLevel(companyData).subscribe(
    (response) => {
      alert('Approval Level has been assigned successfully!');
      window.location.reload();
    },
    (error) => {
      alert('The approval level could not be saved.\n\n' + apiErrorText(error));
      console.error(error);
    }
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


    
// LoadBranch(callback?: Function) {
//   const selectedSchema = this.authService.getSelectedSchema();

//   if (selectedSchema) {
//     this.leaveService.getBranches(selectedSchema).subscribe(
//       (data: any) => {
//         this.Branches = data;

//         if (callback) callback();
//       },
//       (error: any) => {
//         console.error('Error fetching branches:', error);
//       }
//     );
//   }
// }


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
          this.branch = this.Branches[0].id;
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


mapBranchesNameToId() {
  if (!this.Branches || !this.editAsset?.branch) return;

  // Case A: backend returns single ID
  if (typeof this.editAsset.branch === 'number') {
    this.editAsset.branch = [this.editAsset.branch];
    return;
  }

  // Case B: backend returns single NAME
  if (typeof this.editAsset.branch === 'string') {
    const found = this.Branches.find(b => b.branch_name === this.editAsset.branch);
    this.editAsset.branch = found ? [found.id] : [];
    return;
  }

  // Case C: backend returns an array of names
  if (Array.isArray(this.editAsset.branch)) {
    this.editAsset.branch = this.Branches
      .filter(b => this.editAsset.branch.includes(b.branch_name))
      .map(b => b.id);
  }

  console.log("Mapped branch IDs:", this.editAsset.branch);
}





         

iscreateLoanApp: boolean = false;




openPopus():void{
  this.iscreateLoanApp = true;

                      this.branch = [];

  // ✅ Auto select first branch
  if (this.Branches && this.Branches.length > 0) {

    this.branch = [this.Branches[0].id];

  }

}

closeapplicationModal():void{
  this.iscreateLoanApp = false;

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
this.ApprovalLEvel.forEach(employee => employee.selected = this.allSelecteds);

}

onCheckboxChange(employee:number) {
// No need to implement any logic here if you just want to change the style.
// You can add any additional logic if needed.
}



isEditModalOpen: boolean = false;
editAsset: any = {}; // holds the asset being edited

openEditModal(asset: any): void {
  this.editAsset = JSON.parse(JSON.stringify(asset));
  this.isEditModalOpen = true;

  this.loadUsers(() => {
    this.mapApproverNameToId();   // 🔥 IMPORTANT
  });

  this.loadDeparmentBranch(() => {
    this.mapBranchesNameToId();
  });

  this.loadRequestType(() => {
    this.mapReqTypeNameToId();
  });

  if (!this.editAsset.levels || this.editAsset.levels.length === 0) {
    this.editAsset.levels = [
      { level: 1, role: '', approver: null }
    ];
  }
}

addEditLevel() {
  this.editAsset.levels.push({
    level: this.editAsset.levels.length + 1,
    role: '',
    approver: null
  });
}

removeEditLevel(index: number) {
  this.editAsset.levels.splice(index, 1);
}

closeEditModal(): void {
this.isEditModalOpen = false;
this.editAsset = {};
}


async deleteSelectedAssetType() { 
  const selectedEmployeeIds = this.ApprovalLEvel
    .filter(employee => employee.selected)
    .map(employee => employee.id);

  if (selectedEmployeeIds.length === 0) {
    alert('No approval level selected for deletion.');
    return;
  }

  if ((await zConfirm('Are you sure you want to delete the selected  Approval Level?'))) {
    selectedEmployeeIds.forEach(categoryId => {
      this.employeeService.deleteGenreqApprovalLevel(categoryId).subscribe(
        () => {
          console.log(' type deleted successfully:', categoryId);
          // Remove the deleted employee from the local list
          this.ApprovalLEvel = this.ApprovalLEvel.filter(employee => employee.id !== categoryId);
          alert(' Approval Level deleted successfully');
          window.location.reload();

        },
        (error) => {
          console.error('Error deleting General Request:', error);
          alert(error)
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

  const payload: any = {
    ...this.editAsset,
    request_type: Number(this.editAsset.request_type),
    branch: this.editAsset.branch,
  };
  // v1.40.1: levels only for multi approval, approver as id (never 0 / '')
  if (this.editAsset.approval_type === 'multi_approval') {
    const missing = (this.editAsset.levels || []).findIndex((l: any) => !l.approver || Number(l.approver) === 0);
    if (!(this.editAsset.levels || []).length) { alert('Add at least one approval level.'); return; }
    if (missing >= 0) { alert(`Level ${missing + 1}: choose an approver.`); return; }
    payload.levels = this.editAsset.levels.map((l: any, i: number) => ({ ...l, level: i + 1, approver: Number(l.approver), escalate_to: l.escalate_to ? Number(l.escalate_to) : null }));
  } else {
    delete payload.levels;
  }

  this.employeeService.updateGenreqApprovalLevel(this.editAsset.id, payload).subscribe(
    () => {
      alert('Approval Level updated successfully!');
      this.closeEditModal();
      this.loadApprovalLevelGen();
      window.location.reload();
    },
    (error) => {
      console.error(error);
      alert('The approval level could not be updated.\n\n' + apiErrorText(error));   // v1.40.1: show the server's reason
    }
  );
}

// allApproverSelected = false;
// approverSearch = '';

// filteredApprovers() {

//   if (!this.approverSearch) {
//     return this.Users;
//   }

//   return this.Users.filter((user: any) =>
//     user.username.toLowerCase().includes(this.approverSearch.toLowerCase())
//   );

// }

// toggleAllApproverSelection(): void {

//   if (this.approverSelect) {

//     if (this.allApproverSelected) {
//       this.approverSelect.options.forEach((item: any) => item.select());
//     } 
//     else {
//       this.approverSelect.options.forEach((item: any) => item.deselect());
//     }

//   }

// }


  branchSearch: string = '';
  
  filterEmployees() {

  if (!this.branchSearch) {
    return this.Branches;
  }

  return this.Branches.filter((deparmentsec: any) =>
    deparmentsec.branch_name.toLowerCase().includes(this.branchSearch.toLowerCase())
  );

}
  
filteredBranches() {

  if (!this.branchSearch) {
    return this.Branches;
  }

  return this.Branches.filter((branch: any) =>
    branch.branch_name
      .toLowerCase()
      .includes(this.branchSearch.toLowerCase())
  );

}
  
    

}
