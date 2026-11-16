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
import { forkJoin } from 'rxjs';
import {combineLatest, Subscription } from 'rxjs';
import { statusLabel } from '../shared-ui/status-label';   // v1.15.1
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

@Component({
  selector: 'app-project-tasks',
  templateUrl: './project-tasks.component.html',
  styleUrl: './project-tasks.component.css'
})
export class ProjectTasksComponent {
  statusLabel = statusLabel;   // v1.15.1: readable status ("In progress", not "In_progress")

  private dataSubscription?: Subscription;


  @ViewChild('projectTaskFileInput') projectTaskFileInput: any;

  triggerProjectTaskFileInput() {
  this.projectTaskFileInput.nativeElement.click();
}

onTaskFileSelected(event: any): void {
  const file: File = event.target.files[0];
  if (file) {
    this.selectedFile = file;
  }
}

getFileName(path: string): string {
  return path?.split('/').pop() || '';
}

  @ViewChild('select') select: MatSelect | undefined;
  @ViewChild('selectMng') selectMng: MatSelect | undefined;

  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local

   

  allSelectedEmp=false;
  allSelectedMng=false;


  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;

  
  title: any = '';
  start_date: any = '';
  end_date: any = '';
  description: any = '';
  task_managers: any = '';


  project: any = '';
  stage: any = '';
  managers: any = '';

  task_members: any = '';

  status: any = '';
  sequence: any = '';

  is_active:  boolean = false;

  selectedFile: File | null = null;



  Users:any []=[];
  LoanTypes:any []=[];

  Employees:any []=[];

