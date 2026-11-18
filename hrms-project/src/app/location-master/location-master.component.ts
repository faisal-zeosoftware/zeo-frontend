import { zLocalIso } from '../shared-ui/z-dates';   // v1.73.4
import { appOn } from '../shared-ui/zeo-flags';   // v1.67.6 (setup) item 1
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { UserMasterService } from '../user-master/user-master.service';
import { CompanyRegistrationService } from '../company-registration.service';
import { CountryService } from '../country.service';
import { DesignationService } from '../designation-master/designation.service';
import { SessionService } from '../login/session.service';
import { EmployeeService } from '../employee-master/employee.service';
import { SchemaCreationComponent } from '../schema-creation/schema-creation.component';
import { MatDialog } from '@angular/material/dialog';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { COMPANY_FORM, zFormThenReload } from '../shared-ui/z-forms';   // v1.67.9 (screens) item 18
import { i18nT } from '../shared-ui/i18n-core';
import { Router } from '@angular/router';
import { inject } from '@angular/core';

@Component({
  selector: 'app-location-master',
  templateUrl: './location-master.component.html',
  styleUrl: './location-master.component.css'
})
export class LocationMasterComponent {


   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;


  registerButtonClicked = false;
  schema_name : string = '';
  name : string = '';
  owner:any='';
  users:any[]=[];
  logo: File | null = null;
  country:any='';
  countries:any[]=[];

  Locations:any[]=[];
    LoanTypes:any []=[];
    Currencies:any[]=[];


 hasAddPermission: boolean = false;
 hasDeletePermission: boolean = false;
 hasViewPermission: boolean =false;
 hasEditPermission: boolean = false;

userId: number | null | undefined;
userDetails: any;
userDetailss: any;
schemas: string[] = [];

  Schemas:any[]=[];

  
  appOn = appOn;   // v1.67.6 (setup) item 1
  constructor(
   
    private http: HttpClient,
    private authService: AuthenticationService,
    private userService: UserMasterService,
    private countryService:CountryService,
    private companyRegistrationService: CompanyRegistrationService,
    private DesignationService: DesignationService,
    private sessionService: SessionService,
    private employeeService: EmployeeService,
    private dialog:MatDialog,

   ) {}


  //  onFileSelected(event: Event): void {
  //   const input = event.target as HTMLInputElement;
  //   if (input.files && input.files.length > 0) {
  //     this.logo = input.files[0];
  //   } else {
  //     this.logo = null;
  //   }
  // }

  

