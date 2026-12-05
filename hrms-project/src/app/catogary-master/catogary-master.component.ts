import { Component,OnInit, ElementRef, Renderer2, ViewChild } from '@angular/core';
import { zFormThenReload, CATEGORY_FORM } from '../shared-ui/z-forms';   // v1.62.1
import { CountryService } from '../country.service';
import { HttpClient } from '@angular/common/http';
import { CompanyRegistrationService } from '../company-registration.service';
import { AuthenticationService } from '../login/authentication.service';
import { MatDialogModule } from '@angular/material/dialog';
import { CompanySelectionComponent } from '../company-selection/company-selection.component';
import { MatDialog } from '@angular/material/dialog';
import { CatogaryService } from './catogary.service'; 
import { CatogaryCrationComponent } from '../catogary-cration/catogary-cration.component'; 
import { CatogaryEditComponent } from '../catogary-edit/catogary-edit.component';
import { UserMasterService } from '../user-master/user-master.service';
import { Permissions } from './permission';
import { EmployeeService } from '../employee-master/employee.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../login/session.service';
import { DesignationService } from '../designation-master/designation.service';
import { environment } from '../../environments/environment';
import { combineLatest, Subscription } from 'rxjs';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { openListImport } from '../shared-ui/z-list-open';   // v1.79.2


interface Permission {
  id: number;
  name: string;
  codename: string;
  content_type: number;
}

@Component({
  selector: 'app-catogary-master',
  templateUrl: './catogary-master.component.html',
  styleUrl: './catogary-master.component.css'
})
export class CatogaryMasterComponent  implements OnInit{


    private apiUrl = `${environment.apiBaseUrl}`;
  
     selectedFiles! : File;
    selectedFile!: File;
    file:any ='';

  
  Catogaries: any[] = [];
  selectedDepartment: any;

  ctgry_title: string = '';
  ctgry_description:string = '';
  ctgry_code:string ='';
  hasPermissioncom: boolean = false;
  



  

  isAuthenticated: boolean = false;
  showComponent: boolean = false;
  
  userPermissions: string[] = [];
  user_permissions: string[] = [];
  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;
  hasImportPermission: boolean = false;


  employee: any;


  userId: number | null | undefined;
  userDetails: any;


  filteredEmployees: any[] = [];
  searchQuery: string = '';

     isLoading: boolean = false;

     private dataSubscription?: Subscription;


  constructor(private CatogaryService:CatogaryService,
    private companyRegistrationService: CompanyRegistrationService, 
    private http: HttpClient,
    private authService: AuthenticationService,
    private UserMasterService: UserMasterService,
    private EmployeeService: EmployeeService,
    private sessionService: SessionService,
    private DesignationService: DesignationService,


    private dialog:MatDialog,
    private renderer: Renderer2,
    private router: Router,
    private route: ActivatedRoute,

    ) {}


    async ngOnInit(): Promise<void> {

      // this.loadcatogary();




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

               
                 this.hasViewPermission = this.checkGroupPermission('view_ctgry_master', groupPermissions);
                 console.log('Has view permission:', this.hasViewPermission);
  
                 this.hasAddPermission = this.checkGroupPermission('add_ctgry_master', groupPermissions);
                console.log('Has add permission:', this.hasAddPermission);
  
               this.hasDeletePermission = this.checkGroupPermission('delete_ctgry_master', groupPermissions);
               console.log('Has delete permission:', this.hasDeletePermission);
  
                this.hasEditPermission = this.checkGroupPermission('change_ctgry_master', groupPermissions);
                console.log('Has edit permission:', this.hasEditPermission);

                this.hasImportPermission = this.checkGroupPermission('import_ctgry_master', groupPermissions);
                console.log('Has edit permission:', this.hasImportPermission);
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

   
    checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
      return groupPermissions.some(permission => permission.codename === codeName);
    }
  
    // fetchDesignations(selectedSchema: string) {
    //   this.CatogaryService.getcatogarys(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.Catogaries = data;
    //       this.filteredEmployees = this.Catogaries;

    //       console.log('employee:', this.Catogaries);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching categories:', error);
    //     }
    //   );
    // }


    
     fetchEmployees(schema: string, branchIds: number[]): void {
    this.isLoading = true;
    this.CatogaryService.getcatogaryBranchchwise(schema, branchIds).subscribe({
      next: (data: any) => {
        // Filter active employees
        this.Catogaries = data;
          this.filteredEmployees = this.Catogaries;

          console.log('employee:', this.Catogaries);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Fetch error:', err);
        this.isLoading = false;
      }
    });
  }


  user: any; // Define user object to hold user details



    loadcatogary(): void {
      this.CatogaryService.getcatogary().subscribe(
        (result: any) => {
          this.Catogaries = result;
          console.log(' fetching categories:');
  
        },
        (error) => {
          console.error('Error fetching categories:', error);
        }
      );
    }
  
