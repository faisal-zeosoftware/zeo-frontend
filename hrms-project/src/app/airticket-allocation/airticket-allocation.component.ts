import { inject as atInject } from '@angular/core';   // v1.62.0 air ticket
import { Router as AtRouter, ActivatedRoute as AtRoute } from '@angular/router';
import { AtUiService } from '../air-ticket-ui/at-ui.service';
import { HttpClient } from '@angular/common/http';
import { Component, AfterViewInit, ElementRef } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { EmployeeService } from '../employee-master/employee.service';
import { UserMasterService } from '../user-master/user-master.service';
import { SessionService } from '../login/session.service';
import { DesignationService } from '../designation-master/designation.service';
import { environment } from '../../environments/environment';
import {  HttpErrorResponse } from '@angular/common/http';
import { CountryService } from '../country.service';

import {combineLatest, Subscription } from 'rxjs';
import { openZForm } from '../shared-ui/z-form.component';   // v1.62.10 (item 166)
import { airTicketAllocationForm } from '../shared-ui/z-request-forms';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
@Component({
  selector: 'app-airticket-allocation',
  templateUrl: './airticket-allocation.component.html',
  styleUrls: ['./airticket-allocation.component.css', '../air-ticket-ui/at.css']   // v1.62.0 air ticket
})
export class AirticketAllocationComponent {
  // v1.62.0 air ticket: readable rows and the summary from /payroll-plus/api/air-tickets/allocations/; row actions open this screen's own form
  at = atInject(AtUiService);
  atRows: any[] = [];
  atSum: any = null;
  atLoading = true;
  atMsg = '';
  async atLoad(branchIds: number[] = []): Promise<void> {
    try { const r: any = await this.at.get('allocations', { branch_id: branchIds }); this.atRows = r.rows || []; this.atSum = r.summary; this.atMsg = ''; }
    catch (e) { this.atMsg = this.at.err(e, this.at.t('The allocations could not be loaded.')); }
    this.atLoading = false;
  }
  atEdit(id: number): void {
    const row = (this.Allocations || []).find((x: any) => x.id === id);
    this.openEditModal(row || { id });   // v1.62.10 (item 166): also before the old list has loaded
  }
  /** v1.62.0 air ticket: deletes the allocation itself (the old "Delete selected" called the policy endpoint with the allocation id) */
  /** v1.73.2: pending allocations get Approve / Reject (an allocation must be approved before the employee can request the ticket) */
  async atDecide(a: any, action: 'approve' | 'reject'): Promise<void> {
    if (await this.at.decideAllocation(a.id, action, `${a.employee} – ${a.policy}`)) { await this.atLoad(); }
  }
  async atDelete(a: any): Promise<void> {
    if (await this.at.remove('allocation', a.id, `${a.employee} – ${a.policy}`)) { this.Allocations = (this.Allocations || []).filter((x: any) => x.id !== a.id); await this.atLoad(); }
  }



  
   

  private dataSubscription?: Subscription;

  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;

  
  employee: any = '';
  policy: any = '';
  amount: any = '';
  remaining_amount: any = '';
  expiry_date: any = '';

  allocated_by: any = '';


  is_active:  boolean = false;



  Users:any []=[];
  Policies:any []=[];
  Allocations:any []=[];







  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any[] = [];
  username: any;

  schemas: string[] = []; // Array to store schema names




  registerButtonClicked = false;

