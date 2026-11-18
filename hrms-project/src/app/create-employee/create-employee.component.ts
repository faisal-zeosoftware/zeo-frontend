import { ZEmpSalaryFieldsComponent } from '../org-structure/z-emp-salary-fields.component';
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { ZEmpOrgFieldsComponent } from '../org-structure/z-emp-org-fields.component';   // v1.12.0
import { ZEmpProfileFieldsComponent } from '../employee-profile/z-emp-profile-fields.component';   // v1.13.0
import { EmployeeProfileService } from '../employee-profile/employee-profile.service';            // v1.13.0
import { OrgSettingsService } from '../org-structure/org-settings.service';
import { ZEmpFieldsComponent } from '../shared-ui/z-emp-fields.component';  // v1.12.0
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../user.service';
import { HttpErrorResponse } from '@angular/common/http';
import { CountryService } from '../country.service';
import { HttpClient } from '@angular/common/http';
import { CompanyRegistrationService } from '../company-registration.service';
import { AuthenticationService } from '../login/authentication.service';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { EmployeeService } from '../employee-master/employee.service';
import { EmployeeFamilyComponent } from '../employee-family/employee-family.component';
import { SuccesModalComponent } from '../succes-modal/succes-modal.component';
import { zToast } from '../shared-ui/z-toast';   // v1.19.0
import { i18nT } from '../shared-ui/i18n-core';
import { ErService, erPage } from '../employee-record/er.service';   // v1.19.0
import { throwError } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { EmployeeAddMoreFieldComponent } from '../employee-add-more-field/employee-add-more-field.component';
import { environment } from '../../environments/environment';
import { UserMasterService } from '../user-master/user-master.service';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { cpText } from '../shared-ui/country-pack.service';   // v1.14.0

@Component({
  selector: 'app-create-employee',
  templateUrl: './create-employee.component.html',
  styleUrl: './create-employee.component.css'
})
export class CreateEmployeeComponent implements OnInit {
  // v1.12.0: location / division / section / cost centre / grade / position / employment type (when switched on)
  @ViewChild('orgFields') orgFields?: ZEmpOrgFieldsComponent;
  @ViewChild('salaryFields') salaryFields?: ZEmpSalaryFieldsComponent;   // v1.73.8
  editingId(): string | null { return this.route?.snapshot?.paramMap?.get('id') || null; }
  @ViewChild('profileFields') profileFields?: ZEmpProfileFieldsComponent;   // v1.13.0 title / name in Arabic / preferred name
  private profileSvc = inject(EmployeeProfileService);
  emp_middle_name = '';      // v1.13.0
  autoCode = false;          // v1.13.0 employee code numbering on for the chosen branch
  nextCode = '';

  /** v1.13.0: is the employee code filled on save for this branch? (Employee master → Employee code numbering) */
  checkAutoCode(): void {
    this.profileSvc.get<any>('code-settings/next/', this.emp_branch_id ? `&branch=${this.emp_branch_id}` : '')
      .then(r => { this.autoCode = !!r?.enabled; this.nextCode = r?.next_code || ''; })
      .catch(() => { this.autoCode = false; this.nextCode = ''; });
  }
  readonly orgSettings = inject(OrgSettingsService);

  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local


  selectedFile!: File | null;

  selectedDeparmentsecId: any | undefined;
  countries: any[] = [];
  states: any[] = [];
  companies: any[] = [];
  branches: any[] = [];
  departments: any[] = [];
  designations: any[] = [];
  catogories: any[] = [];
  languages: any[] = [];
  Religions: any[] = [];
  Nationations: any[] = [];


  state_label: string = ''; // For dynamically storing state_label



  registerButtonClicked = false;


  emp_code: any = '';
  temp_emp_code: string | null = null;

  emp_first_name: string = '';
  emp_last_name: string = '';
  emp_gender: any = '';

  emp_date_of_birth: any = '';
  emp_personal_email: any = '';
  emp_company_email: any = '';

  emp_mobile_number_1: any = '';
  emp_mobile_number_2: any = '';
  emp_city: any = '';

  emp_permenent_address: any = '';
  emp_present_address: any = '';
  emp_relegion: any = '';
  emp_blood_group: any = '';
  emp_nationality: any = '';
  emp_marital_status: any = '';
  emp_father_name: any = '';
  emp_mother_name: any = '';
  emp_posting_location: any = '';

  emp_country_id: any = '';
  countryService: any = '';
  emp_state_id: any = '';
  emp_company_id: any = '';
  emp_branch_id: any = '';
  emp_dept_id: any = '';
  emp_desgntn_id: any = '';
  emp_ctgry_id: any = '';
  attendance_source: string = 'manual';
  barcode_number: string = '';
  emp_languages: any = '';
  emp_date_of_confirmation: any = '';
  emp_joined_date: any = '';
  person_id: any = '';
  work_location: any = '';
  visa_location: any = '';
  approver: number | null = null;

  emp_profile_pic: string | undefined;

  is_ess: boolean = false;

  emp_status: boolean = true;
  is_active: boolean = true;

  employee: any;

  custom_fields: any[] = [];

  dropdownOptions: string[] = []; // Property to store the dropdown options




  // Initial field names
  empCodeFieldName: string = 'Employee Code';
  firstNameFieldName: string = 'First Name';
  isFirstNameMandatory: boolean = false; // Property to check if the field is mandatory



  lastNameFieldName: string = 'Last Name';
  emailFieldName: string = 'Email';
  dobFieldName: string = 'Date Of Birth';
  cmpnoFieldName: string = 'Company Number';
  pernoFieldName: string = 'Personal Number';
  peraddressFieldName: string = 'Permanent Address';
  preaddressFieldName: string = 'Present Address';
  cityFieldName: string = 'City';
  nationFieldName: string = 'Nationality';
  fatherFieldName: string = 'Father Name';
  motherFieldName: string = 'Mother Name';

  hiredFieldName: string = 'Joining Date';

  joinFieldName: string = 'Confirmation Date';




  isLastNameMandatory: boolean = false; // New property to store the checkbox state
  isGenderMandatory: boolean = false; // New property to store the checkbox state
  isEmailMandatory: boolean = false; // New property to store the checkbox state

  isCmpnoMandatory: boolean = false; // New property to store the checkbox state
  isPernoMandatory: boolean = false; // New property to store the checkbox state
  isPeraddMandatory: boolean = false; // New property to store the checkbox state
  isPresaddMandatory: boolean = false; // New property to store the checkbox state
  isCityMandatory: boolean = false; // New property to store the checkbox state
  isRelMandatory: boolean = false; // New property to store the checkbox state
  isBloodMandatory: boolean = false; // New property to store the checkbox state

  isNatMandatory: boolean = false; // New property to store the checkbox state
  isMariMandatory: boolean = false; // New property to store the checkbox state
  isFatherMandatory: boolean = false; // New property to store the checkbox state
  isMotherMandatory: boolean = false; // New property to store the checkbox state
  isLocationMandatory: boolean = false; // New property to store the checkbox state
  isLCountryMandatory: boolean = false; // New property to store the checkbox state
  isLBranchMandatory: boolean = false; // New property to store the checkbox state

  isLDepartmentMandatory: boolean = false; // New property to store the checkbox state
  isLDesignationMandatory: boolean = false; // New property to store the checkbox state
  isLCatogoryMandatory: boolean = false; // New property to store the checkbox state
  isHiringMandatory: boolean = false; // New property to store the checkbox state
  isreportingMandatory: boolean = false; // New property to store the checkbox state





  selectedDataType: string = 'Text Box'; // Default data type

  temp_emp_gender: string | null = null;
  temp_religion: string | null = null;


  genderDropdownOptions: string[] = [];

  genderDataType: string = 'Dropdown';   // Default data type for Gender

  genderFieldName: string = 'Gender';  // Initial Gender field name

  religionFieldName: string = 'Religion';
  selectedDataTypereligion: string = 'Text Box'; // Default data type
  dropdownValuesreligion: string = ''; // Property to store dropdown values as a comma-separated string
  ReligionDropdownOptions: string[] = [];  // Property to store the dropdown options

  bloodFieldName: string = 'Blood Group';
  selectedDataTypeblood: string = 'Text Box'; // Default data type
  dropdownValuesblood: string = ''; // Property to store dropdown values as a comma-separated string
  bloodDropdownOptions: string[] = [];  // Property to store the dropdown options
  temp_blood: string | null = null;


  maritalFieldName: string = 'Marital Status';
  temp_emp_marital: string | null = null;
  maritalDropdownOptions: string[] = [];
  maritalDataType: string = 'Dropdown';   // Default data type for Gender


  locationFieldName: string = 'Location';
  temp_emp_location: string | null = null;
  locationDropdownOptions: string[] = [];
  locationDataType: string = 'Dropdown';   // Default data type for Gender


