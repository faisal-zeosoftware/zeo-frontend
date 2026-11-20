import { Component,OnInit, ElementRef, Renderer2, ViewChild } from '@angular/core';
import { zFormThenReload, DESIGNATION_FORM } from '../shared-ui/z-forms';   // v1.62.1
import { CountryService } from '../country.service';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CompanyRegistrationService } from '../company-registration.service';
import { AuthenticationService } from '../login/authentication.service';
import { MatDialogModule } from '@angular/material/dialog';
import { CompanySelectionComponent } from '../company-selection/company-selection.component';
import { MatDialog } from '@angular/material/dialog';
import { DesignationService } from './designation.service';
import { DesignationCreationComponent } from '../designation-creation/designation-creation.component';
import { DesignationEditComponent } from '../designation-edit/designation-edit.component';
import { SessionService } from '../login/session.service';
import { environment } from '../../environments/environment';
import { combineLatest, Subscription } from 'rxjs';
import { EmployeeService } from '../employee-master/employee.service';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { openListImport } from '../shared-ui/z-list-open';   // v1.79.2


@Component({
  selector: 'app-designation-master',
  templateUrl: './designation-master.component.html',
  styleUrl: './designation-master.component.css'
})
export class DesignationMasterComponent {

   private apiUrl = `${environment.apiBaseUrl}`;

    selectedFiles! : File;
    selectedFile!: File;
    file:any ='';


  Designations: any[] = [];
  selectedDepartment: any;

  
  desgntn_job_title: string = '';
  desgntn_description:string ='';
  desgntn_code:string ='';

 
 

  job_title: string = '';
  description:string = '';
  branch_id:string = '';

  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;
  hasImportPermission: boolean = false;

  userId: number | null | undefined;
  userDetails: any;
  user_permissions: any;

  filteredEmployees: any[] = [];
  searchQuery: string = '';
  private dataSubscription?: Subscription;



     isLoading: boolean = false;

  constructor(private DesignationService:DesignationService,
    private companyRegistrationService: CompanyRegistrationService, 
    private http: HttpClient,
    private authService: AuthenticationService,
    private sessionService : SessionService,
        private EmployeeService : EmployeeService,


    private dialog:MatDialog,
    private renderer: Renderer2,
    ) {}