    loadUser(): void {
      this.UserMasterService.getUsers().subscribe(
        (result: any) => {
          this.Catogaries = result;
          console.log(' fetching categories:');
  
        },
        (error) => {
          console.error('Error fetching categories:', error);
        }
      );
    }

    loadPermissions(): void {
      this.UserMasterService.getPermission().subscribe(
        (result: any) => {
          this.user_permissions = result;
          console.log(' fetching categories:');
  
        },
        (error) => {
          console.error('Error fetching categories:', error);
        }
      );
    }
  

    openPopuss(){
      zFormThenReload(CATEGORY_FORM);   // v1.62.1 new-design form (was CatogaryCrationComponent)
    }

    openEditPopuss(categoryId: number):void{
    zFormThenReload(CATEGORY_FORM, { id: categoryId }); return;   // v1.62.1 new-design form
      const dialogRef = this.dialog.open(CatogaryEditComponent, {
        width:'80%',
        height:'500px',
        data: { categoryId: categoryId }
        
      });
  
      dialogRef.afterClosed().subscribe(result => {
        console.log('The dialog was closed');
      });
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
    this.Catogaries.forEach(employee => employee.selected = this.allSelected);
  }

  onCheckboxChange(employee:number) {
    // No need to implement any logic here if you just want to change the style.
    // You can add any additional logic if needed.
  }

async deleteSelectedEmployees() { 
  const selectedEmployeeIds = this.Catogaries
    .filter(employee => employee.selected)
    .map(employee => employee.id);

  if (selectedEmployeeIds.length === 0) {
    alert('No Category selected for deletion.');
    return;
  }

  if ((await zConfirm('Are you sure you want to delete the selected Category?'))) {

    let total = selectedEmployeeIds.length;
    let completed = 0;

    selectedEmployeeIds.forEach(categoryId => {
      this.CatogaryService.deleteCategory(categoryId).subscribe(
        () => {
          console.log('Category deleted:', categoryId);

          // Remove deleted category from list
          this.Catogaries = this.Catogaries.filter(emp => emp.id !== categoryId);

          completed++;

          // Show ONE alert when done
          if (completed === total) {
            alert('Selected Categories deleted successfully.');
            window.location.reload();
          }
        },
        (error) => {
          console.error('Error deleting Category:', error);
          alert('Error deleting category: ' + error.statusText);
        }
      );
    });
  }
}



  filterEmployees(): void {
    const query = this.searchQuery.toLowerCase();
    this.filteredEmployees = this.Catogaries.filter(Catogaries =>
      Catogaries.ctgry_title.toLowerCase().includes(query) 
    );
  }




       bulkuploaddocument(): void {

     const formData = new FormData();

    formData.append('file',this.selectedFiles);
  
    formData.append('file',this.file)
    
    formData.append('ctgry_title', this.ctgry_title);
  
    formData.append('ctgry_description', this.ctgry_description);
    
    formData.append('ctgry_code', this.ctgry_code);
    
  
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      // return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }

  /** 🔥 START LOADER */
  this.isLoading = true;
   
   
    // return this.http.put(apiUrl, formData);

  
    this.http.post(`${this.apiUrl}/organisation/api/Category-bulkupload/bulk_upload/?schema=${selectedSchema}`, formData)
      .subscribe((response) => {
        // Handle successful upload
        console.log('bulkupload upload successful', response);
        alert('bulkupload upload successful');
        window.location.reload();

  
       
      }, (error) => {
      /** ❌ STOP LOADER EVEN ON ERROR */
        this.isLoading = false;
        // Handle upload error
        console.error('Category upload failed', error);
        alert('Category upload failed!');
      });
      }




      

  
   onFileChange(event: any){
    this.file = event.target.files[0];
    console.log(this.file);
    
  }
   onFileSelected(event: any): void {
    this.selectedFile = event.target.files[0];
  }



  isBulkuploadCatogaryModalOpen :boolean=false;


OpenBulkuploadModal():void{
  // v1.79.2 the list Import of this screen (Test, rows to fix, background); the old window only when the list cannot be imported
  openListImport(ok => { if (!ok) { this.isBulkuploadCatogaryModalOpen = true; } });
}

closeBulkuploadModal():void{
  this.isBulkuploadCatogaryModalOpen = false;

}

    showUploadForm: boolean = false;

toggleUploadForm(): void {
  this.showUploadForm = !this.showUploadForm;
}


closeUploadForm(): void {
  this.showUploadForm = false;
}



   downloadCatogaryExcel(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;
    
      this.companyRegistrationService.downloadCatogaryExcel(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Category_template.xlsx';
        a.click();
        window.URL.revokeObjectURL(url);
      });
    }




    
      downloadCatogaryCsv(): void {
      const selectedSchema = this.authService.getSelectedSchema();
      if (!selectedSchema) return;
    
      this.companyRegistrationService.downloadCatogaryCsv(selectedSchema).subscribe((blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Category_template.csv';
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