  cntryFieldName: string = 'Country';
  temp_emp_cntry: string | null = null;
  cntryDropdownOptions: string[] = [];
  cntryDataType: string = 'Dropdown';   // Default data type for Gender


  brchFieldName: string = 'Branch';
  temp_emp_brch: string | null = null;
  brchDropdownOptions: string[] = [];
  brchDataType: string = 'Dropdown';   // Default data type for Gender

  deptFieldName: string = 'Department';
  temp_emp_dept: string | null = null;
  deptDropdownOptions: string[] = [];
  deptDataType: string = 'Dropdown';   // Default data type for Gender

  desFieldName: string = 'Designation';
  temp_emp_des: string | null = null;
  desDropdownOptions: string[] = [];
  desDataType: string = 'Dropdown';   // Default data type for Gender


  catFieldName: string = 'Category';
  temp_emp_cat: string | null = null;
  catDropdownOptions: string[] = [];
  catDataType: string = 'Dropdown';   // Default data type for Gender

  repoFieldName: string = 'Reporting Manager';
  temp_emp_repo: string | null = null;
  repoDropdownOptions: string[] = [];
  repoDataType: string = 'Dropdown';   // Default data type for Gender

  // dialog: any;


  isFirstNameFieldHidden: boolean = false; // New variable to track if the field is disabled
  isLasstNameFieldHidden: boolean = false;
  isGernderNameFieldHidden: boolean = false;
  isEmailNameFieldHidden: boolean = false;
  isCmpNoNameFieldHidden: boolean = false;
  isPerNoNameFieldHidden: boolean = false;
  isPermaddNameFieldHidden: boolean = false;
  isPresentaddNameFieldHidden: boolean = false;
  isCityFieldHidden: boolean = false;
  isReliFieldHidden: boolean = false;
  isBloodFieldHidden: boolean = false;
  isNationFieldHidden: boolean = false;
  isMaritalFieldHidden: boolean = false;
  isFatherFieldHidden: boolean = false;
  isMotherFieldHidden: boolean = false;
  isLocationFieldHidden: boolean = false;
  isCountryFieldHidden: boolean = false;
  isBranchFieldHidden: boolean = false;
  isDepartFieldHidden: boolean = false;
  isDesignationFieldHidden: boolean = false;
  isCatFieldHidden: boolean = false;
  isHireFieldHidden: boolean = false;



  ReadMore: boolean = true;


  //hiding info box
  visible: boolean = true;
  visibility: boolean = false;
  show: boolean = false;
  createem: boolean = true;



  constructor(private EmployeeService: EmployeeService,
    private CountryService: CountryService,

    private companyRegistrationService: CompanyRegistrationService,
    private http: HttpClient,
    private dialog: MatDialog,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthenticationService,
    private userService: UserMasterService,
    private DepartmentServiceService: DepartmentServiceService,
    private ref: MatDialogRef<CreateEmployeeComponent>,
    private er: ErService) { }

