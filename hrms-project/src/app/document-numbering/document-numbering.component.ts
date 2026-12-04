import { zFormThenReload } from '../shared-ui/z-forms';   // v1.62.10 (item 175)
import { DOC_NUMBERING_FORM } from '../shared-ui/z-forms-setup';   // v1.62.10 (item 175)
import { statusLabel } from '../shared-ui/status-label';   // v1.15.1
import { Component } from '@angular/core';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { CompanyRegistrationService } from '../company-registration.service';
import { HttpClient } from '@angular/common/http';
import { AuthenticationService } from '../login/authentication.service';
import { EmployeeService } from '../employee-master/employee.service';
import { UserMasterService } from '../user-master/user-master.service';
import { CatogaryService } from '../catogary-master/catogary.service';
import { SessionService } from '../login/session.service';
import { DesignationService } from '../designation-master/designation.service';
import { LeaveService } from '../leave-master/leave.service';
import { appOn, ZEO_FLAGS } from '../shared-ui/zeo-flags';   // v1.67.8 (fixes) item 5

import {combineLatest, Subscription, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';   // v1.67.6 (setup)
import { zToast } from '../shared-ui/z-toast';
import { i18nT } from '../shared-ui/i18n.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

@Component({
  selector: 'app-document-numbering',
  templateUrl: './document-numbering.component.html',
  styleUrl: './document-numbering.component.css'
})
export class DocumentNumberingComponent {
  // v1.15.1: the list shows the type name, not the stored code ("general_request")
  private typeNames: Record<string, string> = { general_request: 'General request', leave_request: 'Leave request', document_request: 'Document request',
    advance_salary_request: 'Advance salary request', air_ticket_request: 'Air ticket request', loan_request: 'Loan request', asset_request: 'Asset request',
    resignation_request: 'Resignation request', lateinearlyout_request: 'Late in / early out request', payroll_run: 'Payroll run',
    // v1.22.1: the other transaction screens
    expense_trip: 'Business trip', expense_report: 'Expense report', expense_advance: 'Expense advance',
    profile_change_request: 'Profile change request', letter_request: 'HR letter request', grievance: 'Grievance',
    asset_return: 'Asset return', asset_transfer: 'Asset transfer', asset_maintenance: 'Asset maintenance', asset_damage: 'Asset damage',
    asset_loss: 'Asset loss', asset_disposal: 'Asset disposal', manpower_requisition: 'Manpower requisition', job_offer: 'Job offer',
    attendance_correction: 'Attendance correction', employee_transfer: 'Employee transfer', exit_settlement: 'Final settlement',
    shift_request: 'Shift request' };
  /** v1.22.1: the document types offered on the form (same order as the list above) */
  docTypes = Object.entries(this.typeNames).map(([value, label]) => ({ value, label }));
  zLabel = (v: any): string => this.typeNames[String(v)] || statusLabel(v);
  // v1.67.6 (setup) item 4: the types of the active apps from the server (Projects, CRM, Property, Maintenance, Asset Management,
  // People, HSE besides HR / Payroll) and the series still missing
  missingCount = 0;
  async loadNumberingTypes(): Promise<void> {
    try {
      const sch = localStorage.getItem('selectedSchema') || '';
      const r: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/zeo-apps/api/numbering/?schema=${encodeURIComponent(sch)}`));
      for (const t of r.types || []) { this.typeNames[t.value] = t.company_wide ? `${t.app_title} · ${t.label} (${i18nT('company-wide')})` : t.label; }
      this.docTypes = (r.types || []).map((t: any) => ({ value: t.value, label: this.typeNames[t.value] }));
      this.missingCount = (r.missing || []).length;
    } catch { /* the built-in list stays */ }
  }
  // v1.106.13 "Restart numbering every financial year" (Accounting, Sales, Purchase, Inventory and the other apps): INV-2026-00001
  yearly: { on: boolean; example?: string; since?: string } | null = null;
  async loadYearly(): Promise<void> {
    try {
      const sch = localStorage.getItem('selectedSchema') || '';
      this.yearly = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/zeo-apps/api/numbering/yearly/?schema=${encodeURIComponent(sch)}`));
    } catch { this.yearly = null; }
  }
  async toggleYearly(on: boolean): Promise<void> {
    const ask = on
      ? 'Restart the numbers of Accounting, Sales, Purchase, Inventory and the other apps every financial year? New numbers will carry the year (e.g. INV-2026-00001) and follow the date of each document. Numbers already issued do not change – best switched on at the start of a financial year.'
      : 'Stop restarting the numbers every financial year? New numbers will run on without the year.';
    if (!(await zConfirm(ask))) { if (this.yearly) { this.yearly = { ...this.yearly }; } return; }
    try {
      const sch = localStorage.getItem('selectedSchema') || '';
      const r: any = await firstValueFrom(this.http.post(`${environment.apiBaseUrl}/zeo-apps/api/numbering/yearly/?schema=${encodeURIComponent(sch)}`, { on }));
      this.yearly = r;
      zToast(r.detail || 'Saved.');
    } catch (e) { zToast(httpErrorText(e), 'err'); await this.loadYearly(); }
  }
  async addMissing(): Promise<void> {
    if (!(await zConfirm(`Add the ${this.missingCount} missing numbering series of the active apps? Existing series are not changed; a new series continues after the last number the app gave.`))) { return; }
    try {
      const sch = localStorage.getItem('selectedSchema') || '';
      const r: any = await firstValueFrom(this.http.post(`${environment.apiBaseUrl}/zeo-apps/api/numbering/?schema=${encodeURIComponent(sch)}`, {}));
      zToast(r.detail || 'Added.');
      await this.loadNumberingTypes();
      if (sch) { this.fetchEmployees(sch, JSON.parse(localStorage.getItem('selectedBranchIds') || '[]')); }
    } catch (e) { zToast(httpErrorText(e), 'err'); }
  }


  
  private dataSubscription?: Subscription;


  prefix: any = '';
  suffix: any = '';
  // year: any = '';
  start_number: any = '';
  current_number: any = '';
  end_number: any = '';
  branch_id: any = '';
  category: any = '';
  user: any = '';
  type:any = '';
  leave_type:any = '';

  total_length: any = '';
  start_date:any = '';
  end_date:any = '';

  automatic_numbering:  boolean = false;

  branches:any []=[];
  Users:any []=[];
  Categories:any []=[];

  docsNumbers:any []=[];

  LeaveTypes:any []=[];


  registerButtonClicked = false;

  
  schemas: string[] = []; // Array to store schema names

  
  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any[] = [];
  username: any;

  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;


  // Variable to hold the selected document for editing