  Stages:any []=[];
  Tasks:any []=[];
  Projects:any []=[];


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
filteredTasks: any[] = [];

onSearchChange(): void {
  this.currentPage = 1;
  this.applyFilterAndPagination();
}

applyFilterAndPagination(): void {
  let filtered = [...this.Tasks];

  // ----- SEARCH -----
  if (this.searchQuery && this.searchQuery.trim()) {
    const q = this.searchQuery.toLowerCase().trim();

    filtered = filtered.filter(item => {
      const managersMatch = Array.isArray(item.task_managers)
        ? item.task_managers.some((m: any) => (m || '').toString().toLowerCase().includes(q))
        : (item.task_managers || '').toString().toLowerCase().includes(q);

      const membersMatch = Array.isArray(item.task_members)
        ? item.task_members.some((m: any) => (m || '').toString().toLowerCase().includes(q))
        : (item.task_members || '').toString().toLowerCase().includes(q);

      const activeText = item.is_active ? 'active true' : 'inactive false';

      return (
        (item.title && item.title.toString().toLowerCase().includes(q)) ||
        (item.status && item.status.toString().toLowerCase().includes(q)) ||
        (item.start_date && item.start_date.toString().toLowerCase().includes(q)) ||
        (item.end_date && item.end_date.toString().toLowerCase().includes(q)) ||
        (item.description && item.description.toString().toLowerCase().includes(q)) ||
        (item.sequence != null && item.sequence.toString().includes(q)) ||
        (item.project && item.project.toString().toLowerCase().includes(q)) ||
        (item.stage && item.stage.toString().toLowerCase().includes(q)) ||
        activeText.includes(q) ||
        managersMatch ||
        membersMatch ||
        (item.document && item.document.toString().toLowerCase().includes(q))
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

  this.filteredTasks = filtered.slice(start, end);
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
      this.loadProject();
      this.loadStages();

  
  
    });
    
  this.loadUsers();
  this.loadLAssetType();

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
  
                 
                  this.hasAddPermission = this.checkGroupPermission('add_task', groupPermissions);
                  console.log('Has add permission:', this.hasAddPermission);
                  
                  this.hasEditPermission = this.checkGroupPermission('change_task', groupPermissions);
                  console.log('Has edit permission:', this.hasEditPermission);
    
                 this.hasDeletePermission = this.checkGroupPermission('delete_task', groupPermissions);
                 console.log('Has delete permission:', this.hasDeletePermission);
    
  
                  this.hasViewPermission = this.checkGroupPermission('view_task', groupPermissions);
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
          
            if (!this.selectedFile) {
              alert("Please upload a document");
              return;
            }
          
            const formData = new FormData();
          
            formData.append('title', this.title);
            formData.append('status', this.status);
            formData.append('start_date', this.start_date);
            formData.append('end_date', this.end_date);
            formData.append('description', this.description);
            formData.append('sequence', this.sequence);
            formData.append('project', this.project);
            formData.append('stage', this.stage);

            formData.append('is_active', this.is_active ? 'true' : 'false');
          
            // Convert arrays (managers and members) to JSON strings or loop and append each
            this.task_managers.forEach((id: number) => formData.append('task_managers', id.toString()));
            this.task_members.forEach((id: number) => formData.append('task_members', id.toString()));
          
            // Add file
            formData.append('document', this.selectedFile);
          
            this.employeeService.registerProjectTask(formData).subscribe(
              (response) => {
                console.log('Registration successful', response);
                alert('Project Task has been Created.');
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


            isLoading: boolean = false;

fetchEmployees(schema: string, branchIds: number[]): void {
  this.isLoading = true;
  this.employeeService.getProjectTaskNew(schema, branchIds).subscribe({
    next: (data: any) => {
      this.Tasks = data || [];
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
          
        
      
  

loadLAssetType(): void {
  const selectedSchema = this.authService.getSelectedSchema();

  console.log('schemastore', selectedSchema);

  if (selectedSchema) {
    this.employeeService.getemployees(selectedSchema).subscribe(
      (result: any) => {
        // ✅ Filter employees: show only those who are active or not marked inactive
        this.Employees = result.filter(
          (employee: any) => employee.is_active === true || employee.is_active === null
        );

        console.log('Filtered Employees:', this.Employees);
      },
      (error) => {
        console.error('Error fetching employees:', error);
      }
    );
  }
}

        


         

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
    
toggleSelectAllEmployees(): void {
  const allSelected = this.Tasks.every(task => task.selected);

  this.Tasks.forEach(task => {
    task.selected = !allSelected;
  });
}

  
    onCheckboxChange(employee:number) {
      // No need to implement any logic here if you just want to change the style.
      // You can add any additional logic if needed.
    }



    isEditModalOpen: boolean = false;
editProjecttask: any = {}; // holds the asset being edited

openEditModal(asset: any) {

  this.editProjecttask = { ...asset };

  // Convert project name to project id
  const selectedProject = this.Projects.find(
    (p: any) => p.title === asset.project
  );

  this.editProjecttask.project = selectedProject
    ? selectedProject.id
    : null;


  // Convert stage name to stage id
  const selectedStage = this.Stages.find(
    (s: any) => s.title === asset.stage
  );

  this.editProjecttask.stage = selectedStage
    ? selectedStage.id
    : null;


  // Managers
  this.editProjecttask.task_managers =
    this.Employees
      .filter(e => asset.task_managers.includes(e.emp_code))
      .map(e => e.id);


  // Members
  this.editProjecttask.task_members =
    this.Employees
      .filter(e => asset.task_members.includes(e.emp_code))
      .map(e => e.id);


  this.isEditModalOpen = true;
}

closeEditModal(): void {
  this.isEditModalOpen = false;
  this.editProjecttask = {};
}


updateProjectTask(): void {
  const selectedSchema = localStorage.getItem('selectedSchema');
  if (!selectedSchema || !this.editProjecttask.id) {
    alert('Missing schema or Project Task ID');
    return;
  }

  const formData = new FormData();

  Object.keys(this.editProjecttask).forEach(key => {
    const value = this.editProjecttask[key];

    // ✅ Handle ManyToMany properly
    if (key === 'task_managers' || key === 'task_members') {
      if (Array.isArray(value)) {
        value.forEach((id: number) =>
          formData.append(key, id.toString())
        );
      }
      return;
    }

    // ❌ Skip document here
    if (key === 'document') return;

    if (value !== null && value !== undefined) {
      formData.append(key, value);
    }
  });

  // ✅ Append file only if user selected new one
  if (this.selectedFile) {
    formData.append('document', this.selectedFile);
  }

  this.employeeService.updateProjectTask(
    this.editProjecttask.id,
    formData
  ).subscribe(
    () => {
      alert('Project Task updated successfully!');
        window.location.reload();
      this.closeEditModal();
 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.employeeService.selectedSchema$,
  this.employeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchEmployees(schema, branchIds);  
    

  }
});    },
    (error) => {
      console.error(error);
      alert('Update failed');
    }
  );
}


async deleteSelectedProjectTasks(): Promise<void> {
  const selectedTaskIds = this.Tasks
    .filter(task => task.selected)
    .map(task => task.id);

  if (selectedTaskIds.length === 0) {
    alert('No Project Task selected for deletion.');
    return;
  }

  if (!(await zConfirm('Are you sure you want to delete the selected Project Tasks?'))) {
    return;
  }

  // ✅ Call delete APIs in parallel
  const deleteRequests = selectedTaskIds.map(id =>
    this.employeeService.deleteProjectTask(id)
  );

  forkJoin(deleteRequests).subscribe(
    () => {
      // ✅ Remove deleted tasks from UI
      this.Tasks = this.Tasks.filter(task => !task.selected);

      alert('Project Tasks deleted successfully');
    },
    (error) => {
      console.error('Delete failed:', error);
      alert('Error deleting Project Tasks');
    }
  );
}


// loadStages(): void {
    
//   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

//   console.log('schemastore',selectedSchema )
//   // Check if selectedSchema is available
//   if (selectedSchema) {
//     this.employeeService.getProjectsStages(selectedSchema).subscribe(
//       (result: any) => {
//         this.Stages = result;
//         console.log(' fetching Stages:');

//       },
//       (error) => {
//         console.error('Error fetching Companies:', error);
//       }
//     );
//   }
//   }


  loadStages(callback?: Function): void {
    const selectedSchema = this.authService.getSelectedSchema();
    const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
  
  
    if (selectedSchema) {
      this.employeeService.getProjectStagesNew(selectedSchema, savedIds).subscribe(
        (result: any) => {
          this.Stages = result;
          
          if (callback) callback();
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


managerSearch: string = '';
memberSearch: string = '';


/** v1.67.19 (walkthrough): the manager / member lists showed only employee codes – the name is shown and searched too */
empLabel(e: any): string {
  const name = [e?.emp_first_name, e?.emp_last_name].filter(Boolean).join(' ');
  return name ? `${e.emp_code} – ${name}` : (e?.emp_code || '');
}

filterManagers(): any[] {
  if (!this.managerSearch || this.managerSearch.trim() === '') {
    return this.Employees;
  }

  const search = this.managerSearch.toLowerCase().trim();

  return this.Employees.filter((emp: any) =>
    this.empLabel(emp).toLowerCase().includes(search)
  );
}

filterMembers(): any[] {
  if (!this.memberSearch.trim()) {
    return this.Employees;
  }

  const search = this.memberSearch.toLowerCase().trim();

  return this.Employees.filter((emp: any) =>
    this.empLabel(emp).toLowerCase().includes(search)
  );
}

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedProjectTasks();
  }
}