  // Search
searchQuery: string = '';

// Pagination
currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
totalPages: number = 1;

// Filtered + paginated list used by the table
filteredAllocations: any[] = [];

onSearchChange(): void {
  this.currentPage = 1;
  this.applyFilterAndPagination();
}

applyFilterAndPagination(): void {
  let filtered = [...this.Allocations];

  // ----- SEARCH -----
  if (this.searchQuery && this.searchQuery.trim()) {
    const q = this.searchQuery.toLowerCase().trim();

    filtered = filtered.filter(item => {
      const activeText = item.is_active ? 'active true' : 'inactive false';

      return (
        (item.employee && item.employee.toString().toLowerCase().includes(q)) ||
        (item.policy && item.policy.toString().toLowerCase().includes(q)) ||
        (item.amount != null && item.amount.toString().includes(q)) ||
        (item.remaining_amount != null && item.remaining_amount.toString().includes(q)) ||
        (item.expiry_date && item.expiry_date.toString().toLowerCase().includes(q)) ||
        (item.status && item.status.toString().toLowerCase().includes(q)) ||
        activeText.includes(q)
      );
    });
  }

  // ----- PAGINATION -----
  this.totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));

  if (this.currentPage > this.totalPages) {
    this.currentPage = this.totalPages;
  }

  const start = (this.currentPage - 1) * this.pageSize;
  const end = start + this.pageSize;

  this.filteredAllocations = filtered.slice(start, end);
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
    private el: ElementRef,
    private sessionService: SessionService,
    private DesignationService: DesignationService,
    private countryService:CountryService,


    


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
    this.loadLAssetType();

    this.loadEmployee();


  });
 
  this.loadUsers();


  this.userId = this.sessionService.getUserId();
  
  if (this.userId !== null) {
    this.authService.getUserData(this.userId).subscribe(
      async (userData: any) => {
        this.userDetails = userData; // Store user details in userDetails property
        // this.created_by = this.userId; // Automatically set the owner to logged-in user ID
  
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
  
                 
                  this.hasAddPermission = this.checkGroupPermission('add_airticketallocation', groupPermissions);
                  console.log('Has add permission:', this.hasAddPermission);
                  
                  this.hasEditPermission = this.checkGroupPermission('change_airticketallocation', groupPermissions);
                  console.log('Has edit permission:', this.hasEditPermission);
    
                 this.hasDeletePermission = this.checkGroupPermission('delete_airticketallocation', groupPermissions);
                 console.log('Has delete permission:', this.hasDeletePermission);
    
  
                  this.hasViewPermission = this.checkGroupPermission('view_airticketallocation', groupPermissions);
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


// checkViewPermission(permissions: any[]): boolean {
//   const requiredPermission = 'add_requesttype' ||'change_requesttype' ||'delete_requesttype' ||'view_requesttype';
  
  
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



          CreateAirticketAllocation(): void {
            this.registerButtonClicked = true;
            const companyData = {
              employee: this.employee,
            
              policy:this.policy,
              amount:this.amount,
              remaining_amount:this.remaining_amount,
              expiry_date:this.expiry_date,
              is_active:this.is_active,

              allocated_by:this.allocated_by,


              // Add other form field values to the companyData object
            };
          

        
            this.employeeService.registerAirTicketAllocation(companyData).subscribe(
              (response) => {
                console.log('Registration successful', response);
                    alert('airticket  has been allocated ');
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




      
          loadLAssetType(callback?: Function): void {
    
            const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
            const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
            console.log('schemastore',selectedSchema )
            // Check if selectedSchema is available
            if (selectedSchema) {
              this.employeeService.getairticketpolicyNew(selectedSchema,savedIds).subscribe(
                (result: any) => {
                  this.Policies = result;
                  console.log(' fetching Loantypes:');
                   if (callback) callback();
          
                },
                (error) => {
                  console.error('Error fetching Companies:', error);
                }
              );
            }
            }

 mappolicyNameToId() {

  if (!this.Policies || !this.editAsset?.policy) return;

  const emp = this.Policies.find(
    (e: any) => e.name === this.editAsset.policy
  );

  if (emp) {
    this.editAsset.policy = emp.id;  // convert to ID for dropdown
  }

  console.log("Mapped employee_id:", this.editAsset.policy);
}

        


            // loadAllocations(): void {
    
            //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
            
            //   console.log('schemastore',selectedSchema )
            //   // Check if selectedSchema is available
            //   if (selectedSchema) {
            //     this.employeeService.getairticketAllocations(selectedSchema).subscribe(
            //       (result: any) => {
            //         this.Allocations = result;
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
  this.atLoad(branchIds);   // v1.62.0 air ticket
  this.isLoading = true;
  this.employeeService.getairticketAllocationsNew(schema, branchIds).subscribe({
    next: (data: any) => {
      this.Allocations = data || [];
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



              Employee:any[]=[];


              loadEmployee(callback?: Function): void {
    

                const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

                const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
              
                console.log('schemastore',selectedSchema )
                // Check if selectedSchema is available
                if (selectedSchema) {
                  this.employeeService.getemployeesMasterNew(selectedSchema ,savedIds).subscribe(
                    (result: any) => {
                      this.Employee = result;
                      console.log(' fetching Loantypes:');
                      if (callback) callback();
              
                    },
                    (error) => {
                      console.error('Error fetching Companies:', error);
                    }
                  );
                }
                }

  mapEmployeeNameToId() {

  if (!this.Employee || !this.editAsset?.employee) return;

  const emp = this.Employee.find(
    (e: any) => e.emp_code === this.editAsset.employee
  );

  if (emp) {
    this.editAsset.employee = emp.id;  // convert to ID for dropdown
  }

  console.log("Mapped employee_id:", this.editAsset.employee);
}


               iscreateLoanApp: boolean = false;




  // v1.62.10 (item 166): New / Edit open the shared form (same endpoint and fields as the old pop-ups); the list reloads after a save
  async zOpen(record?: any): Promise<void> {
    if (await openZForm(airTicketAllocationForm(), record)) {
      const ids = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
      await this.atLoad(ids);
      const sch = this.authService.getSelectedSchema();
      if (sch) { this.fetchEmployees(sch, ids); }
    }
  }

      openPopus():void{
        this.zOpen(); return;   // v1.62.10 (item 166)
        this.iscreateLoanApp = true;

      }
    
      closeapplicationModal():void{
        this.iscreateLoanApp = false;

      }




      openEditPopuss(categoryId: number):void{
        
      }
  
  
      showEditBtn: boolean = false;
  
      EditShowButtons() {
        this.showEditBtn = !this.showEditBtn;
      }
  
  
      Delete: boolean = false;
      allSelected: boolean = false;
  
    toggleCheckboxes() {
      this.Delete = !this.Delete;
    }
  
    toggleSelectAllEmployees() {
        this.allSelected = !this.allSelected;
    this.Policies.forEach(employee => employee.selected = this.allSelected);

    }
  
    onCheckboxChange(employee:number) {
      // No need to implement any logic here if you just want to change the style.
      // You can add any additional logic if needed.
    }



    isEditModalOpen: boolean = false;
editAsset: any = {}; // holds the asset being edited

openEditModal(asset: any): void {
  this.zOpen({ id: asset.id }); return;   // v1.62.10 (item 166)
  this.editAsset = { ...asset }; // copy asset data
  this.isEditModalOpen = true;

  this.mapEmployeeNameToId();
  this.mappolicyNameToId();
}

closeEditModal(): void {
  this.isEditModalOpen = false;
  this.editAsset = {};
}


updateAssetType(): void {
  const selectedSchema = localStorage.getItem('selectedSchema');
  if (!selectedSchema || !this.editAsset.id) {
    alert('Missing schema or asset ID');
    return;
  }

  this.employeeService.updateAirAllocation(this.editAsset.id, this.editAsset).subscribe(
    (response) => {
      alert('Airticket updated successfully!');
      this.closeEditModal();
      this.loadLAssetType(); // reload updated list
      window.location.reload();
    },
(error) => {
  console.error('Error updating AirTicket Allocation:', error);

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


async deleteSelectedAirTicketAllocation() { 
  const selectedEmployeeIds = this.Policies
    .filter(employee => employee.selected)
    .map(employee => employee.id);

  if (selectedEmployeeIds.length === 0) {
    alert('No AirTicket Allocation type selected for deletion.');
    return;
  }

  if ((await zConfirm('Are you sure you want to delete the selected AirTicket Allocation  ?'))) {

        let total = selectedEmployeeIds.length;
        let completed = 0;

    selectedEmployeeIds.forEach(categoryId => {
      this.employeeService.deleteAirPolicy(categoryId).subscribe(
        () => {
          console.log('AirTicket  deleted successfully:', categoryId);
          // Remove the deleted employee from the local list
          this.Policies = this.Policies.filter(employee => employee.id !== categoryId);

             completed++;

          if (completed === total) {   
          alert(' AirTicket Allocation deleted successfully');
          window.location.reload();
          }

        },
        (error) => {
          console.error('Error deleting AirTicket Allocation:', error);
           alert('Error deleting AirTicket Allocation: ' + error.statusText);
        }
      );
    });
  }
}


  employeeSearch: string = ''; 

    filterEmployees(): any[] {
    if (!this.employeeSearch || this.employeeSearch.trim() === '') {
      return this.Employee;
    }

    const search = this.employeeSearch.toLowerCase().trim();

    return this.Employee.filter((emp: any) =>
      (emp.emp_code && emp.emp_code.toLowerCase().includes(search)) ||
      (emp.emp_first_name && emp.emp_first_name.toLowerCase().includes(search)) ||
      (emp.emp_last_name && emp.emp_last_name.toLowerCase().includes(search))
    );
  }




}
