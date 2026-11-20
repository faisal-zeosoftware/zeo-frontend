import { Component,OnInit, ElementRef, Renderer2, ViewChild } from '@angular/core';
import { zFormThenReload, DEPARTMENT_FORM } from '../shared-ui/z-forms';   // v1.62.1
import { CountryService } from '../country.service';
import { HttpClient } from '@angular/common/http';
import { CompanyRegistrationService } from '../company-registration.service';
import { AuthenticationService } from '../login/authentication.service';
import { MatDialogModule } from '@angular/material/dialog';
import { CompanySelectionComponent } from '../company-selection/company-selection.component';
import { MatDialog } from '@angular/material/dialog';
import { DepartmentServiceService } from './department-service.service';
import { DepartmentCreationComponent } from '../department-creation/department-creation.component';
import { DepartmentEditComponent } from '../department-edit/department-edit.component';
import { SessionService } from '../login/session.service';
import { withModule } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { EmployeeService } from '../employee-master/employee.service';
import { combineLatest, Subscription } from 'rxjs';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { openListImport } from '../shared-ui/z-list-open';   // v1.79.2

@Component({
  selector: 'app-department-master',
  templateUrl: './department-master.component.html',
  styleUrl: './department-master.component.css'
})
export class DepartmentMasterComponent {
  
  private apiUrl = `${environment.apiBaseUrl}`;

   selectedFiles! : File;
  selectedFile!: File;
  file:any ='';
  selectedDeparmentsecId:any | undefined;

  Departments: any[] = [];
  selectedDepartment: any;

  dept_name: string = '';
  dept_description:string = '';
  branch_id:any = '';
  dept_code: string = '';




  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;
  hasImportPermission: boolean = false;

  userId: number | null | undefined;
  userDetails: any;

  filteredDepartment: any[] = [];
  searchQuery: string = '';

    isLoading: boolean = false;
    private dataSubscription?: Subscription;


  constructor(private DepartmentServiceService:DepartmentServiceService,
    private companyRegistrationService: CompanyRegistrationService, 
    private http: HttpClient,
    private authService: AuthenticationService,
    private sessionService: SessionService,
    private dialog:MatDialog,
    private renderer: Renderer2,
    private EmployeeService: EmployeeService,

    ) {}

    ngOnInit(): void {
    
      // this.loadDepartment();

   // combineLatest waits for both Schema and Branches to have a value
   this.dataSubscription = combineLatest([
    this.EmployeeService.selectedSchema$,
    this.EmployeeService.selectedBranches$
  ]).subscribe(([schema, branchIds]) => {
    if (schema) {
      this.fetchEmployees(schema, branchIds);
    }
  });



      
// Retrieve user ID
this.userId = this.sessionService.getUserId();

// Fetch user details using the obtained user ID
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
        this.hasImportPermission = true;
    
        // Fetch designations without checking permissions
        // this.fetchDesignations(selectedSchema);
         // combineLatest waits for both Schema and Branches to have a value
   this.dataSubscription = combineLatest([
    this.EmployeeService.selectedSchema$,
    this.EmployeeService.selectedBranches$
  ]).subscribe(([schema, branchIds]) => {
    if (schema) {
      this.fetchEmployees(schema, branchIds);
    }
  });

      } else {
        console.log('User is not superuser');

        const selectedSchema = this.authService.getSelectedSchema();
        if (selectedSchema) {
       

          try {
            const permissionsData: any = await this.DepartmentServiceService.getDesignationsPermission(selectedSchema).toPromise();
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
                this.hasImportPermission = true;

              } else if (firstItem.groups && Array.isArray(firstItem.groups) && firstItem.groups.length > 0) {
                const groupPermissions = firstItem.groups.flatMap((group: any) => group.permissions);
                console.log('Group Permissions:', groupPermissions);

                this.hasViewPermission = this.checkGroupPermission('view_dept_master', groupPermissions);
                   console.log('Has view permission:', this.hasViewPermission);
              
                     this.hasAddPermission = this.checkGroupPermission('add_dept_master', groupPermissions);
                    console.log('Has add permission:', this.hasAddPermission);
              
                    this.hasDeletePermission = this.checkGroupPermission('delete_dept_master', groupPermissions);
                    console.log('Has delete permission:', this.hasDeletePermission);
              
                    this.hasEditPermission = this.checkGroupPermission('change_dept_master', groupPermissions);
                   console.log('Has edit permission:', this.hasEditPermission);

                    this.hasImportPermission = this.checkGroupPermission('import_dept_master', groupPermissions);
                   console.log('Has import permission:', this.hasImportPermission);

              } else {
                console.debug('No permission groups for this user.');   // v1.17.0 (audit M12): normal for an employee, not an error
              }
            } else {
              console.error('Permissions data is not an array or is empty.', permissionsData);
            }

            // Fetching designations after checking permissions
            // this.fetchDesignations(selectedSchema);
             // combineLatest waits for both Schema and Branches to have a value
   this.dataSubscription = combineLatest([
    this.EmployeeService.selectedSchema$,
    this.EmployeeService.selectedBranches$
  ]).subscribe(([schema, branchIds]) => {
    if (schema) {
      this.fetchEmployees(schema, branchIds);
    }
  });

          }
          