  ngOnInit(): void {

    this.loadUsers();
    this.loadCompanies();
    this.loadCountries();
    this.loadCurrencies();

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

               
                this.hasAddPermission = this.checkGroupPermission('add_company', groupPermissions);
                console.log('Has add permission:', this.hasAddPermission);
                
                this.hasEditPermission = this.checkGroupPermission('change_company', groupPermissions);
                console.log('Has edit permission:', this.hasEditPermission);
  
               this.hasDeletePermission = this.checkGroupPermission('delete_company', groupPermissions);
               console.log('Has delete permission:', this.hasDeletePermission);
  

                this.hasViewPermission = this.checkGroupPermission('view_company', groupPermissions);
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

     iscreateLoanApp: boolean = false;


     onlyFirstDayFilter = (d: Date | null): boolean => {

      const date = d || new Date();
    
      // Enable ONLY 1st day
      return date.getDate() === 1;
    };


     openPopus(){
      this.dialog.open(SchemaCreationComponent,{
        width:'80%',
        height:'700px',
      })
    }
    
      closeapplicationModal():void{
        this.iscreateLoanApp = false;

      }


             

showEditBtn: boolean = false;
isEditModalOpen: boolean = false;
editAsset: any = {}; 
  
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
this.Schemas.forEach(employee => employee.selected = this.allSelecteds);

}


// openEditModal(asset: any): void {
// this.editAsset = { ...asset }; // copy asset data
// this.isEditModalOpen = true;
// }


openEditModal(asset: any): void {
  // Deep copy to avoid reference issues
  this.editAsset = { ...asset };

  // ============================================================
  // FIX 1: Map COUNTRY NAME (string) to COUNTRY ID (number)
  // ============================================================
  if (this.editAsset.country) {
    const matchedCountry = this.countries.find(
      (c: any) => c.country_name === this.editAsset.country
    );
    if (matchedCountry) {
      this.editAsset.country = Number(matchedCountry.id);
      this.editAsset.timezone = matchedCountry.timezone || this.editAsset.timezone;
    }
  }

  // ============================================================
  // FIX 2: Map CURRENCY NAME (string) to CURRENCY ID (number)
  // ============================================================
  let currencyId: number | null = null;

  // Try from currency_details first (but it has no id in your API!)
  // So we match by currency_name instead
  if (this.editAsset.currency_details && this.editAsset.currency_details.currency_name) {
    const matchedCurrency = this.Currencies.find(
      (c: any) => c.currency_name === this.editAsset.currency_details.currency_name
    );
    if (matchedCurrency) {
      currencyId = Number(matchedCurrency.id);
    }
  }
  
  // Fallback: try direct currency field (string name like "Dirham")
  if (!currencyId && this.editAsset.currency) {
    const matchedCurrency = this.Currencies.find(
      (c: any) => c.currency_name === this.editAsset.currency
    );
    if (matchedCurrency) {
      currencyId = Number(matchedCurrency.id);
    }
  }

  // ============================================================
  // FIX 3: Map STATE NAME to STATE ID
  // ============================================================
  if (this.editAsset.country) {
    this.countryService.getStatesByCountryId(this.editAsset.country).subscribe(
      (result: any) => {
        this.states = result.states || [];
        this.state_label = result.state_label || 'State';

        // Map state name to state id
        if (this.editAsset.state && typeof this.editAsset.state === 'string') {
          const matchedState = this.states.find(
            (s: any) => s.state_name === this.editAsset.state
          );
          if (matchedState) {
            this.editAsset.state = Number(matchedState.id);
          }
        } else if (this.editAsset.state) {
          this.editAsset.state = Number(this.editAsset.state);
        }
      },
      (error) => {
        console.error('Error fetching states:', error);
        this.states = [];
      }
    );
  }

  // ============================================================
  // FIX 4: Set currency AFTER currencies are loaded
  // ============================================================
  // If Currencies already loaded, set now. Otherwise load them.
  if (this.Currencies && this.Currencies.length > 0) {
    if (currencyId) {
      this.editAsset.currency = currencyId;
    }
  } else {
    this.loadCurrencies(() => {
      // Re-try matching after currencies load
      if (!currencyId && this.editAsset.currency_details?.currency_name) {
        const matched = this.Currencies.find(
          (c: any) => c.currency_name === this.editAsset.currency_details.currency_name
        );
        if (matched) currencyId = Number(matched.id);
      }
      if (!currencyId && this.editAsset.currency) {
        const matched = this.Currencies.find(
          (c: any) => c.currency_name === this.editAsset.currency
        );
        if (matched) currencyId = Number(matched.id);
      }
      if (currencyId) {
        this.editAsset.currency = currencyId;
      }
    });
  }

  // If currencies already available, assign now
  if (this.Currencies.length > 0 && currencyId) {
    this.editAsset.currency = currencyId;
  }

  this.isEditModalOpen = true;
}

loadCurrenciesForCountry(countryId: number): void {
  this.countryService.getCurrencies().subscribe(
    (result: any) => {
      this.Currencies = result || [];
      // Re-assign currency to trigger change detection after currencies load
      if (this.editAsset.currency) {
        const currentCurrency = this.editAsset.currency;
        setTimeout(() => {
          this.editAsset.currency = Number(currentCurrency);
        }, 0);
      }
    },
    (error) => {
      console.error('Error fetching currencies:', error);
      this.Currencies = [];
    }
  );
}
closeEditModal(): void {
   this.isEditModalOpen = false;
     this.editAsset = {};
      }






    
    
    checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
    return groupPermissions.some(permission => permission.codename === codeName);
    }

       isLoading: boolean = false;
    

  //  registerCategory(): void {
  //   this.registerButtonClicked = true;
  
  //   if (!this.schema_name || !this.name || !this.logo || !this.country ) {
  //     let errorMessage = '';
  //     if (!this.schema_name) errorMessage += 'Location Name field is blank. ';
  //     if (!this.name) errorMessage += 'Name field is blank. ';
  //     if (!this.logo) errorMessage += 'Company Logo is blank. ';
  //     alert(errorMessage.trim());
  //     return; // Exit the function if validation fails
  //   }
  
  //   // Validation for spaces in the schema_name field
  //   const schemaNameHasSpaces = /\s/.test(this.schema_name);
  //   if (schemaNameHasSpaces) {
  //     alert('Schema name should not contain spaces.');
  //     return; // Exit the function if validation fails
  //   }
  
  //   // Prepare FormData
  //   const formData = new FormData();
  //   formData.append('schema_name', this.schema_name);
  //   formData.append('name', this.name);
  //   formData.append('owner', this.owner);
  //   formData.append('country', this.country);

  //   if (this.logo) {
  //     formData.append('logo', this.logo, this.logo.name);
  //   }

  //           this.isLoading = true;
  
  //   // Make API call
  //   this.userService.getSchema(formData).subscribe(
  //     (response) => {
  //        this.isLoading = false;
  //       console.log('Registration successful', response);
  //       alert('Location has been Registered!');
  //       window.location.reload();
  //     },
  //     (error) => {
  //                this.isLoading = false;
  //       console.error('Registration failed', error);
  // let errorMessage = 'Enter all required fields!';

  //     // ✅ Handle backend validation or field-specific errors
  //     if (error.error && typeof error.error === 'object') {
  //       const messages: string[] = [];
  //       for (const [key, value] of Object.entries(error.error)) {
  //         if (Array.isArray(value)) messages.push(`${key}: ${value.join(', ')}`);
  //         else if (typeof value === 'string') messages.push(`${key}: ${value}`);
  //         else messages.push(`${key}: ${JSON.stringify(value)}`);
  //       }
  //       if (messages.length > 0) errorMessage = messages.join('\n');
  //     } else if (error.error?.detail) {
  //       errorMessage = error.error.detail;
  //     }

  //     alert(errorMessage);
  //   }
  //   );
  // }




  async deleteSelectedLocationmaster() { 
  const selectedEmployeeIds = this.Schemas
    .filter(employee => employee.selected)
    .map(employee => employee.id);

  if (selectedEmployeeIds.length === 0) {
    alert('No Location selected for deletion.');
    return;
  }

  if ((await zConfirm('Are you sure you want to delete the selected  Company?'))) {

    let total = selectedEmployeeIds.length;
    let completed = 0;

    selectedEmployeeIds.forEach(categoryId => {
      this.employeeService.deleteLocations(categoryId).subscribe(
        () => {
          console.log(' Location deleted successfully:', categoryId);
          // Remove the deleted employee from the local list
          this.Locations = this.Locations.filter(employee => employee.id !== categoryId);

          completed++;

         if (completed === total) { 
          alert(' Company  deleted successfully');
          window.location.reload();
         }

        },
        (error) => {
          console.error('Error deleting Loan Repayment:', error);
          alert('Error deleting Company: ' + error.statusText);
        }
      );
    });
  }
}



// updateCompany(): void {
//   const selectedSchema = localStorage.getItem('selectedSchema');

//   if (!selectedSchema || !this.editAsset.id) {
//     alert('Missing schema or asset ID');
//     return;
//   }

//   const formData = new FormData();

//   // Append all fields
//   formData.append('name', this.editAsset.name);
//   formData.append('country', this.editAsset.country);
//   formData.append('state', this.editAsset.state);
//   formData.append('industry_type', this.editAsset.industry_type || '');
//   formData.append('address_line1', this.editAsset.address_line1 || '');
//   formData.append('address_line2', this.editAsset.address_line2 || '');
//   formData.append('financial_year_start_month', this.editAsset.financial_year_start_month);
//   formData.append('financial_year_start_day', this.editAsset.financial_year_start_day);

//   // ✅ Append file properly
//   if (this.selectedLogoFile) {
//     formData.append('logo', this.selectedLogoFile);
//   }

//   this.employeeService.updateCompany(this.editAsset.id, formData).subscribe(
//     (response) => {
//       alert('Company updated successfully!');
//       window.location.reload();
//       this.closeEditModal();
//     },
//     (error) => {
//       console.error('Error updating Company:', error);

//       let errorMsg = '';

//       if (error.error && typeof error.error === 'object') {
//         errorMsg = Object.keys(error.error)
//           .map(key => `${key}: ${error.error[key].join(', ')}`)
//           .join('\n');
//       } else {
//         errorMsg = error.message || 'Update failed';
//       }