  // ------------------------------------------------------------ v1.19.0: save choices, error banner, duplicate check
  afterSave: 'open' | 'another' = 'open';
  t = i18nT;
  attention: { label: string; id?: string; section?: string }[] = [];
  dupes: { kind: string; label: string; matches: any[] }[] = [];
  private dupLabels: Record<string, string> = { mobile: 'mobile number', company_email: 'company e-mail', personal_email: 'personal e-mail',
    emirates_id: 'Emirates ID', passport_no: 'passport number' };
  async dupCheck(kind: string, value: any): Promise<void> {
    this.dupes = this.dupes.filter(d => d.kind !== kind);
    if (!value || String(value).trim().length < 4) { return; }
    try {
      const r: any = await this.er.get('employee-profile/api/duplicates/', { [kind]: String(value).trim() });
      if (r?.matches?.length) { this.dupes.push({ kind, label: this.dupLabels[kind] || kind, matches: r.matches }); }
    } catch { /* the check is only a hint */ }
  }
  openDupe(m: any): void { this.ref.close(); this.router.navigate([erPage(m.employee_id)]); }
  jump(a: { id?: string; section?: string }): void {
    if (a.section === 'basic') { this.basicSectionOpen = true; }
    if (a.section === 'personal') { this.personalSectionOpen = true; }
    setTimeout(() => {
      const el = a.id ? document.getElementById(a.id) : null;
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); (el as HTMLElement).focus(); el.classList.add('shake-error'); }
    }, 200);
  }
  private needs(list: { label: string; id?: string; section?: string }[]): void {
    this.attention = list;
    if (list.length) { this.jump(list[0]); setTimeout(() => document.getElementById('ce-attention')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0); }
  }
  private created(id: number, code: string, pending: Promise<any>[]): void {
    zToast(i18nT('Employee {0} added', [code || '']), 'ok');
    Promise.all(pending.map(p => p.catch(() => null))).then(() => {
      this.ref.close({ id });
      if (this.afterSave === 'another') {
        this.dialog.open(CreateEmployeeComponent, { width: 'min(1180px, 96vw)', maxWidth: '96vw', height: '90vh', panelClass: 'er-create-dialog' });
      } else {
        this.router.navigate([erPage(id)]);
      }
    });
  }


  //  onFileSelected(event: any): void {
  //   this.selectedFile = event.target.files[0];
  // }

  imagePreview: any;

  // onFileSelected(event: any): void {
  //   this.selectedFile = event.target.files.length > 0 ? event.target.files[0] : null;
  // }

  onFileSelected(event: any) {

    const file = event.target.files.length > 0 ? event.target.files[0] : null;
    this.selectedFile = file;   // v1.40.1: the photo was only previewed, never sent with the new employee

    if (file) {

      const reader = new FileReader();

      reader.onload = () => {
        this.imagePreview = reader.result;
      };

      reader.readAsDataURL(file);
    }
  }


  selectedEmployeeId: number | null = null;

  ngOnInit(): void {
    this.checkAutoCode();   // v1.13.0

    // Listen for sidebar changes so the dropdown updates instantly
    this.EmployeeService.selectedBranches$.subscribe(ids => {
      this.LoadBranch();
    });




    this.loadFieldNames();
    this.loadFieldDisplay();

    // Assuming you fetch the employee ID from a route or service
    const employeeId = this.route.snapshot.params['id'];
    this.loadEmployeeDetails(employeeId);
    this.selectedDataType = localStorage.getItem('selectedDataType') || this.selectedDataType;



    if (this.selectedDataType === 'Dropdown') {
      const savedDropdownValues = localStorage.getItem('dropdownValues');
      if (savedDropdownValues) {
        this.dropdownOptions = savedDropdownValues.split(','); // Convert comma-separated string to array
      }
    }

    this.genderDataType = localStorage.getItem('genderDataType') || this.genderDataType;

    if (this.genderDataType === 'Dropdown') {
      const savedGenderDropdownValues = localStorage.getItem('genderDropdownValues');
      if (savedGenderDropdownValues) {
        this.genderDropdownOptions = savedGenderDropdownValues.split(',');
      }
    }

    this.selectedDataTypereligion = localStorage.getItem('selectedDataTypereligion') || this.selectedDataTypereligion;

    if (this.selectedDataTypereligion === 'Dropdown') {
      const savedRegionDropdownValues = localStorage.getItem('dropdownValuesreligion');
      if (savedRegionDropdownValues) {
        this.ReligionDropdownOptions = savedRegionDropdownValues.split(','); // Convert comma-separated string to array
      }
    }


    this.selectedDataTypeblood = localStorage.getItem('selectedDataTypeblood') || this.selectedDataTypeblood;

    if (this.selectedDataTypeblood === 'Dropdown') {
      const savedBloodDropdownValues = localStorage.getItem('dropdownValuesblood');
      if (savedBloodDropdownValues) {
        this.bloodDropdownOptions = savedBloodDropdownValues.split(','); // Convert comma-separated string to array
      }
    }

    this.maritalDataType = localStorage.getItem('maritalDataType') || this.maritalDataType;

    if (this.maritalDataType === 'Dropdown') {
      const savedMaritalDropdownValues = localStorage.getItem('maritalDropdownValues');
      if (savedMaritalDropdownValues) {
        this.maritalDropdownOptions = savedMaritalDropdownValues.split(',');
      }
    }

    this.locationDataType = localStorage.getItem('locationDataType') || this.locationDataType;

    if (this.locationDataType === 'Dropdown') {
      const savedLocationDropdownValues = localStorage.getItem('locationDropdownValues');
      if (savedLocationDropdownValues) {
        this.locationDropdownOptions = savedLocationDropdownValues.split(',');
      }
    }



    this.cntryDataType = localStorage.getItem('cntryDataType') || this.cntryDataType;

    if (this.cntryDataType === 'Dropdown') {
      const savedcntryDropdownValues = localStorage.getItem('cntryDropdownValues');
      if (savedcntryDropdownValues) {
        this.cntryDropdownOptions = savedcntryDropdownValues.split(',');
      }
    }





    this.brchDataType = localStorage.getItem('brchDataType') || this.brchDataType;

    if (this.brchDataType === 'Dropdown') {
      const savedbrchDropdownValues = localStorage.getItem('brchDropdownValues');
      if (savedbrchDropdownValues) {
        this.brchDropdownOptions = savedbrchDropdownValues.split(',');
      }
    }



    this.repoDataType = localStorage.getItem('repoDataType') || this.repoDataType;

    if (this.repoDataType === 'Dropdown') {
      const savedrepoDropdownValues = localStorage.getItem('repoDropdownValues');
      if (savedrepoDropdownValues) {
        this.repoDropdownOptions = savedrepoDropdownValues.split(',');
      }
    }


    this.deptDataType = localStorage.getItem('deptDataType') || this.deptDataType;

    if (this.deptDataType === 'Dropdown') {
      const saveddeptDropdownValues = localStorage.getItem('deptDropdownValues');
      if (saveddeptDropdownValues) {
        this.deptDropdownOptions = saveddeptDropdownValues.split(',');
      }
    }

    this.desDataType = localStorage.getItem('desDataType') || this.desDataType;

    if (this.desDataType === 'Dropdown') {
      const saveddesDropdownValues = localStorage.getItem('desDropdownValues');
      if (saveddesDropdownValues) {
        this.desDropdownOptions = saveddesDropdownValues.split(',');
      }
    }

    this.catDataType = localStorage.getItem('catDataType') || this.catDataType;

    if (this.catDataType === 'Dropdown') {
      const savedcatDropdownValues = localStorage.getItem('catDropdownValues');
      if (savedcatDropdownValues) {
        this.catDropdownOptions = savedcatDropdownValues.split(',');
      }
    }

    this.loadCountries();
    this.loadReligoin();
    this.loadNationality();
    this.loadUsers();

    this.loadCompanies();
    // this.loadbranches();
    // this.loadDeparmentBranch();
    this.loadDepartments();
    this.loadDesignation();
    this.loadcatg();
    this.loadLanguages();

    this.loadFormFields();

    this.loadMandatoryField();


    this.route.params.subscribe(params => {
      this.employee = params['id'];
      // this.loadEmployeeDetails();
      // this.loadFamilyDetails();
      // this.loadQualification();
      // this.loadJobHistory();
      // this.loadEmpSkills();
      // this.loadEmpProgramSkills();



      // this.fetchEmployeeDocuments();
      // this.loadprogramlang();
      // this.loadMarprogramlang();
      // this.loadEmpMarkSkills();



    });

    const employeeIdParam = this.route.snapshot.paramMap.get('id');
    // this.loadFamilyDetails();


    if (employeeIdParam) {
      const employeeId = +employeeIdParam;

      // Fetch employee details
      this.EmployeeService.getEmployeeDetails(employeeId).subscribe(
        (details) => {
          this.employee = details;
          // this.cdr.detectChanges(); // Manually trigger change detection

        },
        (error) => {
          console.error('Failed to fetch employee details', error);
        }
      );
    } else {
      /* v1.56.1: no employee id yet (a new record or a hidden tab) – not an error */
    }


  }

  loadEmployeeDetails(employeeId: number): void {
    this.selectedEmployeeId = employeeId;
    // Load employee details using this ID
  }


  syncEmpCode(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_code field
    this.emp_code = selectedValue;


  }
  syncGender(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_gender = selectedValue;
  }

  syncReligion(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_relegion = selectedValue;
  }

  syncblood(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_blood_group = selectedValue;
  }

  syncMarital(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_marital_status = selectedValue;
  }

  synclocation(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_posting_location = selectedValue;
  }

  synccntry(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_country_id = selectedValue;
  }

  syncbrch(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_branch_id = selectedValue;
    this.checkAutoCode();   // v1.13.0
  }

  syncdept(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_dept_id = selectedValue;
  }


  syncdes(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_desgntn_id = selectedValue;
  }

  synccat(selectedValue: string): void {
    // Sync the selected value from the dropdown to the emp_gender field
    this.emp_ctgry_id = selectedValue;
  }



  basicSectionOpen: boolean = true;
  personalSectionOpen: boolean = false;


  // =========================
  // ACCORDION TOGGLE
  // =========================
  toggleSection(section: string): void {

    if (section === 'basic') {
      this.basicSectionOpen = !this.basicSectionOpen;
    }

    if (section === 'personal') {
      this.personalSectionOpen = !this.personalSectionOpen;
    }

  }


  // =========================
  // OPEN ACCORDION + SCROLL
  // =========================
  openSectionAndScroll(fieldId: string, section: string): void {

    // Open accordion section
    if (section === 'basic') {
      this.basicSectionOpen = true;
    }

    if (section === 'personal') {
      this.personalSectionOpen = true;
    }

    // Wait until accordion opens
    setTimeout(() => {

      const element = document.getElementById(fieldId);

      if (element) {

        // Smooth scroll
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });

        // Focus field
        (element as HTMLElement).focus();

        // Highlight effect
        element.classList.add('highlight-error');

        setTimeout(() => {
          element.classList.remove('highlight-error');
        }, 3000);

      }

    }, 200);

  }

  //   uploadEmployeeDocument(): void {
  //     this.registerButtonClicked = true;

  //     // List of required fields for validation
  //     const requiredFields = [
  //       { field: this.emp_code, fieldName: 'Employee Code' },
  //       { field: this.emp_date_of_birth, fieldName: 'Date of Birth' },
  //       { field: this.emp_branch_id, fieldName: 'Branch' },
  //       { field: this.emp_first_name, fieldName: this.firstNameFieldName, condition: this.isFirstNameMandatory },
  //       { field: this.emp_last_name, fieldName: this.lastNameFieldName, condition: this.isLastNameMandatory },
  //       { field: this.emp_gender, fieldName: this.genderFieldName, condition: this.isGenderMandatory },
  //       { field: this.emp_personal_email, fieldName: this.emailFieldName, condition: this.isEmailMandatory },
  //       { field: this.emp_mobile_number_1, fieldName: this.cmpnoFieldName, condition: this.isCmpnoMandatory },
  //       { field: this.emp_mobile_number_2, fieldName: this.pernoFieldName, condition: this.isPernoMandatory },
  //       { field: this.emp_present_address, fieldName: this.preaddressFieldName, condition: this.isPresaddMandatory },
  //       { field: this.emp_city, fieldName: this.cityFieldName, condition: this.isCityMandatory },
  //       { field: this.emp_country_id, fieldName: this.cntryFieldName, condition: this.isLCountryMandatory },
  //       { field: this.emp_dept_id, fieldName: this.deptFieldName, condition: this.isLDepartmentMandatory },
  //       { field: this.emp_date_of_confirmation, fieldName: this.hiredFieldName, condition: this.isHiringMandatory },
  //     ];



  //     // Validate required fields
  //     for (const field of requiredFields) {
  //       if (field.condition !== false && !field.field) {
  //         alert(`${field.fieldName} is required.`);
  //         return; // Stop execution if validation fails
  //       }
  //     }

  //     // Proceed to create FormData if all validations pass
  //     const formData = new FormData();
  //     if (this.selectedFile) {
  //       formData.append('emp_profile_pic', this.selectedFile);
  //     } else {
  //       formData.append('emp_profile_pic', '');
  //     }

  //     const selectedDate = new Date(this.emp_date_of_confirmation);
  //     const formattedDate = selectedDate.toISOString().split('T')[0]; // Converts to "YYYY-MM-DD"

  //     const joinedDate = new Date(this.emp_joined_date);
  //     const formattedJoinedDate = joinedDate.toISOString().split('T')[0];


  //     // Add fields to FormData
  //     formData.append('emp_code', this.emp_code);

  //     formData.append('emp_first_name', this.emp_first_name);
  //     formData.append('emp_last_name', this.emp_last_name);


  //     formData.append('emp_gender', this.emp_gender);
  //     formData.append('emp_date_of_birth', this.emp_date_of_birth);
  //     formData.append('emp_personal_email', this.emp_personal_email);
  //     formData.append('emp_mobile_number_1', this.emp_mobile_number_1);
  //     formData.append('emp_mobile_number_2', this.emp_mobile_number_2);

  //     formData.append('emp_city', this.emp_city);
  //     formData.append('emp_permenent_address', this.emp_permenent_address);
  //     formData.append('emp_present_address', this.emp_present_address);
  //     formData.append('emp_relegion', this.emp_relegion);
  //     formData.append('emp_blood_group', this.emp_blood_group);

  //     formData.append('emp_nationality', this.emp_nationality);
  //     formData.append('emp_marital_status', this.emp_marital_status);
  //     formData.append('emp_father_name', this.emp_father_name);
  //     formData.append('emp_mother_name', this.emp_mother_name);
  //     formData.append('emp_posting_location', this.emp_posting_location);

  //     // formData.append('emp_country_id', this.emp_country_id);
  //     // formData.append('emp_state_id', this.emp_state_id);


  //     formData.append('emp_company_id', this.emp_company_id);
  //     formData.append('emp_branch_id', this.emp_branch_id);
  //     formData.append('emp_dept_id', this.emp_dept_id);


  //     formData.append('person_id', this.person_id);
  //     formData.append('work_location', this.work_location);
  //     formData.append('visa_location', this.visa_location);
  //      if (this.approver !== null) {
  //       formData.append('emp_reporting_manager', this.approver.toString());
  //        }

  //     formData.append('emp_desgntn_id', this.emp_desgntn_id);
  //     formData.append('emp_ctgry_id', this.emp_ctgry_id);
  //     formData.append('emp_languages', this.emp_languages);

  //     // formData.append('emp_languages', JSON.stringify(this.emp_languages));
  //     // formData.append('emp_date_of_confirmation', this.emp_date_of_confirmation);
  //     formData.append('emp_date_of_confirmation', formattedDate);

  //     // formData.append('emp_joined_date', this.emp_joined_date);
  //     formData.append('emp_joined_date', formattedJoinedDate);

  //     formData.append('is_ess', this.is_ess ? '1' : '0');
  //     formData.append('emp_status', this.emp_status ? '1' : '0');
  //     formData.append('emp_ot_applicable', this.emp_ot_applicable.toString());

  //     formData.append('is_active', this.is_active.toString());

  //     const selectedSchema = localStorage.getItem('selectedSchema');
  //     if (!selectedSchema) {
  //       console.error('No schema selected.');
  //       alert('Please select a schema before proceeding.');
  //       return;
  //     }

  //     // Make the API call
  //     this.http.post(`${this.apiUrl}/employee/api/Employee/?schema=${selectedSchema}`, formData)
  //       .subscribe(
  //         (response: any) => {
  //           const createdEmployeeId = response.id; // Adjust based on your API response
  //           this.EmployeeService.setEmployeeId(createdEmployeeId);

  //           // Post custom field values
  //           this.postCustomFieldValues(createdEmployeeId);

  //           // Success modal
  //           const dialogRef = this.dialog.open(SuccesModalComponent, {
  //             width: '300px',
  //             data: {
  //               message: 'Employee created successfully!',
  //               emp_id: createdEmployeeId   // ✅ PASS IT
  //             }
  //           });



  //           dialogRef.afterClosed().subscribe(() => {
  //             console.log('The success modal was closed');
  //           });
  //         },

  // (error: HttpErrorResponse) => {
  //   console.error('Document upload failed', error);

  //   let errorMessage = 'Something went wrong.';

  //   if (error.error && typeof error.error === 'object') {
  //     const messages: string[] = [];

  //     for (const [key, value] of Object.entries(error.error)) {
  //       if (Array.isArray(value)) {
  //         // If it's an array (like DRF validation errors)
  //         messages.push(`${key}: ${value.join(', ')}`);
  //       } else if (typeof value === 'string') {
  //         // If it's a simple string message
  //         messages.push(`${key}: ${value}`);
  //       } else {
  //         // Fallback for unexpected structures
  //         messages.push(`${key}: ${JSON.stringify(value)}`);
  //       }
  //     }

  //     if (messages.length > 0) {
  //       errorMessage = messages.join('\n'); // Combine all messages with new lines
  //     }
  //   } else if (error.error?.detail) {
  //     // Handles backend responses like { "detail": "Something went wrong" }
  //     errorMessage = error.error.detail;
  //   }

  //   alert(`Registration failed!\n\n${errorMessage}`);
  // }

  //       );
  //   }


  uploadEmployeeDocument(): void {


    if (!this.isBranchLoaded) {

      alert("Please wait. Branches are loading.");

      return;
    }


    this.registerButtonClicked = true;

    // custom fields ticked "Mandatory" in the form designer
    // v1.12.0: only fields shown on this form (show on / show only if); the server checks them again
    const missingCustom = ZEmpFieldsComponent.missing(this.custom_fields, 'field_value', 'create');
    const badCustom = ZEmpFieldsComponent.problems(this.custom_fields, 'field_value', 'create');
    const orgMissing = this.orgFields?.problems() || [];   // v1.12.0 required organisation fields
    const extra = [...missingCustom.map((m: string) => ({ label: m + ' is required' })), ...badCustom.map((m: string) => ({ label: m })),
                   ...orgMissing.map((m: string) => ({ label: m }))];   // v1.19.0 one banner instead of alerts

    // ================================
    // REQUIRED FIELD VALIDATION
    // ================================

    const requiredFields = [

      // BASIC DETAILS
      {
        field: this.emp_code || (this.autoCode ? 'generated on save' : ''),   // v1.13.0: numbering fills it
        fieldName: 'Employee Code',
        section: 'basic',
        elementId: 'emp_code'
      },

      {
        field: this.emp_first_name,
        fieldName: 'First Name',
        section: 'basic',
        elementId: 'emp_first_name'
      },

      {
        field: this.emp_branch_id,
        fieldName: 'Branch',
        section: 'basic',
        elementId: 'emp_branch_id'
      },

      {
        field: this.emp_dept_id,
        fieldName: 'Department',
        section: 'basic',
        elementId: 'emp_dept_id'
      },

      {
        field: this.emp_desgntn_id,
        fieldName: 'Designation',
        section: 'basic',
        elementId: 'emp_desgntn_id'
      },

      // v1.12.0: not asked when employee categories are switched off in Organisation settings
      ...(this.orgSettings.categoriesOn() ? [{
        field: this.emp_ctgry_id,
        fieldName: 'Category',
        section: 'basic',
        elementId: 'emp_ctgry_id'
      }] : []),



      {
        field: this.emp_joined_date,
        fieldName: 'Join Date',
        section: 'basic',
        elementId: 'emp_joined_date'
      },

      // PERSONAL DETAILS
      {
        field: this.emp_nationality,
        fieldName: 'Nationality',
        section: 'personal',
        elementId: 'emp_nationality'
      }

    ];


    // ================================
    // VALIDATION + AUTO OPEN ACCORDION
    // ================================

    // v1.19.0: every missing field in one red banner ("N fields need attention"); the first one is opened and focused
    const missing = requiredFields.filter(item => !item.field || item.field === '' || item.field === null)
      .map(item => ({ label: i18nT('{0} is required', [i18nT(item.fieldName.charAt(0) + item.fieldName.slice(1).toLowerCase())]), id: item.elementId, section: item.section }));
    if (missing.length || extra.length) { this.needs([...missing, ...extra]); return; }
    this.attention = [];

    // ================================
    // FORM DATA
    // ================================

    const formData = new FormData();

    // v1.12.0: custom field values go with the employee; the server checks them (mandatory, type, rules)
    // before the employee is saved and stores them right after it
    const customValues: Record<string, any> = {};
    (this.custom_fields || []).forEach((f: any) => {
      const v = f.field_value;
      if (v === undefined || v === null || (typeof v === 'string' && !v.trim())) { return; }
      customValues[f.emp_custom_field] = f.data_type === 'checkbox' ? (v === true || /^(yes|true|1)$/i.test(String(v)) ? 'Yes' : 'No') : (Array.isArray(v) ? v.join(', ') : v);
    });
    formData.append('custom_fields', JSON.stringify(customValues));

    // PROFILE PIC
    if (this.selectedFile) {
      formData.append('emp_profile_pic', this.selectedFile);
    } else {
      formData.append('emp_profile_pic', '');
    }

    // DATE FORMAT
    // DATE FORMAT
    let formattedDate = '';
    if (this.emp_date_of_confirmation && this.emp_date_of_confirmation !== '') {
      const selectedDate = new Date(this.emp_date_of_confirmation);
      if (!isNaN(selectedDate.getTime())) {
        formattedDate = zLocalIso(selectedDate);
      }
    }

    let formattedJoinedDate = '';
    if (this.emp_joined_date && this.emp_joined_date !== '') {
      const joinedDate = new Date(this.emp_joined_date);
      if (!isNaN(joinedDate.getTime())) {
        formattedJoinedDate = zLocalIso(joinedDate);
      }
    }




    // ================================
    // APPEND FORM DATA
    // ================================

    formData.append('emp_code', this.emp_code || '');

    formData.append('emp_first_name', this.emp_first_name || '');
    formData.append('emp_middle_name', this.emp_middle_name || '');   // v1.13.0
    formData.append('emp_last_name', this.emp_last_name || '');

    formData.append('emp_gender', this.emp_gender || '');
    formData.append('emp_date_of_birth', this.emp_date_of_birth || '');

   // Personal Email
formData.append(
  'emp_personal_email',
  this.emp_personal_email || ''
);

// Company Email - ADD THIS
formData.append(
  'emp_company_email',
  this.emp_company_email || ''
);

    formData.append('emp_mobile_number_1', this.emp_mobile_number_1 || '');
    formData.append('emp_mobile_number_2', this.emp_mobile_number_2 || '');

    formData.append('emp_city', this.emp_city || '');
    // v1.13.0: country / state are saved again
    formData.append('emp_country_id', this.emp_country_id || '');
    formData.append('emp_state_id', this.emp_state_id || '');

    formData.append('emp_permenent_address', this.emp_permenent_address || '');
    formData.append('emp_present_address', this.emp_present_address || '');

    formData.append('emp_relegion', this.emp_relegion || '');
    formData.append('emp_blood_group', this.emp_blood_group || '');

    formData.append('emp_nationality', this.emp_nationality || '');

    formData.append('emp_marital_status', this.emp_marital_status || '');

    formData.append('emp_father_name', this.emp_father_name || '');
    formData.append('emp_mother_name', this.emp_mother_name || '');

    // v1.13.0: emp_posting_location / emp_company_id are not employee fields (work location / branch are) – not sent

    if (!this.branches || this.branches.length === 0) {
      alert("Branches are still loading. Please wait.");
      return;
    }

    console.log("emp_branch_id:", this.emp_branch_id);
    console.log("branches:", this.branches);
    console.log("selectedBranchIds:", JSON.parse(localStorage.getItem('selectedBranchIds') || '[]'));
    console.log("selectedSchema:", localStorage.getItem('selectedSchema'));

    const branchExists = this.branches.some(
      branch => Number(branch.id) === Number(this.emp_branch_id)
    );

    if (!branchExists) {
      console.log("Current Branch:", this.emp_branch_id);
      console.log("Available Branches:", this.branches);

      alert("Selected branch is invalid. Please select the branch again.");

      // Optional: automatically select the first available branch
      this.emp_branch_id = this.branches[0].id;

      return;
    }

    formData.append('emp_branch_id', this.emp_branch_id || '');

    formData.append('emp_dept_id', this.emp_dept_id || '');

    formData.append('emp_desgntn_id', this.emp_desgntn_id || '');

    formData.append('emp_ctgry_id', this.emp_ctgry_id || '');

    formData.append('attendance_source', this.attendance_source);
    if ((this.barcode_number || '').trim()) { formData.append('barcode_number', this.barcode_number.trim()); }

    formData.append('person_id', this.person_id || '');

    formData.append('work_location', this.work_location || '');

    formData.append('visa_location', this.visa_location || '');

    if (this.approver !== null) {
      formData.append(
        'emp_reporting_manager',
        this.approver.toString()
      );
    }

    // v1.13.0: emp_languages is not an employee field (languages are skills) – not sent

    formData.append(
      'emp_date_of_confirmation',
      formattedDate || ''
    );

    formData.append(
      'emp_joined_date',
      formattedJoinedDate || ''
    );

    formData.append(
      'is_ess',
      this.is_ess ? '1' : '0'
    );

    // "Employee Is Active" on the form is the employee's status (is_active itself is set by the server)
    formData.append(
      'emp_status',
      this.is_active ? '1' : '0'
    );

    formData.append(
      'emp_ot_applicable',
      this.emp_ot_applicable.toString()
    );

    formData.append(
      'is_active',
      this.is_active.toString()
    );


    // ================================
    // SCHEMA CHECK
    // ================================

    const selectedSchema = localStorage.getItem('selectedSchema');

    if (!selectedSchema) {

      alert('Please select a schema before proceeding.');

      return;
    }


    // ================================
    // API CALL
    // ================================

    this.http.post(
      `${this.apiUrl}/employee/api/Employee/?schema=${selectedSchema}`,
      formData
    )
      .subscribe(

        (response: any) => {

          const createdEmployeeId = response.id;

          this.EmployeeService.setEmployeeId(createdEmployeeId);

          // custom field values were saved with the employee (v1.12.0)

          // v1.12.0: organisation fields; v1.13.0: title / name in Arabic / preferred name (saved once the employee exists)
          const pending: Promise<any>[] = [];
          const org = this.orgFields?.save(createdEmployeeId).then(problem => {
            if (problem) { zToast('The employee was saved, but not the organisation details: ' + problem + ' Correct them on the employee.', 'err'); }
          });
          const prof = this.profileFields?.save(createdEmployeeId).then(problem => {
            if (problem) { zToast('The employee was saved, but not the name in Arabic / title: ' + problem + cpText(' Correct it on the UAE documents section.'), 'err'); }
          });
          const sal = this.salaryFields?.save(createdEmployeeId).then(problem => {   // v1.73.8
            if (problem) { zToast('The employee was saved, but not the salary: ' + problem + ' Enter it on Employee salary.', 'err'); }
          });
          if (sal) { pending.push(sal); }
          if (org) { pending.push(org); }
          if (prof) { pending.push(prof); }
          if (response?.emp_code && !this.emp_code) { this.emp_code = response.emp_code; }
          // v1.19.0: toast, then open the new employee (or a fresh form) instead of the success pop-up
          this.created(createdEmployeeId, response?.emp_code || this.emp_code, pending);
        },

        (error: HttpErrorResponse) => {

          console.error('Document upload failed', error);

          let errorMessage = 'Something went wrong.';

          if (error.error && typeof error.error === 'object') {

            const messages: string[] = [];

            for (const [key, value] of Object.entries(error.error)) {

              if (Array.isArray(value)) {

                messages.push(`${key}: ${value.join(', ')}`);

              } else if (typeof value === 'string') {

                messages.push(`${key}: ${value}`);

              } else {

                messages.push(`${key}: ${JSON.stringify(value)}`);

              }

            }

            if (messages.length > 0) {
              errorMessage = messages.join('\n');
            }

          } else if (error.error?.detail) {

            errorMessage = error.error.detail;

          }

          // v1.19.0: the problems in the banner, each under its field name
          const fe = ErService.fieldErrors(error);
          const list = Object.keys(fe).length ? Object.entries(fe).map(([k, v]) => ({ label: `${k.replace(/^emp_|_id$/g, '').replace(/_/g, ' ')}: ${v}`, id: k }))
                                              : [{ label: errorMessage }];
          this.needs(list);
          zToast('The employee was not saved. ' + (list.length === 1 ? list[0].label : `${list.length} fields need attention.`), 'err');

        }

      );

  }







  postCustomFieldValues(empMasterId: number): void {
    const selectedSchema = localStorage.getItem('selectedSchema');
    // only fields the user filled in; the API stores the value under the field name
    const filled = (this.custom_fields || []).filter((f: any) => f.field_value !== undefined && f.field_value !== null && String(f.field_value).trim() !== '');
    const errors: string[] = [];
    let pending = filled.length;
    filled.forEach((field: any) => {
      const fieldValue = {
        emp_custom_field: field.emp_custom_field,
        field_value: field.data_type === 'checkbox' ? (field.field_value ? 'Yes' : 'No') : field.field_value,
        emp_master: empMasterId,
      };
      this.http.post(`${this.apiUrl}/employee/api/custom-field-value/?schema=${selectedSchema}`, fieldValue).subscribe({
        next: () => { if (--pending === 0 && errors.length) { alert('Employee saved, but some custom fields were not:\n' + errors.join('\n')); } },
        error: (error: HttpErrorResponse) => {
          const e = error.error; errors.push(`${field.emp_custom_field}: ${e ? Object.values(e).flat().join(' ') : 'not saved'}`);
          if (--pending === 0) { alert('Employee saved, but some custom fields were not:\n' + errors.join('\n')); }
        },
      });
    });
  }


  updateFieldNames(): void {
    // Save updated field names to localStorage
    localStorage.setItem('empCodeFieldName', this.empCodeFieldName);
    localStorage.setItem('firstNameFieldName', this.firstNameFieldName);

    // You can also add logic here to inform the user that the update was successful
    console.log('Field names updated:', this.empCodeFieldName, this.firstNameFieldName);
  }

  loadFieldNames(): void {
    // Load field names from localStorage
    const savedEmpCodeFieldName = localStorage.getItem('empCodeFieldName');
    const savedFirstNameFieldName = localStorage.getItem('firstNameFieldName');
    const savedLastNameFieldName = localStorage.getItem('lastNameFieldName');
    const savedemailFieldName = localStorage.getItem('emailFieldName');
    const saveddobFieldName = localStorage.getItem('dobFieldName');
    const savedcmpnoFieldName = localStorage.getItem('cmpnoFieldName');
    const savedpernoFieldName = localStorage.getItem('pernoFieldName');

    const savedperaddressFieldName = localStorage.getItem('peraddressFieldName');
    const savedpreaddressFieldName = localStorage.getItem('preaddressFieldName');
    const savedcityFieldName = localStorage.getItem('cityFieldName');

    const savednationFieldName = localStorage.getItem('nationFieldName');

    const savedIsFirstNameMandatory = localStorage.getItem('isFirstNameMandatory');
    if (savedIsFirstNameMandatory) {
      this.isFirstNameMandatory = JSON.parse(savedIsFirstNameMandatory);
    }


    // Load field names from localStorage
    const savedGenderFieldName = localStorage.getItem('genderFieldName');
    if (savedGenderFieldName) {
      this.genderFieldName = savedGenderFieldName;
    }

    // Load field names from localStorage
    const savedMaritalFieldName = localStorage.getItem('maritalFieldName');
    if (savedMaritalFieldName) {
      this.maritalFieldName = savedMaritalFieldName;
    }


    if (savedEmpCodeFieldName) {
      this.empCodeFieldName = savedEmpCodeFieldName;
    }
    if (savedFirstNameFieldName) {
      this.firstNameFieldName = savedFirstNameFieldName;
    }
    if (savedLastNameFieldName) {
      this.lastNameFieldName = savedLastNameFieldName;
    }
    if (savedemailFieldName) {
      this.emailFieldName = savedemailFieldName;
    }
    if (saveddobFieldName) {
      this.dobFieldName = saveddobFieldName;
    }
    if (savedcmpnoFieldName) {
      this.cmpnoFieldName = savedcmpnoFieldName;
    }
    if (savedpernoFieldName) {
      this.pernoFieldName = savedpernoFieldName;
    }
    if (savedperaddressFieldName) {
      this.peraddressFieldName = savedperaddressFieldName;
    }

    if (savedpreaddressFieldName) {
      this.preaddressFieldName = savedpreaddressFieldName;
    }

    if (savedcityFieldName) {
      this.cityFieldName = savedcityFieldName;
    }

    if (savednationFieldName) {
      this.nationFieldName = savednationFieldName;
    }

    const savedReligionFieldName = localStorage.getItem('religionFieldName');
    if (savedReligionFieldName) {
      this.religionFieldName = savedReligionFieldName;
    }

    const savedBloodFieldName = localStorage.getItem('bloodFieldName');
    if (savedBloodFieldName) {
      this.bloodFieldName = savedBloodFieldName;
    }


    const savedfatherFieldName = localStorage.getItem('fatherFieldName');
    if (savedfatherFieldName) {
      this.fatherFieldName = savedfatherFieldName;
    }

    const savedmotherFieldName = localStorage.getItem('motherFieldName');
    if (savedmotherFieldName) {
      this.motherFieldName = savedmotherFieldName;
    }

    // Load field names from localStorage
    const savedLocationFieldName = localStorage.getItem('locationFieldName');
    if (savedLocationFieldName) {
      this.locationFieldName = savedLocationFieldName;
    }

    // Load field names from localStorage
    const savedcntryFieldName = localStorage.getItem('cntryFieldName');
    if (savedcntryFieldName) {
      this.cntryFieldName = savedcntryFieldName;
    }

    // Load field names from localStorage
    const savedbrchFieldName = localStorage.getItem('brchFieldName');
    if (savedbrchFieldName) {
      this.brchFieldName = savedbrchFieldName;
    }





    // Load field names from localStorage
    const saveddeptFieldName = localStorage.getItem('deptFieldName');
    if (saveddeptFieldName) {
      this.deptFieldName = saveddeptFieldName;
    }

    // Load field names from localStorage
    const saveddesFieldName = localStorage.getItem('desFieldName');
    if (saveddesFieldName) {
      this.desFieldName = saveddesFieldName;
    }



    // Load field names from localStorage
    const savedcatFieldName = localStorage.getItem('catFieldName');
    if (savedcatFieldName) {
      this.catFieldName = savedcatFieldName;
    }

    // Load field names from localStorage
    const savedrepoFieldName = localStorage.getItem('repoFieldName');
    if (savedrepoFieldName) {
      this.repoFieldName = savedrepoFieldName;
    }

    const savedhiredFieldName = localStorage.getItem('hiredFieldName');
    if (savedhiredFieldName) {
      this.hiredFieldName = savedhiredFieldName;
    }

    const savedjoinFieldName = localStorage.getItem('joinFieldName');
    if (savedjoinFieldName) {
      this.joinFieldName = savedjoinFieldName;
    }
  }
  loadMandatoryField(): void {

    const savedIsFirstNameMandatory = localStorage.getItem('isFirstNameMandatory');
    if (savedIsFirstNameMandatory) {
      this.isFirstNameMandatory = JSON.parse(savedIsFirstNameMandatory);
    }

    const savedFirstNameFieldVisibility = localStorage.getItem('isFirstNameFieldHidden');
    if (savedFirstNameFieldVisibility) {
      this.isFirstNameFieldHidden = JSON.parse(savedFirstNameFieldVisibility);
    }

    const isLastNameMandatory = localStorage.getItem('isLastNameMandatory');
    if (isLastNameMandatory) {
      this.isLastNameMandatory = JSON.parse(isLastNameMandatory);
    }

    const isGenderMandatory = localStorage.getItem('isGenderMandatory');
    if (isGenderMandatory) {
      this.isGenderMandatory = JSON.parse(isGenderMandatory);
    }

    const isEmailMandatory = localStorage.getItem('isEmailMandatory');
    if (isEmailMandatory) {
      this.isEmailMandatory = JSON.parse(isEmailMandatory);
    }

    const isCmpnoMandatory = localStorage.getItem('isCmpnoMandatory');
    if (isCmpnoMandatory) {
      this.isCmpnoMandatory = JSON.parse(isCmpnoMandatory);
    }

    const isPernoMandatory = localStorage.getItem('isPernoMandatory');
    if (isPernoMandatory) {
      this.isPernoMandatory = JSON.parse(isPernoMandatory);
    }

    const isPeraddMandatory = localStorage.getItem('isPeraddMandatory');
    if (isPeraddMandatory) {
      this.isPeraddMandatory = JSON.parse(isPeraddMandatory);
    }

    const isPresaddMandatory = localStorage.getItem('isPresaddMandatory');
    if (isPresaddMandatory) {
      this.isPresaddMandatory = JSON.parse(isPresaddMandatory);
    }

    const isCityMandatory = localStorage.getItem('isCityMandatory');
    if (isCityMandatory) {
      this.isCityMandatory = JSON.parse(isCityMandatory);
    }

    const isRelMandatory = localStorage.getItem('isRelMandatory');
    if (isRelMandatory) {
      this.isRelMandatory = JSON.parse(isRelMandatory);
    }

    const isBloodMandatory = localStorage.getItem('isBloodMandatory');
    if (isBloodMandatory) {
      this.isBloodMandatory = JSON.parse(isBloodMandatory);
    }


    const isNatMandatory = localStorage.getItem('isNatMandatory');
    if (isNatMandatory) {
      this.isNatMandatory = JSON.parse(isNatMandatory);
    }
    const isMariMandatory = localStorage.getItem('isMariMandatory');
    if (isMariMandatory) {
      this.isMariMandatory = JSON.parse(isMariMandatory);
    }

    const isFatherMandatory = localStorage.getItem('isFatherMandatory');
    if (isFatherMandatory) {
      this.isFatherMandatory = JSON.parse(isFatherMandatory);
    }


    const isMotherMandatory = localStorage.getItem('isMotherMandatory');
    if (isMotherMandatory) {
      this.isMotherMandatory = JSON.parse(isMotherMandatory);
    }

    const isLocationMandatory = localStorage.getItem('isLocationMandatory');
    if (isLocationMandatory) {
      this.isLocationMandatory = JSON.parse(isLocationMandatory);
    }


    const isLCountryMandatory = localStorage.getItem('isLCountryMandatory');
    if (isLCountryMandatory) {
      this.isLCountryMandatory = JSON.parse(isLCountryMandatory);
    }

    const isLBranchMandatory = localStorage.getItem('isLBranchMandatory');
    if (isLBranchMandatory) {
      this.isLBranchMandatory = JSON.parse(isLBranchMandatory);
    }



    const isLDepartmentMandatory = localStorage.getItem('isLDepartmentMandatory');
    if (isLDepartmentMandatory) {
      this.isLDepartmentMandatory = JSON.parse(isLDepartmentMandatory);
    }



    const isLDesignationMandatory = localStorage.getItem('isLDesignationMandatory');
    if (isLDesignationMandatory) {
      this.isLDesignationMandatory = JSON.parse(isLDesignationMandatory);
    }


    const isLCatogoryMandatory = localStorage.getItem('isLCatogoryMandatory');
    if (isLCatogoryMandatory) {
      this.isLCatogoryMandatory = JSON.parse(isLCatogoryMandatory);
    }

    const isreportingMandatory = localStorage.getItem('isreportingMandatory');
    if (isreportingMandatory) {
      this.isreportingMandatory = JSON.parse(isreportingMandatory);
    }


    const isHiringMandatory = localStorage.getItem('isHiringMandatory');
    if (isHiringMandatory) {
      this.isHiringMandatory = JSON.parse(isHiringMandatory);
    }



  }

  loadFieldDisplay(): void {
    const savedFirstNameFieldVisibility = localStorage.getItem('isFirstNameFieldHidden');
    if (savedFirstNameFieldVisibility) {
      this.isFirstNameFieldHidden = JSON.parse(savedFirstNameFieldVisibility);
    }

    const isLasstNameFieldHidden = localStorage.getItem('isLasstNameFieldHidden');
    if (isLasstNameFieldHidden) {
      this.isLasstNameFieldHidden = JSON.parse(isLasstNameFieldHidden);
    }

    const isGernderNameFieldHidden = localStorage.getItem('isGernderNameFieldHidden');
    if (isGernderNameFieldHidden) {
      this.isGernderNameFieldHidden = JSON.parse(isGernderNameFieldHidden);
    }

    const isEmailNameFieldHidden = localStorage.getItem('isEmailNameFieldHidden');
    if (isEmailNameFieldHidden) {
      this.isEmailNameFieldHidden = JSON.parse(isEmailNameFieldHidden);
    }

    const isCmpNoNameFieldHidden = localStorage.getItem('isCmpNoNameFieldHidden');
    if (isCmpNoNameFieldHidden) {
      this.isCmpNoNameFieldHidden = JSON.parse(isCmpNoNameFieldHidden);
    }

    const isPerNoNameFieldHidden = localStorage.getItem('isPerNoNameFieldHidden');
    if (isPerNoNameFieldHidden) {
      this.isPerNoNameFieldHidden = JSON.parse(isPerNoNameFieldHidden);
    }

    const isPermaddNameFieldHidden = localStorage.getItem('isPermaddNameFieldHidden');
    if (isPermaddNameFieldHidden) {
      this.isPermaddNameFieldHidden = JSON.parse(isPermaddNameFieldHidden);
    }


    const isPresentaddNameFieldHidden = localStorage.getItem('isPresentaddNameFieldHidden');
    if (isPresentaddNameFieldHidden) {
      this.isPresentaddNameFieldHidden = JSON.parse(isPresentaddNameFieldHidden);
    }


    const isCityFieldHidden = localStorage.getItem('isCityFieldHidden');
    if (isCityFieldHidden) {
      this.isCityFieldHidden = JSON.parse(isCityFieldHidden);
    }

    const isReliFieldHidden = localStorage.getItem('isReliFieldHidden');
    if (isReliFieldHidden) {
      this.isReliFieldHidden = JSON.parse(isReliFieldHidden);
    }

    const isBloodFieldHidden = localStorage.getItem('isBloodFieldHidden');
    if (isBloodFieldHidden) {
      this.isBloodFieldHidden = JSON.parse(isBloodFieldHidden);
    }

    const isNationFieldHidden = localStorage.getItem('isNationFieldHidden');
    if (isNationFieldHidden) {
      this.isNationFieldHidden = JSON.parse(isNationFieldHidden);
    }

    const isMaritalFieldHidden = localStorage.getItem('isMaritalFieldHidden');
    if (isMaritalFieldHidden) {
      this.isMaritalFieldHidden = JSON.parse(isMaritalFieldHidden);
    }



    const isFatherFieldHidden = localStorage.getItem('isFatherFieldHidden');
    if (isFatherFieldHidden) {
      this.isFatherFieldHidden = JSON.parse(isFatherFieldHidden);
    }

    const isMotherFieldHidden = localStorage.getItem('isMotherFieldHidden');
    if (isMotherFieldHidden) {
      this.isMotherFieldHidden = JSON.parse(isMotherFieldHidden);
    }

    const isLocationFieldHidden = localStorage.getItem('isLocationFieldHidden');
    if (isLocationFieldHidden) {
      this.isLocationFieldHidden = JSON.parse(isLocationFieldHidden);
    }

    const isCountryFieldHidden = localStorage.getItem('isCountryFieldHidden');
    if (isCountryFieldHidden) {
      this.isCountryFieldHidden = JSON.parse(isCountryFieldHidden);
    }

    const isDepartFieldHidden = localStorage.getItem('isDepartFieldHidden');
    if (isDepartFieldHidden) {
      this.isDepartFieldHidden = JSON.parse(isDepartFieldHidden);
    }

    const isDesignationFieldHidden = localStorage.getItem('isDesignationFieldHidden');
    if (isDesignationFieldHidden) {
      this.isDesignationFieldHidden = JSON.parse(isDesignationFieldHidden);
    }

    const isCatFieldHidden = localStorage.getItem('isCatFieldHidden');
    if (isCatFieldHidden) {
      this.isCatFieldHidden = JSON.parse(isCatFieldHidden);
    }

    const isHireFieldHidden = localStorage.getItem('isHireFieldHidden');
    if (isHireFieldHidden) {
      this.isHireFieldHidden = JSON.parse(isHireFieldHidden);
    }





  }


  submitForm(): void {
    if (!this.selectedEmployeeId) {
      console.error('No employee selected');
      return;
    }

    const empMasterId = this.selectedEmployeeId;

    const customFieldValues = this.custom_fields.map(field => ({
      emp_custom_field: field.id,
      field_value: field.field_value,
      emp_master: empMasterId
    }));

    // Post the custom field values to the backend
    this.EmployeeService.submitCustomFieldValues(customFieldValues).subscribe(
      response => {
        console.log('Custom field values submitted successfully', response);
        alert('Form submitted successfully');
      },
      error => {
        console.error('Error submitting custom field values:', error);

        // 👇 Format backend error messages
        if (error.error) {
          let messages: string[] = [];
          for (const key in error.error) {
            if (error.error.hasOwnProperty(key)) {
              // join multiple error messages for the same field
              messages.push(`${key}: ${error.error[key].join(', ')}`);
            }
          }

          alert(messages.length ? messages.join('\n') : 'Failed to submit form');
        } else {
          alert('Failed to submit form');
        }
      }
    );
  }





  //   ngOnInit(): void {


  // }




  loadCountries(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {

      this.CountryService.getCountriesList(selectedSchema).subscribe(
        (result: any) => {
          this.countries = result;
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
        }
      );
    }
  }


  loadNationality(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {

      this.CountryService.getNationality(selectedSchema).subscribe(
        (result: any) => {
          this.Nationations = result;
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
        }
      );
    }
  }



  loadStates(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.CountryService.getAllStatesList(selectedSchema).subscribe(
        (result: any) => {
          console.log(result); // Log the API response
          this.states = result; // Assuming the data is directly in the result without a 'data' property
        },
        (error) => {
          console.error('Error fetching states:', error);
        }
      );
    }
  }



  onCountryChange(): void {
    if (this.emp_country_id !== undefined) {
      this.loadStatesByCountry();
    }
  }


  loadStatesByCountry(): void {
    if (!this.emp_country_id) {
      console.error('Country ID is null or undefined.');
      return;
    }

    this.CountryService.getStatesByCountryId(this.emp_country_id).subscribe(
      (result: any) => {
        console.log('State Response:', result);
        this.states = result.states;
        this.state_label = result.state_label;
      },
      (error: any) => {
        console.error('Error fetching states:', error);
      }
    );
  }



  loadReligoin(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {

      this.CountryService.getReligionList(selectedSchema).subscribe(
        (result: any) => {
          this.Religions = result;
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
        }
      );
    }
  }


  loadCompanies(): void {

    this.companyRegistrationService.getCompany().subscribe(
      (result: any) => {
        this.companies = result;
      },
      (error: any) => {
        console.error('Error fetching countries:', error);
      }
    );
  }



  // loadbranches(): void {
  //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  //   console.log('schemastore', selectedSchema)
  //   // Check if selectedSchema is available
  //   if (selectedSchema) {
  //     this.companyRegistrationService.getBranchesList(selectedSchema).subscribe(
  //       (result: any) => {
  //         this.branches = result;
  //       },
  //       (error: any) => {
  //         console.error('Error fetching countries:', error);
  //       }
  //     );
  //   }
  // }

  //   loadDeparmentBranch(callback?: Function): void {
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


  //         console.log('Filtered branches for selection:', this.branches);
  //         if (callback) callback();
  //       },
  //       (error) => {
  //         console.error('Error fetching branches:', error);
  //       }
  //     );
  //   }
  // }

  isBranchLoaded = false;


  LoadBranch(callback?: Function) {

    this.isBranchLoaded = false;
    const selectedSchema = this.authService.getSelectedSchema();

    if (selectedSchema) {
      this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
        (result: any[]) => {
          this.isBranchLoaded = true;
          // 1. Get the sidebar selected IDs from localStorage
          const sidebarSelectedIds: number[] = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

          // 2. Filter the API result to only include branches selected in the sidebar
          // If sidebar is empty, you might want to show all, or show none. 
          // Usually, we show only the selected ones:
          if (sidebarSelectedIds.length > 0) {
            this.branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
            if (this.branches.length > 0) {
              this.emp_branch_id = this.branches[0].id;
            }
          } else {
            this.branches = result; // Fallback: show all if nothing is selected in sidebar
          }
          // Inside the subscribe block of loadDeparmentBranch
          // ✅ Auto select first branch
          if (this.branches.length > 0) {
            this.emp_branch_id = this.branches[0].id;
          }
          this.checkAutoCode();   // v1.13.0: the branch was chosen for the user – show its code numbering ("Generated on save")

          console.log('Filtered branches for selection:', this.branches);
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching branches:', error);
        }
      );
    }
  }






  loadDepartments(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {

      this.companyRegistrationService.getDepartmentsList(selectedSchema).subscribe(
        (result: any) => {
          this.departments = (result || []).filter((d: any) => d.dept_is_active !== false);
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
        }
      );
    }
  }



  loadDesignation(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.companyRegistrationService.getDesignationList(selectedSchema).subscribe(
        (result: any) => {
          this.designations = (result || []).filter((d: any) => d.desgntn_is_active !== false);
        },
        (error: any) => {
          console.error('Error fetching designations:', error);
        }
      );
    }
  }


  loadcatg(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.companyRegistrationService.getcatgoriesList(selectedSchema).subscribe(
        (result: any) => {
          this.catogories = (result || []).filter((c: any) => c.ctgry_is_active !== false);
        },
        (error: any) => {
          console.error('Error fetching catogories:', error);
        }
      );
    }
  }


  loadLanguages(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {

      this.CountryService.getLanguagesList(selectedSchema).subscribe(
        (result: any) => {
          this.languages = result;
        },
        (error: any) => {
          console.error('Error fetching languages:', error);
        }
      );
    }
  }


  loadFormFields(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.EmployeeService.getFormField(selectedSchema).subscribe(
        (result: any) => {
          this.custom_fields = result;
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
        }
      );
    }
  }

  Users: any[] = [];

  loadUsers(callback?: Function): void {
    const selectedSchema = this.authService.getSelectedSchema();

    if (selectedSchema) {
      this.userService.getApprover(selectedSchema).subscribe(
        (result: any) => {
          this.Users = result;

          // ✅ RUN CALLBACK AFTER DATA LOAD
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching users:', error);
        }
      );
    }
  }


  ClosePopup() {
    this.ref.close('Closed using function')
    // this.dialog.open(SuccesModalComponent,{
    //   width:'80%',
    //   height:'500px',
    // })



  }



  isLoading: boolean = false;
  bulkOn() {
    this.ReadMore = !this.ReadMore; //not equal to condition
    this.visible = !this.visible;
    this.visibility = !this.visibility;
  }

  openbulkupload() {
    this.show = !this.show;

  }
  emp_ot_applicable: boolean = false;


  bulkuploaddocument(): void {
    this.registerButtonClicked = true;

    this.isLoading = true;

    const formData = new FormData();

    if (this.file) {
      formData.append('file', this.file);
    } else {
      formData.append('file', '');
    }

    formData.append('emp_code', this.emp_code);
    formData.append('emp_first_name', this.emp_first_name);
    formData.append('emp_last_name', this.emp_last_name);
    formData.append('emp_gender', this.emp_gender);
    formData.append('emp_date_of_birth', this.emp_date_of_birth);
    formData.append('emp_personal_email', this.emp_personal_email);
    formData.append('emp_company_email', this.emp_company_email);
    formData.append('emp_mobile_number_1', this.emp_mobile_number_1);
    formData.append('emp_mobile_number_2', this.emp_mobile_number_2);
    formData.append('emp_city', this.emp_city);
    formData.append('emp_permenent_address', this.emp_permenent_address);
    formData.append('emp_present_address', this.emp_present_address);
    formData.append('emp_relegion', this.emp_relegion);
    formData.append('emp_blood_group', this.emp_blood_group);
    formData.append('emp_nationality', this.emp_nationality);
    formData.append('emp_marital_status', this.emp_marital_status);
    formData.append('emp_father_name', this.emp_father_name);
    formData.append('emp_mother_name', this.emp_mother_name);
    formData.append('emp_posting_location', this.emp_posting_location);
    formData.append('emp_country_id', this.emp_country_id);
    formData.append('emp_state_id', this.emp_state_id);
    formData.append('emp_company_id', this.emp_company_id);
    formData.append('emp_branch_id', this.emp_branch_id);
    formData.append('emp_dept_id', this.emp_dept_id);
    formData.append('emp_desgntn_id', this.emp_desgntn_id);
    formData.append('emp_ctgry_id', this.emp_ctgry_id);
    formData.append('emp_languages', this.emp_languages);
    formData.append('emp_date_of_confirmation', this.emp_date_of_confirmation);
    formData.append('emp_joined_date', this.emp_joined_date);
    formData.append('is_ess', this.is_ess ? '1' : '0');
    formData.append('emp_status', this.emp_status ? '1' : '0');
    formData.append('emp_ot_applicable', this.emp_ot_applicable.toString());


    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return;
    }

    this.http.post(`${this.apiUrl}/employee/api/emp-bulkupload/bulk_upload/?schema=${selectedSchema}`, formData)
      .subscribe(
        (response) => {
          this.isLoading = false;

          console.log('Bulk upload successful', response);

          const dialogRef = this.dialog.open(SuccesModalComponent, {
            width: '300px',
            data: { message: 'Bulk upload employee successfully!' }
          });

          dialogRef.afterClosed().subscribe(() => {
            console.log('The success modal was closed');
          });
        },
        (error: HttpErrorResponse) => {
          this.isLoading = false;
          console.error('Upload error:', error);

          let finalMessages: string[] = [];

          if (error.error && typeof error.error === 'object') {

            Object.keys(error.error).forEach((sheetKey) => {
              const sheetErrors = error.error[sheetKey];

              if (Array.isArray(sheetErrors)) {

                sheetErrors.forEach((errObj: any) => {
                  let message = '';

                  // 🔥 HANDLE STRINGIFIED ARRAY ERROR
                  if (errObj.error) {
                    try {
                      const parsed = JSON.parse(errObj.error); // convert string to array
                      message = Array.isArray(parsed) ? parsed.join(', ') : parsed;
                    } catch {
                      message = errObj.error; // fallback
                    }
                  }

                  // ✅ FORMAT MESSAGE
                  if (errObj.row !== undefined) {
                    finalMessages.push(`${sheetKey} → Row ${errObj.row}: ${message}`);
                  } else {
                    finalMessages.push(`${sheetKey}: ${message}`);
                  }
                });

              } else if (typeof sheetErrors === 'string') {
                finalMessages.push(`${sheetKey}: ${sheetErrors}`);
              }
            });

            // ✅ SHOW ALL ERRORS
            if (finalMessages.length > 0) {
              alert(finalMessages.join('\n'));
            } else {
              alert('Unknown error occurred');
            }

          } else if (typeof error.error === 'string') {
            alert(error.error);
          } else {
            alert('Something went wrong. Please try again.');
          }
        }
      );

  }



  onChangeFile(event: any) {
    if (event.target.files.length > 0) {
      const file = event.target.files[0];

      if (file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
        const formData = new FormData();
        formData.append('file', file);

        const selectedSchema = localStorage.getItem('selectedSchema');
        if (!selectedSchema) {
          console.error('No schema selected.');
          alert('No schema selected. Please select a schema.');
          return;
        }

        const url = `${this.apiUrl}/employee/api/emp-bulkupload/bulk_upload/?schema=${selectedSchema}`;
        console.log('Uploading to URL:', url);

        this.http.post(url, formData).subscribe(
          (res: any) => {
            console.log('Upload successful:', res);
          },
          (error: any) => {
            console.error('Upload error:', error);
            alert('Upload failed. Please check the console for details.');
          }
        );
      } else {
        alert("Please select a valid Excel file");
      }
    }
  }


  Delete: boolean = false;

  Deletes: boolean = false;
  selectedFiles!: File;
  file: any = '';

  selectFile(event: any) {
    console.log(event)
  }

  uploadFile() {
    let formData = new FormData();
    formData.append('file', this.file)
  }

  onFileSelect(event: any) {
    if (event.target.files.length > 0) {
      this.file = event.target.files[0];
    }
  }

  togglebulkupload() {
    this.Delete = !this.Delete;

  }




}