          catch (error) {
            console.error('Error fetching permissions:', error);
          }
        } else {
          console.error('No schema selected.');
        }

        

        // // Extract group permissions from user details
        // const groupPermissions = (this.userDetails.groups || []).map((group: { permissions: any; }) => group.permissions).flat();
        // console.log('Group Permissions:', groupPermissions);

        // // Check permissions for various actions
        // this.hasViewPermission = this.checkGroupPermission('view_dept_master', groupPermissions);
        // console.log('Has View Permission:', this.hasViewPermission);

        // this.hasAddPermission = this.checkGroupPermission('add_dept_master', groupPermissions);
        // console.log('Has Add Permission:', this.hasAddPermission);

        // this.hasDeletePermission = this.checkGroupPermission('delete_dept_master', groupPermissions);
        // console.log('Has Delete Permission:', this.hasDeletePermission);

        // this.hasEditPermission = this.checkGroupPermission('change_dept_master', groupPermissions);
        // console.log('Has Edit Permission:', this.hasEditPermission);
      }
    },
    (error) => {
      console.error('Failed to fetch user details:', error);
    }
  );
} else {
  console.error('User ID is null.');
}






      // this.DepartmentServiceService.getDeptNames().subscribe(dept_name => {
      //   this.dept_name = dept_name;
      // });
      
      // this.DepartmentServiceService.getDeptDescription().subscribe(description => {
      //   this.description = description;
      // });
  
      // this.DepartmentServiceService.getDeptBranch().subscribe(branch_id => {
      //   this.branch_id = branch_id;
      // });


  
  
    
 // Get the selected schema
 const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

 console.log('schemastore',selectedSchema )
 // Check if selectedSchema is available
 if (selectedSchema) {
   // Construct the API URL with the selected schema
  //  const apiUrl = `http://${selectedSchema}.localhost:8000/employee/api/Employee/`;

   // Fetch employees from the API
   this.DepartmentServiceService.getDepartments(selectedSchema).subscribe(
     (data: any) => {
       this.Departments = data;
       console.log('employee:' ,this.Departments)
     },
     (error: any) => {
       console.error('Error fetching employees:', error);
     }
   );
 } else {
   console.error('No schema selected.');
 }
    
     
    }



    

   checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
    return groupPermissions.some(permission => permission.codename === codeName);
  }

  // fetchDesignations(selectedSchema: string) {

  // const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

  //   this.DepartmentServiceService.getDepartmentsMasterNew(selectedSchema ,savedIds).subscribe(
  //     (data: any) => {
  //       this.Departments = data;
  //       this.filteredDepartment = this.Departments;
  //       console.log('employee:', this.Departments);
  //     },
  //     (error: any) => {
  //       console.error('Error fetching categories:', error);
  //     }
  //   );
  // }
        

  fetchEmployees(schema: string, branchIds: number[]): void {
    this.isLoading = true;
    this.DepartmentServiceService.getDepartmentsMasterNew(schema, branchIds).subscribe({
      next: (data: any) => {
        // Filter active employees
        this.Departments = data;
        this.filteredDepartment = this.Departments;
        console.log('employee:', this.Departments);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Fetch error:', err);
        this.isLoading = false;
      }
    });
  }


    // loadDepartment(): void {
    //   this.DepartmentServiceService.getDepartment().subscribe(
    //     (result: any) => {
    //       this.Departments = result;
    //       console.log(' fetching Companies:');
  
    //     },
    //     (error) => {
    //       console.error('Error fetching Companies:', error);
    //     }
    //   );
    // }




    
  


    openPopus(){
      zFormThenReload(DEPARTMENT_FORM);   // v1.62.1 new-design form (was DepartmentCreationComponent)
    }


    



    Delete: boolean = false;
    allSelected: boolean = false;

  toggleCheckboxes() {
    this.Delete = !this.Delete;
  }

  toggleSelectAllEmployees() {
    this.allSelected = !this.allSelected;
    this.Departments.forEach(employee => employee.selected = this.allSelected);
  }

  onCheckboxChange(employee:number) {
    // No need to implement any logic here if you just want to change the style.
    // You can add any additional logic if needed.
  }

  async deleteSelectedEmployees() { 
    const selectedEmployeeIds = this.Departments
      .filter(employee => employee.selected)
      .map(employee => employee.id);

    if (selectedEmployeeIds.length === 0) {
      alert('No Department selected for deletion.');
      return;
    }

    if ((await zConfirm('Are you sure you want to delete the selected Department?'))) {
      selectedEmployeeIds.forEach(DeptId => {
        this.DepartmentServiceService.deleteDept(DeptId).subscribe(
          () => {
            console.log('Department deleted successfully:', DeptId);
            // Remove the deleted employee from the local list
            this.Departments = this.Departments.filter(employee => employee.id !== DeptId);
            window.location.reload();      
              },
          (error) => {
            console.error('Error deleting Department:', error);
          }
        );
      });
    }
  }

  filterEmployees(): void {
    const query = this.searchQuery.toLowerCase();
    this.filteredDepartment = this.Departments.filter(Departments =>
      Departments.dept_name.toLowerCase().includes(query) 

    );
  }

  showEditBtn: boolean = false;

  EditShowButtons() {
    this.showEditBtn = !this.showEditBtn;
  }



  
   onFileChange(event: any){
    this.file = event.target.files[0];
    console.log(this.file);
    
  }
   onFileSelected(event: any): void {
    this.selectedFile = event.target.files[0];
  }



     bulkuploaddocument(): void {
      
     const formData = new FormData();
    formData.append('file',this.selectedFiles);
  
    formData.append('file',this.file)
    
    formData.append('dept_name', this.dept_name);
  
    formData.append('dept_description', this.dept_description);
    
    formData.append('branch_id', this.branch_id);
    
  
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      // return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }

      /** 🔥 START LOADER */
  this.isLoading = true;
   
   
    // return this.http.put(apiUrl, formData);

  
    this.http.post(`${this.apiUrl}/organisation/api/Dept-bulkupload/bulk_upload/?schema=${selectedSchema}`, formData)
      .subscribe((response) => {
        // Handle successful upload
        console.log('bulkupload upload successful', response);
        alert('bulkupload upload successful');
        window.location.reload();

  
        // const dialogRef = this.dialog.open(SuccesModalComponent, {
        //   width: '300px', // Adjust width as needed
        //   data: { message: 'bulkupload Department successfully!' } // Pass any data you want to display in the modal
        // });
    
        // dialogRef.afterClosed().subscribe(() => {
        //   console.log('The success modal was closed');
        //   // Handle any actions after the modal is closed, if needed
        // });
      }, (error) => {
        // Handle upload error
             /** ❌ STOP LOADER EVEN ON ERROR */
        this.isLoading = false;
        console.error('Departments upload failed', error);
        alert('Departments upload failed!');
      });
      }


      




 isBulkuploadDepartmentModalOpen :boolean=false;