//       alert(errorMsg);
//     }
//   );
// }


    selectedFile!: File | null;


  
  logoPreview: string | null = null;
  onFileSelected(event: any): void {
    this.selectedFile = event.target.files.length > 0 ? event.target.files[0] : null;
    if (this.logoPreview) { URL.revokeObjectURL(this.logoPreview); }
    this.logoPreview = this.selectedFile ? URL.createObjectURL(this.selectedFile) : null;   // v1.62.1 preview of the new logo
  }

  // updateCompany(): void {
  //   const selectedSchema = localStorage.getItem('selectedSchema');
  
  //   if (!selectedSchema || !this.editAsset.id) {
  //     alert('Missing schema or asset ID');
  //     return;
  //   }
  
  //   const formData = new FormData();
  
  //   formData.append('name', this.editAsset.name);
  //   formData.append('country', this.editAsset.country);
  //   formData.append('state', this.editAsset.state);
  //   formData.append('industry_type', this.editAsset.industry_type || '');
  //   formData.append('address_line1', this.editAsset.address_line1 || '');
  //   formData.append('address_line2', this.editAsset.address_line2 || '');
  //   formData.append('financial_year_start_month', this.editAsset.financial_year_start_month);
  //   formData.append('financial_year_start_day', this.editAsset.financial_year_start_day);
  
  //   // ✅ Append file ONLY if selected
  //   if (this.selectedFile) {
  //     formData.append('logo', this.selectedFile);
  //   }
  
  //   this.employeeService.updateCompany(this.editAsset.id, formData).subscribe(
  //     (response) => {
  //       alert('Company updated successfully!');
  //       window.location.reload();
  //       this.closeEditModal();
  //     },
  //     (error) => {
  //       console.error('Error updating Company:', error);
  
  //       let errorMsg = '';
  
  //       if (error.error && typeof error.error === 'object') {
  //         errorMsg = Object.keys(error.error)
  //           .map(key => `${key}: ${error.error[key].join(', ')}`)
  //           .join('\n');
  //       } else {
  //         errorMsg = error.message || 'Update failed';
  //       }
  
  //       alert(errorMsg);
  //     }
  //   );
  // }


  updateCompany(): void {

    const selectedSchema = localStorage.getItem('selectedSchema');
  
    if (!selectedSchema || !this.editAsset.id) {
      alert('Missing schema or asset ID');
      return;
    }
  
    const formData = new FormData();
  
    formData.append('name', this.editAsset.name);
    formData.append('country', this.editAsset.country);
    formData.append('currency', this.editAsset.currency || '');
    formData.append('state', this.editAsset.state || '');
  
    formData.append('timezone', this.editAsset.timezone || '');
    formData.append('city', this.editAsset.city || '');
     formData.append('pincode',this.editAsset.pincode || '');
    formData.append('employer_unique_id', this.editAsset.employer_unique_id || '');   // v1.20.2 WPS
    formData.append('bank_routing_code', this.editAsset.bank_routing_code || '');

  
    formData.append('industry_type', this.editAsset.industry_type || '');
  
    formData.append('address_line1', this.editAsset.address_line1 || '');
  
    formData.append('address_line2', this.editAsset.address_line2 || '');
  
    // formData.append('financial_year', this.editAsset.financial_year || '');

    if (this.editAsset.financial_year) {

  const formattedDate = zLocalIso(new Date(this.editAsset.financial_year));   // v1.73.4 local day (was the UTC day: one day early)

    formData.append('financial_year', formattedDate);

}

  
    // Upload logo only if selected
    if (this.selectedFile) {
      formData.append('logo', this.selectedFile);
    }
  
    this.employeeService.updateCompany(this.editAsset.id, formData).subscribe(
  
      (response) => {
  
        alert('Company updated successfully!');
  
        window.location.reload();
  
        this.closeEditModal();
  
      },
  
      (error) => {
  
        console.error('Error updating Company:', error);
  
        let errorMsg = '';
  
        if (error.error && typeof error.error === 'object') {
  
          errorMsg = Object.keys(error.error)
            .map(key => `${key}: ${error.error[key].join(', ')}`)
            .join('\n');
  
        } else {
  
          errorMsg = error.message || 'Update failed';
  
        }
  
        alert(errorMsg);
      }
    );
  }

// onCountryChange(): void {
//   if (this.editAsset.country !== undefined) {
//     this.loadStatesByCountry();
//   }
// }

// onCountryChange(): void {

//   if (this.editAsset.country !== undefined) {

//     this.loadStatesByCountry();

//     // Find selected country
//     const selectedCountry = this.countries.find(
//       (c: any) => c.id == this.editAsset.country
//     );

