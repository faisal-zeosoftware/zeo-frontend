import { HttpClient } from '@angular/common/http';
import { Component, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { EmployeeService } from '../employee-master/employee.service';
import { UserMasterService } from '../user-master/user-master.service';
import { SessionService } from '../login/session.service';
import { DesignationService } from '../designation-master/designation.service';
import { environment } from '../../environments/environment';
import {  HttpErrorResponse } from '@angular/common/http';
import { CountryService } from '../country.service';
import { MatOption } from '@angular/material/core';
import { MatSelect } from '@angular/material/select';

import {combineLatest, Subscription } from 'rxjs';
import { statusLabel } from '../shared-ui/status-label';   // v1.15.1
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

@Component({
  selector: 'app-project-timesheet',
  templateUrl: './project-timesheet.component.html',
  styleUrl: './project-timesheet.component.css'
})
export class ProjectTimesheetComponent {
  statusLabel = statusLabel;   // v1.15.1: readable status ("In progress", not "In_progress")




  private dataSubscription?: Subscription;
  
  
  @ViewChild('select') select: MatSelect | undefined;
  @ViewChild('selectMng') selectMng: MatSelect | undefined;

  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local

   

  allSelectedEmp=false;
  allSelectedMng=false;


  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;

  
  date: any = '';

  description: any = '';
  time_spent: any = '';



  project: any = '';
  task: any = '';
  employee: any = '';


  status: any = '';


  selectedFile: File | null = null;


  Users:any []=[];
  LoanTypes:any []=[];

  Employees:any []=[];

  Stages:any []=[];
  Tasks:any []=[];
  Projects:any []=[];
  Timesheets:any []=[];


  customFieldHeaders: { custom_field_id: number, custom_field_name: string }[] = [];



  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any[] = [];
  username: any;

  schemas: string[] = []; // Array to store schema names

  use_common_workflow:  boolean = false;



  registerButtonClicked = false;


  custom_fieldsFam :any[] = [];

  // Search
searchQuery: string = '';

// Pagination
currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
totalPages: number = 1;

// Filtered + paginated list used by the table
filteredTimesheets: any[] = [];

onSearchChange(): void {
  this.currentPage = 1;
  this.applyFilterAndPagination();
}

applyFilterAndPagination(): void {
  let filtered = [...this.Timesheets];

  // ----- SEARCH -----
  if (this.searchQuery && this.searchQuery.trim()) {
    const q = this.searchQuery.toLowerCase().trim();

    filtered = filtered.filter(item => {
      return (
        (item.date && item.date.toString().toLowerCase().includes(q)) ||
        (item.time_spent && item.time_spent.toString().toLowerCase().includes(q)) ||
        (item.status && item.status.toString().toLowerCase().includes(q)) ||
        (item.description && item.description.toString().toLowerCase().includes(q)) ||
        (item.project && item.project.toString().toLowerCase().includes(q)) ||
        (item.task && item.task.toString().toLowerCase().includes(q)) ||
        (item.employee && item.employee.toString().toLowerCase().includes(q))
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

  this.filteredTimesheets = filtered.slice(start, end);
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
      this.loadLTasks();
this.loadProject();
this.loadEmp();
  
  
    });
    

  this.loadUsers();
  this.loadStages();
  // this.loadProjectsTask();

  this.loadCountries();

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
  
                 
                  this.hasAddPermission = this.checkGroupPermission('add_timesheet', groupPermissions);
                  console.log('Has add permission:', this.hasAddPermission);
                  
                  this.hasEditPermission = this.checkGroupPermission('change_timesheet', groupPermissions);
                  console.log('Has edit permission:', this.hasEditPermission);
    
                 this.hasDeletePermission = this.checkGroupPermission('delete_timesheet', groupPermissions);
                 console.log('Has delete permission:', this.hasDeletePermission);
    
  
                  this.hasViewPermission = this.checkGroupPermission('view_timesheet', groupPermissions);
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
  

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  toggleAllSelectionEmp(): void {
    if (this.select) {
      if (this.allSelectedEmp) {
        this.select.options.forEach((item: MatOption) => item.select());
      } else {
        this.select.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }


  
  toggleAllSelectionMng(): void {
    if (this.selectMng) {
      if (this.allSelectedMng) {
        this.selectMng.options.forEach((item: MatOption) => item.select());
      } else {
        this.selectMng.options.forEach((item: MatOption) => item.deselect());
      }
    }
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


          CreateProject(): void {
            this.registerButtonClicked = true;
          
          
            const formData = new FormData();
          
            formData.append('date', this.date);
            formData.append('status', this.status);
            formData.append('time_spent', this.time_spent);
            formData.append('description', this.description);
            formData.append('project', this.project);
            formData.append('task', this.task);
            formData.append('employee', this.employee);

        
            // Add file
          
            this.employeeService.registerProjectTimesheet(formData).subscribe(
              (response) => {
                console.log('Registration successful', response);
                alert('Project Timesheet has been Created.');
                window.location.reload();
              },
              (error) => {
                console.error('Add failed', error);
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
          

          // loadTimesheet(): void {
    
          //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
          
          //   console.log('schemastore',selectedSchema )
          //   // Check if selectedSchema is available
          //   if (selectedSchema) {
          //     this.employeeService.getProjectsTimesheet(selectedSchema).subscribe(
          //       (result: any) => {
          //         this.Timesheets = result;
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
  this.employeeService.getProjectTimesheetNew(schema, branchIds).subscribe({
    next: (data: any) => {
      this.Timesheets = data || [];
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
        

          // loadLTasks(): void {
     
          //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
          
          //   console.log('schemastore',selectedSchema )
          //   // Check if selectedSchema is available
          //   if (selectedSchema) {
          //     this.employeeService.getProjectsTask(selectedSchema).subscribe(
          //       (result: any) => {
          //         this.Tasks = result;
          //         console.log(' fetching Loantypes:');
          
          //       },
          //       (error) => {
          //         console.error('Error fetching Companies:', error);
          //       }
          //     );
          //   }
          //   }
        

          loadLTasks(callback?: Function): void {
              const selectedSchema = this.authService.getSelectedSchema();
              const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
            
            
              if (selectedSchema) {
                this.employeeService.getProjectTaskNew(selectedSchema, savedIds).subscribe(
                  (result: any) => {
                    this.Tasks = result;
                    
                    if (callback) callback();
                  },
                  (error) => {
                    console.error('Error fetching Companies:', error);
                  }
                );
              }
              }
        
      
          // loadLAssetType(): void {
    
          //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
          
          //   console.log('schemastore',selectedSchema )
          //   // Check if selectedSchema is available
          //   if (selectedSchema) {
          //     this.employeeService.getemployeesMaster(selectedSchema).subscribe(
          //       (result: any) => {
          //         this.Employees = result;
          //         console.log(' fetching Loantypes:');
          
          //       },
          //       (error) => {
          //         console.error('Error fetching Companies:', error);
          //       }
          //     );
          //   }
          //   }

            loadEmp(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.employeeService.getemployeesMasterNew(selectedSchema, savedIds).subscribe(
      (result: any) => {
        this.Employees = result;
        
        if (callback) callback();
      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
}
        


            // loadProjects(): void {
    
            //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
            
            //   console.log('schemastore',selectedSchema )
            //   // Check if selectedSchema is available
            //   if (selectedSchema) {
            //     this.employeeService.getProjects(selectedSchema).subscribe(
            //       (result: any) => {
            //         this.Projects = result;
            //         console.log(' fetching Loantypes:');
            
            //       },
            //       (error) => {
            //         console.error('Error fetching Companies:', error);
            //       }
            //     );
            //   }
            //   }
          

              loadProject(callback?: Function): void {
                const selectedSchema = this.authService.getSelectedSchema();
                const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
              
              
                if (selectedSchema) {
                  this.employeeService.getProjectNew(selectedSchema, savedIds).subscribe(
                    (result: any) => {
                      this.Projects = result;
                      
                      if (callback) callback();
                    },
                    (error) => {
                      console.error('Error fetching Companies:', error);
                    }
                  );
                }
                }
          

              // loadProjectsTask(): void {
    
              //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
              
              //   console.log('schemastore',selectedSchema )
              //   // Check if selectedSchema is available
              //   if (selectedSchema) {
              //     this.employeeService.getProjectsTask(selectedSchema).subscribe(
              //       (result: any) => {
              //         this.Tasks = result;
              //         console.log(' fetching Loantypes:');
              
              //       },
              //       (error) => {
              //         console.error('Error fetching Companies:', error);
              //       }
              //     );
              //   }
              //   }

               iscreateLoanApp: boolean = false;




      openPopus():void{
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
    this.Timesheets.forEach(ts => ts.selected = this.allSelected);
    }

  
    onCheckboxChange(employee:number) {
      // No need to implement any logic here if you just want to change the style.
      // You can add any additional logic if needed.
    }



    isEditModalOpen: boolean = false;
editProjectTime: any = {}; // holds the asset being edited

/** Approval status of an entry (ProjectControl): Draft / Waiting approval / Approved / Rejected, timer running. */
approvalLabel(t: any): string {
  if (t?.running) return 'Timer running';
  const m: Record<string, string> = { draft: 'Draft', submitted: 'Waiting approval', approved: 'Approved', rejected: 'Rejected' };
  return m[t?.approval_status] ?? '';
}

openEditModal(asset: any): void {

  this.editProjectTime = { ...asset };


  // Employee name/code -> employee id
  const employee = this.Employees.find(
    (e: any) => e.emp_code === asset.employee
  );

  this.editProjectTime.employee = employee
    ? employee.id
    : asset.employee;



  // Project title -> project id
  const project = this.Projects.find(
    (p: any) => p.title === asset.project
  );

  this.editProjectTime.project = project
    ? project.id
    : asset.project;



  // Task title -> task id
  const task = this.Tasks.find(
    (t: any) => t.title === asset.task
  );

  this.editProjectTime.task = task
    ? task.id
    : asset.task;



  this.isEditModalOpen = true;
}

closeEditModal(): void {
  this.isEditModalOpen = false;
  this.editProjectTime = {};
}


updateProjecttimesheet(): void {
  const selectedSchema = localStorage.getItem('selectedSchema');
  if (!selectedSchema || !this.editProjectTime.id) {
    alert('Missing schema or project timesheet ID');
    return;
  }

  this.employeeService.updateProjectTimeSheet(this.editProjectTime.id, this.editProjectTime).subscribe(
    (response) => {
      alert('Project Timesheet updated successfully!');
      this.closeEditModal();
      window.location.reload();
    },
(error) => {
  console.error('Error updating Project TimeSheet:', error);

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


async deleteSelectedProjectTimesheet() {
  const selectedIds = this.Timesheets
    .filter(ts => ts.selected)
    .map(ts => ts.id);

  if (selectedIds.length === 0) {
    alert('No project timesheet selected for deletion.');
    return;
  }

  if (!(await zConfirm('Are you sure you want to delete the selected project timesheet?'))) {
    return;
  }

  let total = selectedIds.length;
  let completed = 0;

  selectedIds.forEach(id => {
    this.employeeService.deleteProjectTimsesheet(id).subscribe(
      () => {
        // remove locally
        this.Timesheets = this.Timesheets.filter(ts => ts.id !== id);
        completed++;

        if (completed === total) {
          alert('Project timesheets deleted successfully');
        }
      },
      (error) => {
        console.error('Error deleting project timesheet:', error);
        alert('Error deleting project timesheet');
      }
    );
  });
}

loadStages(): void {
    
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
    this.employeeService.getProjectsStages(selectedSchema).subscribe(
      (result: any) => {
        this.Stages = result;
        console.log(' fetching Stages:');

      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
  }



countries:any[]=[];
loadCountries(): void {
  this.countryService.getCountries().subscribe(
    (result: any) => {
      this.countries = result;
    },
    (error) => {
      console.error('Error fetching countries:', error);
    }
  );
}

  employeeSearch: string = ''; 

    filterEmployees(): any[] {
    if (!this.employeeSearch || this.employeeSearch.trim() === '') {
      return this.Employees;
    }

    const search = this.employeeSearch.toLowerCase().trim();

    return this.Employees.filter((emp: any) =>
      (emp.emp_code && emp.emp_code.toLowerCase().includes(search)) ||
      (emp.emp_first_name && emp.emp_first_name.toLowerCase().includes(search)) ||
      (emp.emp_last_name && emp.emp_last_name.toLowerCase().includes(search))
    );
  }

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedProjectTimesheet();
  }
}