selectedDoc: any = {};
isDocumentnumbereditModalOpen: boolean = false;
  
  constructor(private DepartmentServiceService: DepartmentServiceService ,
    private companyRegistrationService: CompanyRegistrationService, 
    private http: HttpClient,
    private authService: AuthenticationService,
    private categoryService: CatogaryService,
    private userService: UserMasterService,
    private employeeService: EmployeeService,
    private sessionService: SessionService,
    private DesignationService: DesignationService,
    private leaveService: LeaveService,



    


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

});



  // this.loadDeparmentBranch();
  this.loadNumberingTypes();   // v1.67.6 (setup) item 4
  this.loadYearly();           // v1.106.13
  this.loadCAtegory();
  this.loadUsers();
  // this.loaddocNumers();
  this.loadLeaveTypes();


  this.userId = this.sessionService.getUserId();

  
  if (this.userId !== null) {
    this.authService.getUserData(this.userId).subscribe(
      async (userData: any) => {
        this.userDetails = userData; // Store user details in userDetails property
        this.user = this.userId; // Automatically set the owner to logged-in user ID
     
  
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
  
                 
                  this.hasAddPermission = this.checkGroupPermission('add_documentnumbering', groupPermissions);
                  console.log('Has add permission:', this.hasAddPermission);
                  
                  this.hasEditPermission = this.checkGroupPermission('change_documentnumbering', groupPermissions);
                  console.log('Has edit permission:', this.hasEditPermission);
    
                 this.hasDeletePermission = this.checkGroupPermission('delete_documentnumbering', groupPermissions);
                 console.log('Has delete permission:', this.hasDeletePermission);
    
  
                  this.hasViewPermission = this.checkGroupPermission('view_documentnumbering', groupPermissions);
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

    this.authService.getUserSchema(this.userId).subscribe(
      (userData: any) => {
        this.userDetailss = userData; // Store user schemas in userDetailss

        this.schemas = userData.map((schema: any) => schema.schema_name);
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
  

  // loadDeparmentBranch(callback?: Function): void {
    
  //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
  //   console.log('schemastore',selectedSchema )
  //   // Check if selectedSchema is available
  //   if (selectedSchema) {
  //     this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
  //       (result: any) => {
  //         this.branches = result;
  //         console.log(' fetching Companies:');
  //            if (callback) callback();
  
  //       },
  //       (error) => {
  //         console.error('Error fetching Companies:', error);
  //       }
  //     );
  //   }
  //   }

    // loadDeparmentBranch(callback?: Function): void {
    //   const selectedSchema = this.authService.getSelectedSchema();
      
    //   if (selectedSchema) {
    //     this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
    //       (result: any[]) => {
    //         // 1. Get the sidebar selected IDs from localStorage
    //         const sidebarSelectedIds: number[] = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
    
    //         // 2. Filter the API result to only include branches selected in the sidebar
    //         // If sidebar is empty, you might want to show all, or show none. 
    //         // Usually, we show only the selected ones:
    //         if (sidebarSelectedIds.length > 0) {
    //           this.branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
    //         } else {
    //           this.branches = result; // Fallback: show all if nothing is selected in sidebar
    //         }
    //         // Inside the subscribe block of loadDeparmentBranch
    //         if (this.branches.length === 1) {
    //           this.branches = this.branches[0].id;
    //         }
    
    //         console.log('Filtered branches for selection:', this.branches);
    //         if (callback) callback();
    //       },
    //       (error) => {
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
              this.branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
            } else {
              this.branches = result; // Fallback: show all if nothing is selected in sidebar
            }
            // Inside the subscribe block of loadDeparmentBranch
            if (this.branches.length === 1) {
              // this.branch_id = this.branches[0].id;
              this.branch_id = String(this.branches[0].id);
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
    
//   mapBranchNameToId() {
    
//   if (!this.branches || !this.editAsset?.branch_id) return;

//   const bra = this.branches.find(
//     (b: any) => b.branch_name === this.editAsset.branch_id
//   );

//   if (bra) {
//     this.editAsset.branch_id = bra.id;  // convert to ID for dropdown
//   }

//   console.log("Mapped employee_id:", this.editAsset.branch_id);
// }


mapBranchesNameToId() {
  if (!this.branches || !this.editAsset?.branch_id) return;

  // If already number → keep it
  if (typeof this.editAsset.branch_id === 'number') return;

  // If string (branch name) → convert to ID
  if (typeof this.editAsset.branch_id === 'string') {
    const found = this.branches.find(
      b => b.branch_name === this.editAsset.branch_id
    );
    this.editAsset.branch_id = found ? found.id : null;
  }

  console.log("Mapped branch ID:", this.editAsset.branch_id);
}
    

     

        loadUsers(): void {
    
          const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
        
          console.log('schemastore',selectedSchema )
          // Check if selectedSchema is available
          if (selectedSchema) {
            this.userService.getSChemaUsers(selectedSchema).subscribe(
              (result: any) => {
                this.Users = result;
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
  



            registerGeneralreq(): void {
              this.registerButtonClicked = true;
              
              // Convert the date string to an integer year.
              // const yearInt = this.year ? new Date(this.year).getFullYear() : null;
              
              const companyData = {
                prefix: this.prefix,
                suffix: this.suffix,
                // year: yearInt, // now a number, e.g. 2025
                current_number: this.current_number,
                branch_id: this.branch_id,
                user: this.user,
                total_length: this.total_length,
                start_date: this.start_date,
                end_date: this.end_date,
                automatic_numbering: this.automatic_numbering,
                type: this.type,
                // leave_type: this.leave_type,
              };
            
              this.employeeService.registerDocNum(companyData).subscribe(
                (response) => {
                  console.log('Registration successful', response);
                  alert('Document number has been Added');
                  window.location.reload();
                },
    
(error) => {
  console.error('Error Adding Document Numbering:', error);

  let errorMsg = 'Adding failed';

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
            





          // loaddocNumers(): void { 
          //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
        
          //   console.log('schemastore',selectedSchema )
          //   // Check if selectedSchema is available
          //   if (selectedSchema) {
          //   this.employeeService.getAllDocnumbers(selectedSchema).subscribe(
          //     (result: any) => {
          //       console.log(result); // Log the API response
          //       this.docsNumbers = result; // Assuming the data is directly in the result without a 'data' property
          //     },
          //     (error) => {
          //       console.error('Error fetching states:', error);
          //     }
          //   );
          //   }
          // }

          isLoading: boolean = false;

          fetchEmployees(schema: string, branchIds: number[]): void {
            this.isLoading = true;
            this.employeeService.getAllDocnumbersNew(schema, branchIds).subscribe({
              next: (data: any) => {
                // Filter active employees
                this.docsNumbers = data;
        
                this.isLoading = false;
              },
              error: (err) => {
                console.error('Fetch error:', err);
                this.isLoading = false;
              }
            });
          }
        

          appWait = 0;   // v1.67.8 (fixes)
          loadLeaveTypes(): void {
    
            const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
          
            console.log('schemastore',selectedSchema )
            // Check if selectedSchema is available
            // v1.67.8 (fixes) item 5: leave types are HR's – not asked without HR (was 409); waits for the company's app list (≤ 6 s)
            if (selectedSchema && ZEO_FLAGS.apps === null && (this.appWait = (this.appWait || 0) + 1) <= 20) { setTimeout(() => this.loadLeaveTypes(), 300); return; }
            if (selectedSchema && appOn('hrms')) {
              this.leaveService.getLeaveType(selectedSchema).subscribe(
                (result: any) => {
                  this.LeaveTypes = result;
                  console.log(' fetching LeaveTypes:');
          
                },
                (error) => {
                  console.error('Error fetching LeaveTypes:', error);
                }
              );
            }
            }
        


            openEditDocModal(doc: any): void {
              // Clone the document (to avoid modifying the original before saving)
              this.selectedDoc = { ...doc };
              this.isDocumentnumbereditModalOpen = true;
            }
            
            closeEditDocModal(): void {
              this.isDocumentnumbereditModalOpen = false;
            }
            
            // Method to update the document number via API
            updateDocumentNumber(): void {
              // Optionally convert the date input to a year integer if needed:
              // Example: this.selectedDoc.year = new Date(this.selectedDoc.year).getFullYear();
              
              this.employeeService.updateDocNum(this.selectedDoc.id, this.selectedDoc).subscribe(
                (response) => {
                  console.log('Document updated successfully', response);
                  alert('Document number updated successfully.');
                  // Optionally, refresh your list or reload the page
                  this.closeEditDocModal();
                   // combineLatest waits for both Schema and Branches to have a value
       this.dataSubscription = combineLatest([
        this.employeeService.selectedSchema$,
        this.employeeService.selectedBranches$
      ]).subscribe(([schema, branchIds]) => {
        if (schema) {
          this.fetchEmployees(schema, branchIds);  
          

        }
      });

                  // this.loaddocNumers(); // re-fetch the list if needed
                  
                },
                (error) => {
                  console.error('Error updating document number', error);
                  const errorMessage = error.error?.error || 'Error updating document number.';
                  alert(errorMessage);
                }
              );
            }
        



            
  iscreateLoanApp: boolean = false;




  // openPopus():void{
  //   this.iscreateLoanApp = true;

  //                 // reset branch
  // this.branch_id = [];

  // // ✅ Auto select first branch
  // if (this.branches && this.branches.length > 0) {

  //   this.branch_id = [this.branches[0].id];

    

  // }

  // }


  openPopus(): void {
    zFormThenReload(DOC_NUMBERING_FORM); return;   // v1.62.10 (item 175) new-design form (was the old pop-up)
    this.iscreateLoanApp = true;
  
    // reset branch
    this.branch_id = '';
  
    // ✅ Auto select first branch
    if (this.branches && this.branches.length > 0) {
      // this.branch_id = this.branches[0].id;   // scalar, not [this.branches[0].id]
      this.branch_id = String(this.branches[0].id);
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
this.docsNumbers.forEach(employee => employee.selected = this.allSelecteds);

}

onCheckboxChange(employee:number) {
// No need to implement any logic here if you just want to change the style.
// You can add any additional logic if needed.
}



isEditModalOpen: boolean = false;
editAsset: any = {}; // holds the asset being edited

openEditModal(asset: any): void {
    zFormThenReload(DOC_NUMBERING_FORM, { id: asset?.id }); return;   // v1.62.10 (item 175) new-design form
this.editAsset = { ...asset }; // copy asset data
this.isEditModalOpen = true;

this.mapBranchesNameToId();
}

closeEditModal(): void {
this.isEditModalOpen = false;
this.editAsset = {};
}


async deleteSelectedDocNum() { 
const selectedEmployeeIds = this.docsNumbers
.filter(employee => employee.selected)
.map(employee => employee.id);

if (selectedEmployeeIds.length === 0) {
alert('No Document Numbering selected for deletion.');
return;
}

if ((await zConfirm('Are you sure you want to delete the selected Document Numbering ?'))) {

    let total = selectedEmployeeIds.length;
    let completed = 0;

selectedEmployeeIds.forEach(categoryId => {
  this.employeeService.deleteDocumentNumber(categoryId).subscribe(
    () => {
      console.log(' Document Numbering deleted successfully:', categoryId);
      // Remove the deleted employee from the local list
      this.docsNumbers = this.docsNumbers.filter(employee => employee.id !== categoryId);
      completed++;
      if (completed === total) {
      alert(' Document Numbering deleted successfully');
      window.location.reload();
      }

    },
    (error) => {
      console.error('Error deleting Document Numbering:', error);
      alert('Error deleting Document Numbering: ' + error.statusText);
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

this.employeeService.updateDocumentNumber(this.editAsset.id, this.editAsset).subscribe(
(response) => {
  alert(' Document Numbering  updated successfully!');
  this.closeEditModal();
  window.location.reload();
},
(error) => {
  console.error('Error updating Document Numbering:', error);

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

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedDocNum();
  }
}