//     // Set timezone automatically
//     if (selectedCountry) {
//       this.editAsset.timezone = selectedCountry.timezone;
//     } else {
//       this.editAsset.timezone = '';
//     }
//   }
// }


onCountryChange(): void {
  if (this.editAsset.country !== undefined) {
    // Load states for new country
    this.loadStatesByCountry();

    // Find selected country object
    const selectedCountry = this.countries.find(
      (c: any) => Number(c.id) === Number(this.editAsset.country)
    );

    if (selectedCountry) {
      // Update timezone
      this.editAsset.timezone = selectedCountry.timezone || '';

      // Update currencies from country data (if available)
      if (selectedCountry.currency && selectedCountry.currency.length > 0) {
        this.Currencies = selectedCountry.currency;
        // Auto-select first currency
        this.editAsset.currency = this.Currencies[0].id;
      } else {
        // Fallback: load all currencies
        this.loadCurrencies(() => {
          // Optionally auto-select if only one matches country
        });
      }

      // Clear state when country changes
      this.editAsset.state = '';
    } else {
      this.editAsset.timezone = '';
      this.Currencies = [];
      this.editAsset.currency = '';
      this.states = [];
      this.editAsset.state = '';
    }
  }
}

states: any[] = [];
state_label: string = ''; // For dynamically storing state_label


loadStatesByCountry(): void {
  this.countryService.getStatesByCountryId(this.editAsset.country!).subscribe(
    (result: any) => {
      console.log('State Response:', result);
      this.states = result.states; // Accessing the 'states' array
      this.state_label = result.state_label; // Accessing the dynamic state label
    },
    (error) => {
      console.error('Error fetching states:', error);
    }
  );
}


onStateChange(event: any): void {
  this.editAsset.state = Number(event);
}



loadCurrencies(callback?: () => void): void {
  this.countryService.getCurrencies().subscribe(
    (result: any) => {
      this.Currencies = result || [];
      console.log('Currencies loaded:', this.Currencies);
      if (callback) {
        callback();
      }
    },
    (error) => {
      console.error('Error fetching Currencies:', error);
      this.Currencies = [];
      if (callback) callback();
    }
  );
}







  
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

  loadUsers(): void {
    this.userService.getUsers().subscribe(
      (result: any) => {
        this.users = result;
      },
      (error) => {
        console.error('Error fetching countries:', error);
      }
    );
  }


  loadCompanies(): void { 
    this.companyRegistrationService.getCompany().subscribe(
      (result: any) => {
        this.Schemas = result;
        console.log(' fetching Companies:');

      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }


  // logo view

  selectedLogoFile: File | null = null;






triggerLogoInput(): void {
  this.fileInput.nativeElement.click();
}

onLogoSelected(event: any) {
  const file = event.target.files[0];
  if (file) {
    this.selectedLogoFile = file;
  }
}

getFileName(fileUrl: string): string {
  return fileUrl?.split('/').pop() || 'Existing File';
}

  // v1.67.9 (screens) item 18: Edit in the new-design drawer (same fields and the same save as the old window)
  private zRouter = inject(Router);
  async zEditCompany(row: any): Promise<void> { await zFormThenReload(COMPANY_FORM, { id: row.id }); }
  /** v1.67.9 (screens): a company is deleted on Choose a company (a backup is made first) – the row says so and goes there */
  async zDeleteCompany(row: any): Promise<void> {
    if (await zConfirm(i18nT('A company is deleted from Choose a company › ⋯ › Delete company (a backup is made first and it is kept 30 days). Open Choose a company?'))) {
      this.zRouter.navigateByUrl('/schema-selection');
    }
  }
  industryText(code: string): string {
    return ({ IT: 'Information Technology', HC: 'Healthcare', FIN: 'Finance', EDU: 'Education', MFG: 'Manufacturing', CON: 'Construction and engineering',
      OG: 'Oil and gas', RET: 'Retail', PM: 'Property management', OTH: 'General' } as Record<string, string>)[code] || code || '';
  }

  /** v1.62.0 ui: Delete on the row – this row only, through the screen's own delete (its confirmation and API call) */
  zDeleteRow(row: any): void {
    for (const v of Object.values(this as any)) { if (Array.isArray(v)) { for (const r of v) { if (r && typeof r === 'object' && r !== row && (r as any).selected) { (r as any).selected = false; } } } }
    row.selected = true;
    (this as any).deleteSelectedLocationmaster();
  }
}