    async  ngOnInit(): Promise<void> {
    
      // this.loadDesignation();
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
                this.hasImportPermission = true;

              } else if (firstItem.groups && Array.isArray(firstItem.groups) && firstItem.groups.length > 0) {
                const groupPermissions = firstItem.groups.flatMap((group: any) => group.permissions);
                console.log('Group Permissions:', groupPermissions);

                this.hasViewPermission = this.checkGroupPermission('view_desgntn_master', groupPermissions);
              console.log('Has view permission:', this.hasViewPermission);
        
             this.hasAddPermission = this.checkGroupPermission('add_desgntn_master', groupPermissions);
             console.log('Has add permission:', this.hasAddPermission);
        
               this.hasDeletePermission = this.checkGroupPermission('delete_desgntn_master', groupPermissions);
              console.log('Has delete permission:', this.hasDeletePermission);
        
              this.hasEditPermission = this.checkGroupPermission('change_desgntn_master', groupPermissions);
              console.log('Has edit permission:', this.hasEditPermission);

              this.hasImportPermission = this.checkGroupPermission('import_designtn_master', groupPermissions);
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
      }
    },
    (error) => {
      console.error('Failed to fetch user details:', error);
    }
  );
} else {
  console.error('User ID is null.');
}








    }

    // checkViewPermission(user_permissions: any[]): boolean {
    //   const requiredPermission = 'view_desgntn_master';
    
    //   // Check user permissions
    //   return user_permissions.some(permission => {
    //     // Check if permission codename matches the required permission
    //     return permission.codename === requiredPermission;
    //   });
    // }


    checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
      return groupPermissions.some(permission => permission.codename === codeName);
    }
  
    // fetchDesignations(selectedSchema: string) {
    //   const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

    //   this.DesignationService.getDesigantionMasterNew(selectedSchema , savedIds).subscribe(
    //     (data: any) => {
    //       this.Designations = data;
    //       this.filteredEmployees = this.Designations;

    //       console.log('employee:', this.Designations);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching categories:', error);
    //     }
    //   );
    // }


     fetchEmployees(schema: string, branchIds: number[]): void {
    this.isLoading = true;
    this.DesignationService.getDesigantionMasterNew(schema, branchIds).subscribe({
      next: (data: any) => {
        // Filter active employees
        this.Designations = data;
          this.filteredEmployees = this.Designations;

          console.log('employee:', this.Designations);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Fetch error:', err);
        this.isLoading = false;
      }
    });
  }

  


    openPopus(){
      zFormThenReload(DESIGNATION_FORM);   // v1.62.1 new-design form (was DesignationCreationComponent)
    }

    Delete: boolean = false;
    allSelected: boolean = false;

  toggleCheckboxes() {
    this.Delete = !this.Delete;
  }

  toggleSelectAllEmployees() {
    this.allSelected = !this.allSelected;
    this.Designations.forEach(employee => employee.selected = this.allSelected);
  }

  onCheckboxChange(employee:number) {
    // No need to implement any logic here if you just want to change the style.
    // You can add any additional logic if needed.
  }

 async deleteSelectedEmployees() { 
  const selectedEmployeeIds = this.Designations
    .filter(employee => employee.selected)
    .map(employee => employee.id);

  if (selectedEmployeeIds.length === 0) {
    alert('No Designation selected for deletion.');
    return;
  }

  if ((await zConfirm('Are you sure you want to delete the selected Designation?'))) {

    let completed = 0;  
    let total = selectedEmployeeIds.length;

    selectedEmployeeIds.forEach(DeptId => {
      this.DesignationService.deletedesignation(DeptId).subscribe(
        () => {
          // Remove deleted item from UI
          this.Designations = this.Designations.filter(emp => emp.id !== DeptId);

          completed++;

          // When ALL deletions finish → show ONE alert
          if (completed === total) {
            alert('Selected Designations deleted successfully.');
            window.location.reload(); 
          }
        },
        (error: HttpErrorResponse) => {
          console.error('Error deleting Designation:', error);
          alert(`Error deleting Designation: ${error.statusText}`);
        }
      );
    });

  }
}



    showEditBtn: boolean = false;

    EditShowButtons() {
      this.showEditBtn = !this.showEditBtn;
    }
  
    openEditPopuss(desigId: number):void{
    zFormThenReload(DESIGNATION_FORM, { id: desigId }); return;   // v1.62.1 new-design form
      const dialogRef = this.dialog.open(DesignationEditComponent, {
        width:'80%',
        height:'500px',
        data: { desigId: desigId }
        
      });
  
      dialogRef.afterClosed().subscribe(result => {
        console.log('The dialog was closed');
      });
    }


    filterEmployees(): void {
      const query = this.searchQuery.toLowerCase();
      this.filteredEmployees = this.Designations.filter(Designations =>
        Designations.desgntn_job_title.toLowerCase().includes(query) 
      );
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
    
    formData.append('desgntn_job_title', this.desgntn_job_title);
  
    formData.append('desgntn_description', this.desgntn_description);
  
    
  
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      // return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }

          /** 🔥 START LOADER */
  this.isLoading = true;
   
   
    // return this.http.put(apiUrl, formData);

  
    this.http.post(`${this.apiUrl}/organisation/api/Desigtn-bulkupload/bulk_upload/?schema=${selectedSchema}`, formData)
      .subscribe((response) => {
        // Handle successful upload
        console.log('bulkupload upload successful', response);
        alert("bulkupload upload successful");
        window.location.reload();
  
      }, (error) => {

        /** ❌ STOP LOADER EVEN ON ERROR */
        this.isLoading = false;
        // Handle upload error
        console.error('Designations upload failed', error);
        alert('enter all fields correctly');
      });
  
  }



 isBulkuploadDesignationModalOpen :boolean=false;


OpenBulkuploadModal():void{
  // v1.79.2 the list Import of this screen (Test, rows to fix, background); the old window only when the list cannot be imported
  openListImport(ok => { if (!ok) { this.isBulkuploadDesignationModalOpen = true; } });
}


closeBulkuploadModal():void{
  this.isBulkuploadDesignationModalOpen = false;

}


    showUploadForm: boolean = false;

toggleUploadForm(): void {
  this.showUploadForm = !this.showUploadForm;
}



closeUploadForm(): void {
  this.showUploadForm = false;
}

  downloadDesignationExcel(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;
    
      this.companyRegistrationService.downloadDesignationExcel(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Designation_template.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      });
    }


          downloadDesignationCsv(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;

      this.companyRegistrationService.downloadDesignationCsv(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Designation_template.csv';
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