OpenBulkuploadModal():void{
  // v1.79.2 the list Import of this screen (Test, rows to fix, background); the old window only when the list cannot be imported
  openListImport(ok => { if (!ok) { this.isBulkuploadDepartmentModalOpen = true; } });
}




closeBulkuploadModal():void{
  this.isBulkuploadDepartmentModalOpen = false;

}


    showUploadForm: boolean = false;

toggleUploadForm(): void {
  this.showUploadForm = !this.showUploadForm;
}




closeUploadForm(): void {
  this.showUploadForm = false;
}






  openEditPopuss(departmentId: number):void{
    zFormThenReload(DEPARTMENT_FORM, { id: departmentId }); return;   // v1.62.1 new-design form
    const dialogRef = this.dialog.open(DepartmentEditComponent, {
      width:'80%',
      height:'500px',
      data: { departmentId: departmentId }
      
    });

    dialogRef.afterClosed().subscribe(result => {
      console.log('The dialog was closed');
    });
  }


      downloadDepartmentCsv(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;
    
      this.companyRegistrationService.downloadDepartmentCsv(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Department_template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
      });
    }


     
    downloadDepartmentExcel(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;
    
      this.companyRegistrationService.downloadDepartmentExcel(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Department_template.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      });
    }

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedEmployees();
  }
}
