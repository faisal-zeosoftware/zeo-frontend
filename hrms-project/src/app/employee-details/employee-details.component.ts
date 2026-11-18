import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { Component,OnInit, ElementRef, Renderer2, ViewChild,  EventEmitter, Output, Input  } from '@angular/core';
import { ZEmpOrgFieldsComponent } from '../org-structure/z-emp-org-fields.component';   // v1.12.0
import { ZEmpFieldsComponent } from '../shared-ui/z-emp-fields.component';  // v1.12.0
import { CountryService } from '../country.service';
import { HttpClient } from '@angular/common/http';
import { CompanyRegistrationService } from '../company-registration.service';
import { AuthenticationService } from '../login/authentication.service';
import { MatDialogModule } from '@angular/material/dialog';
import { CompanySelectionComponent } from '../company-selection/company-selection.component';
import { MatDialog } from '@angular/material/dialog';
import { openDocFill } from '../ai-settings/doc-fill-dialog.component';   // v1.16.0
import { EmployeeService } from '../employee-master/employee.service'; 
import { DesignationCreationComponent } from '../designation-creation/designation-creation.component';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';
import { EmployeeEditComponent } from '../employee-edit/employee-edit.component';
import { SuccesModalComponent } from '../succes-modal/succes-modal.component';
import { EmployeeFamilyComponent } from '../employee-family/employee-family.component';
import { NotificationServiceService } from '../notification-service.service';
import { EmployeeCreateLanguageComponent } from '../employee-create-language/employee-create-language.component';
import { LeaveService } from '../leave-master/leave.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window


@Component({
  selector: 'app-employee-details',
  templateUrl: './employee-details.component.html',
  styleUrl: './employee-details.component.css'
})
export class EmployeeDetailsComponent implements OnInit {
  // v1.12.0: location / division / section / cost centre / grade / position / employment type (edit mode)
  @ViewChild('orgFields') orgFields?: ZEmpOrgFieldsComponent;
  /** v1.7.0: fields hidden in the form designer are hidden on the details page too. */
  hid(key: string): boolean { try { return JSON.parse(localStorage.getItem(key) || 'false') === true; } catch { return false; } }

  /** v1.7.0: every designed custom field shows on each family / qualification / job history / document row, not only the filled ones. */
  private childDefs: Record<string, any[] | null> = { fam: null, qual: null, job: null, doc: null };
  private childDefsLoading = false;
  private static CHILD = [
    { k: 'fam', udf: 'empfamily-UDF', list: 'emp_family_details', key: 'fam_custom_fields', value: 'empfamily-customfieldvalue', fk: 'emp_family' },
    { k: 'qual', udf: 'empQualification-UDF', list: 'Qualifications', key: 'qualification_fields', value: 'empQualification-customfieldvalue', fk: 'emp_qualification' },
    { k: 'job', udf: 'empjob-history-UDF', list: 'Jobhistorys', key: 'job_history_custom_fields', value: 'empjob-history-customfieldvalue', fk: 'emp_job_history' },
    { k: 'doc', udf: 'emp-Documents-UDF', list: 'employeeDocuments', key: 'doc_custom_fields', value: 'Documents-customfieldvalue', fk: 'emp_documents' },
  ];
  mergeChildFields(): void {
    const schema = localStorage.getItem('selectedSchema');
    if (Object.values(this.childDefs).some(d => d === null)) {
      if (this.childDefsLoading) { return; }
      this.childDefsLoading = true;
      forkJoin(EmployeeDetailsComponent.CHILD.map(c => this.http.get<any[]>(`${this.apiUrl}/employee/api/${c.udf}/?schema=${schema}`).pipe(catchError(() => of([])))))
        .subscribe(res => { EmployeeDetailsComponent.CHILD.forEach((c, i) => this.childDefs[c.k] = res[i] || []); this.childDefsLoading = false; this.mergeChildFields(); });
      return;
    }
    for (const c of EmployeeDetailsComponent.CHILD) {
      const defs = this.childDefs[c.k] || [];
      for (const row of ((this as any)[c.list] || [])) {
        const list: any[] = row[c.key] = row[c.key] || [];
        for (const d of defs) {
          const props = { data_type: d.data_type, dropdown_values: d.dropdown_values, radio_values: d.radio_values, mandatory: d.mandatory, section: d.section, order: d.order, help_text: d.help_text, placeholder: d.placeholder, rules: d.rules || {} };
          const have = list.find(x => String(x.emp_custom_field).toLowerCase() === String(d.emp_custom_field).toLowerCase());
          if (have) { Object.assign(have, props); } else { list.push({ emp_custom_field: d.emp_custom_field, field_value: '', _new: true, ...props }); }
        }
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      }
    }
  }




  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local



  Employees: any[] = [];
  employeeLeaves: any;

  emp_first_name: string = '';
  employee: any;
  profilePicture: any;
  emp_family_details: any[] = [];
  emp_bank_details: any[] | undefined;
  emp_asset_details: any[] | undefined;
  Qualifications: any[] | undefined;
  EmpSkills: any[] | undefined;
  EmpPrgmSkills: any[] | undefined;
  EmpMarkkills: any[] | undefined;
  emp_loan_details: any[] | undefined;
  emp_anc_details: any[] | undefined;


  EmpLangSkills:any[] | undefined ;

  Jobhistorys:any[] | undefined;
  LeaveRequests:any[] | undefined;

  employeeDocuments: any[] = [] ;

  EmpSalary: any[] | undefined;


  // expiredDocuments: any[] = [];

  isEssUser: boolean = false; // Initialize with a default value, or set it based on some condition

  hideButton = false;

  progressBarValue: number = 40; // or any initial value you want

  langSe:boolean=false;
  
  empCodeFieldName: string = 'Employee Code';
  firstNameFieldName: string = 'First Name';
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
  genderFieldName: string = 'Gender';  // Initial Gender field name
  maritalFieldName: string = 'Marital Status';
  religionFieldName: string = 'Religion';
  bloodFieldName: string = 'Blood Group';
  locationFieldName: string = 'Location';
  cntryFieldName: string = 'Country';
  brchFieldName: string = 'Branch';
  deptFieldName: string = 'Department';
  desFieldName: string = 'Designation';
  catFieldName: string = 'Category';

  hiredFieldName: string = 'Hired Date';

  joinFieldName: string = 'Joining Date';
  @Input() document: any; // Input property to receive the document object
  emp_branch_id:any='';
  // cdr: any;
  constructor(private EmployeeService:EmployeeService,
    private companyRegistrationService: CompanyRegistrationService, 
    private http: HttpClient,
    private authService: AuthenticationService,
    private notificationServiceService: NotificationServiceService,

    private dialog:MatDialog,
    private renderer: Renderer2,
    private router: Router,
    private route: ActivatedRoute,
    private leaveService: LeaveService,
    private CountryService: CountryService,
    private CompanyRegistrationService: CompanyRegistrationService,
    private DepartmentServiceService: DepartmentServiceService,

    
    ) {}


    daysArray: number[] = [];


    ngOnInit(): void {

      
      
      this.daysArray = Array.from({ length: 31 }, (_, i) => i + 1);

    

      this.hideButton = this.EmployeeService.getHideButton();

      this.route.params.subscribe(params => {
        this.employee = params['id'];
        // this.loadEmployeeDetails();
        this.loadFamilyDetails();
        this.loadQualification();
        this.loadJobHistory();
        this.loadEmpSkills();
        this.loadEmpProgramSkills();
        this.loadEmployeeSalary();
        this.fetchEmployeeDocuments();
        this.loadprogramlang();
        this.loadMarprogramlang();
        this.loadEmpMarkSkills();
        this.loadFieldNames();
        this.loadBankDetails();


      });
     
      const employeeIdParam = this.route.snapshot.paramMap.get('id');
      this.loadFamilyDetails();
      this.loadAssetDetails();
      this.loadAncDetails();

      this.loadLoanDetails();

      this.loadSalary();

      this.LoadBranch()
      this.loadDepartments();
      this.loadDesignation();
      this.loadcatg();
   
      this.loadReligoin();
      this.loadNationality();

      if (employeeIdParam) {
        const employeeId = +employeeIdParam;
        this.employee_id =employeeId;
        // Fetch employee details
        this.EmployeeService.getEmployeeDetails(employeeId).subscribe(
          (details) => {
            this.employee = details;
            this.loadDetailCustomFields();
              this.loadSalaryRevisions(employeeId);
            // this.cdr.detectChanges(); // Manually trigger change detection

          },
          (error) => {
            console.error('Failed to fetch employee details', error);
          }
        );
      } else {
        /* v1.56.1: no employee id yet (a new record or a hidden tab) – not an error */
      }

      if (employeeIdParam) {
        const employeeId = +employeeIdParam;
        this.EmployeeService.getEmployeeLeavetypes(employeeId).subscribe(
          (response) => {
            if (response) {
              this.employeeLeaves = response;  // ✅ Store full response
            }
          },
          (error) => {
            console.error('Failed to fetch employee leave', error);
          }
        );
      } else {
        /* v1.56.1: no employee id yet (a new record or a hidden tab) – not an error */
      }


    }


    exportToExcel(): void {
      const data: any[][] = [];
    
      const reportTitle = `Attendance Report - ${this.attendanceData.month} /${this.attendanceData.year}`;
      const headerRow = ['Employee Name', ...this.daysArray, 'Present Days', 'Absent Days'];
      const titleRow = [reportTitle];
    
      data.push(titleRow);
      data.push([]); // spacing row
      data.push(headerRow);
    
      const employeeRow: any[] = [this.attendanceData.employee_name];
      for (let day of this.daysArray) {
        const status = this.getStatusForDay(day, this.attendanceData.summary_data);
        employeeRow.push(status);
      }
      employeeRow.push(this.attendanceData.total_present);
      employeeRow.push(this.attendanceData.total_absent);
      data.push(employeeRow);
    
      const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(data);
    
      // Merge title row
      const mergeRef = XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: 0, c: headerRow.length - 1 }
      });
      if (!worksheet['!merges']) worksheet['!merges'] = [];
      worksheet['!merges'].push(XLSX.utils.decode_range(mergeRef));
    
      // Apply center style to merged title
      worksheet['A1'].s = {
        alignment: { horizontal: 'center', vertical: 'center' },
        font: { bold: true, sz: 14 }
      };
    
      // Apply styles to "Absent" or "A" cells
      const dataRowIndex = 3; // since it's the 4th row (0-indexed)
      for (let col = 1; col <= this.daysArray.length; col++) {
        const cellRef = XLSX.utils.encode_cell({ r: dataRowIndex, c: col });
        const cell = worksheet[cellRef];
        if (cell && (cell.v === 'Absent' || cell.v === 'A')) {
          cell.s = {
            font: { color: { rgb: "FF0000" }, bold: true },
            alignment: { horizontal: "center" }
          };
        }
      }
    
      // Create workbook and save
      const workbook: XLSX.WorkBook = {
        Sheets: { 'Attendance Report': worksheet },
        SheetNames: ['Attendance Report']
      };
    
      const excelBuffer: any = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array',
        cellStyles: true // Important for styles to apply
      });
    
      const fileData: Blob = new Blob([excelBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
      });
    
      FileSaver.saveAs(
        fileData,
        `Attendance_Report_${this.attendanceData.employee_name}_${this.attendanceData.month}_${this.attendanceData.year}.xlsx`
      );
    }

    getLeaveBalance(typeId: number): number {
      const balanceItem = this.employeeLeaves.leave_balance.find(
        (item: any) => item.leave_type === typeId
      );
      return balanceItem ? balanceItem.balance : 0;  // Adjust field name if different
    }
    // Calculate progress animation based on leave balance
getProgressOffset(balance: number): number {
  const maxLeave = 10; // Assume max leave limit is 10 (Adjust as needed)
  const fullCircle = 251; // Full circle stroke-dasharray value
  return fullCircle - (balance / maxLeave) * fullCircle;
}
    // ngOnDestroy() {
    //   this.notificationServiceService.disconnect();
    // }

    handleImageError(event: any): void {
      // console.error('Error loading image:', event);
    }

    handleImageErrors(event: any): void {
      // console.error('Error loading image:', event);
    }


    isImage(src: string | null | undefined): boolean {   // v1.40.1: null-safe (a document without a file)
      return /\.(jpe?g|png|gif|webp)$/.test(String(src || '').toLowerCase().split('?')[0]);
    }

    isPDF(url: string): boolean {
  return url.toLowerCase().endsWith('.pdf');
}




year: any = '';
month: any = '';

employee_id: any = '';



attendanceData: any = null; // Define this at the class level

  generateAttendanceReport(): void {
    if (!this.year || !this.month || !this.employee_id) {
      alert('Please enter Year, Month, and Employee');
      return;
    }

    const formData = new FormData();
    formData.append('year', this.year.toString());
    formData.append('month', this.month.toString());
    formData.append('employee_id', this.employee_id.toString());

    this.leaveService.CreateEmployeeattendance(formData).subscribe(
      (response) => {
        console.log('Report data received', response);
        this.attendanceData = response[0]; // Assuming response is an array as shown in your backend example
      },
      (error) => {
        console.error('Error generating report', error);
        alert('Failed to generate report. Please try again.');
      }
    );
  }


  getStatusForDay(day: number, summary_data: any[]): string {
    const entry = summary_data.find((d: { date: string }) => {
      const dateObj = new Date(d.date);
      return dateObj.getDate() === day;
    });
    return entry ? this.getShortStatus(entry.status) : '-';
  }
  

  getShortStatus(status: string): string {
    switch (status.toLowerCase()) {
      case 'present': return 'P';
      case 'absent': return 'A';
      case 'leave': return 'L';
      case 'holiday': return 'H';

      default: return status;
    }
  }
  
    // fetchEmployeeDocuments(): void {
    //   this.EmployeeService.getDocument(this.employee).subscribe(

    //     family => {
    //       this.employeeDocuments = family.map((document: { doc_custom_fields: any; }) => ({
    //         ...document,
            
    //         doc_custom_fields: document.doc_custom_fields || [] // Ensure this key is present
    //       }));
    //     },
      
    //     // data => {
          
    //     //   // Assuming the API response includes doc_custom_fields as part of each document object
    //     //   this.employeeDocuments = data.map((document: { doc_custom_fields: any; }) => ({
    //     //     ...document,
            
    //     //     doc_custom_fields: document.doc_custom_fields || [] // Ensure this key is present
    //     //   }));
    //     // },
    //     error => {
    //       console.error('Error fetching employee documents:', error);
    //     }
    //   );
    // }

    fetchEmployeeDocuments(): void {
      this.EmployeeService.getDocument(this.employee).subscribe(
        (data: any) => {
          const baseUrl = this.EmployeeService.getApiUrl(); // Get API URL safely
    
          // Filtering only active documents (is_active === true)
          this.employeeDocuments = data.filter((document: any) => document.is_active === true).map((document: any) => ({
            ...document,
            doc_custom_fields: document.doc_custom_fields || [], // Ensure custom fields are present
            emp_doc_document: document.emp_doc_document 
              ? `${baseUrl}${document.emp_doc_document}` // Full URL for document
              : null
          }));
          this.mergeChildFields();
          
          console.log('Filtered Employee Documents:', this.employeeDocuments);
        },
        error => {
          console.error('Error fetching employee documents:', error);
        }
      );
    }
  


    loadFamilyDetails(): void {
      this.EmployeeService.getFamilyDetails(this.employee).subscribe(
        family => {
          this.emp_family_details = family;
          this.mergeChildFields();
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }


    empFamilyBackup: any = null;

    

    
    loadBankDetails(): void {
      this.EmployeeService.getBankDetails(this.employee).subscribe(
        bank => {
          this.emp_bank_details = bank;
        },
        error => {
          console.error('Error fetching bank details:', error);
        }
      );
    }


    loadAssetDetails(): void {
      this.EmployeeService.getAssetDetails(this.employee).subscribe(
        family => {
          this.emp_asset_details = family;
        },
        error => {
          console.error('Error fetching Asset details:', error);
        }
      );
    }


    loadAncDetails(): void {
      this.EmployeeService.getAncDetails(this.employee).subscribe(
        family => {
          this.emp_anc_details = family;
        },
        error => {
          console.error('Error fetching Asset details:', error);
        }
      );
    }

      loadLoanDetails(): void {
      this.EmployeeService.getLoanDetails(this.employee).subscribe(
        family => {
          this.emp_loan_details = family;
        },
        error => {
          console.error('Error fetching Asset details:', error);
        }
      );
    }


      loadSalary(): void {
      this.EmployeeService.getSalary(this.employee).subscribe(
        family => {
          this.EmpSalary = family;
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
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
       const savedlocationFieldName = localStorage.getItem('locationFieldName');
       if (savedlocationFieldName) {
           this.locationFieldName = savedlocationFieldName;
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
    
    
               const savedhiredFieldName = localStorage.getItem('hiredFieldName');
               if (savedhiredFieldName) {
                 this.hiredFieldName = savedhiredFieldName;
             }
    
             const savedjoinFieldName = localStorage.getItem('joinFieldName');
             if (savedjoinFieldName) {
               this.joinFieldName = savedjoinFieldName;
             }
    }
    loadEmpSkills(): void {
      this.EmployeeService.getempLangaugeSkill(this.employee).subscribe(
        family => {
          this.EmpLangSkills = family;
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }


    loadEmpProgramSkills(): void {
      this.EmployeeService.getEmpPgmSkills(this.employee).subscribe(
        family => {
          this.EmpPrgmSkills = family;
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }

    loadEmpMarkSkills(): void {
      this.EmployeeService.getEmpMarkSkills(this.employee).subscribe(
        family => {
          this.EmpMarkkills = family;
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }





    loadQualification(): void {
      this.EmployeeService.getQualificationById(this.employee).subscribe(
        Qualification => {
          this.Qualifications = Qualification;
          this.mergeChildFields();
          console.log('qua',Qualification)
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }


    loadJobHistory(): void {
      this.EmployeeService.getJobHistoryById(this.employee).subscribe(
        Jobhistory => {
          this.Jobhistorys = Jobhistory;
          this.mergeChildFields();
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }


    loadLeaveRequest(): void {
      this.EmployeeService.getLeaveRequestById(this.employee).subscribe(
        LeaveReq => {
          this.LeaveRequests = LeaveReq;
        },
        error => {
          console.error('Error fetching family details:', error);
        }
      );
    }
    
    isAddFieldsModalOpen:boolean=false;

    openAddFieldsModal(): void {
      this.isAddFieldsModalOpen = true;
    }

    closeAddFieldsModal(): void {
      this.isAddFieldsModalOpen = false;
    }





    openEditEmpPopuss(employeeId: number):void{
      const dialogRef = this.dialog.open(EmployeeEditComponent, {
        width:'80%',
        height:'500px',
        data: { employeeId: employeeId }
        
      });
  
      dialogRef.afterClosed().subscribe(result => {
        console.log('The dialog was closed');
      });
    }


    async onDeleteEmployee(employeeId: number): Promise<void> {
      if ((await zConfirm('Are you sure you want to delete this employee?'))) {
          this.EmployeeService.deleteEmployee(employeeId).subscribe(
              () => {
                  console.log('Employee deleted successfully');
                  this.router.navigate(['/main-sidebar/sub-sidebar/employee-master']);
                  // Refresh the employee list after deletion
                  // this.loadEmployee();
              },
              (error) => {
                  console.error('Error deleting employee:', error);
              }
          );
      }
  }

  // Add this new method alongside your existing employeefamAdd method
openEmployeeFullForm(): void {
  const dialogRef = this.dialog.open(EmployeeFamilyComponent, {
    width: '80%',
    height: '500px',
    data: { 
      emp_id: this.employee.id,
      section: null  // <-- null means show ALL sections
    }
  });

  dialogRef.afterClosed().subscribe(() => {
    // Reload all sections after closing
    this.loadFamilyDetails();
    this.loadQualification();
    this.loadJobHistory();
    this.loadBankDetails();
    this.fetchEmployeeDocuments();
  });
}


employeefamAdd(section: string): void {
  const dialogRef = this.dialog.open(EmployeeFamilyComponent, {
    width: '80%',
    height: '500px',
    data: { 
      emp_id: this.employee.id,
      section: section  // <-- pass which section to open
    }
  });

  dialogRef.afterClosed().subscribe(() => {
    this.loadFamilyDetails();
    this.loadQualification();
    this.loadJobHistory();
    this.loadBankDetails();
    // reload other sections as needed
  });
}


  employeeLang():void{
    
    this.langSe = !this.langSe; // Toggle the boolean value


  }

  langSecClose():void{

    this.langSe =false;
  }



  async onDeleteEmployeeLanguage(id: number): Promise<void> {
    if ((await zConfirm('Are you sure you want to delete this language skill?'))) {
      this.EmployeeService.deleteEmployeeLanguageSkill(id).subscribe(
        () => {
          // Remove the skill from the local list
          this.EmpLangSkills = this.EmpLangSkills?.filter(skill => skill.id !== id);
          alert('Language skill deleted successfully.');
        },
        error => {
          console.error('Error deleting language skill:', error);
        }
      );
    }
  }

  async onDeleteEmployeeProgramLanguage(id: number): Promise<void> {
    if ((await zConfirm('Are you sure you want to delete this program language skill?'))) {
      this.EmployeeService.deleteEmployeeProgramLanguageSkill(id).subscribe(
        () => {
          // Remove the skill from the local list
          this.EmpPrgmSkills = this.EmpPrgmSkills?.filter(skill => skill.id !== id);
          alert('program skill deleted successfully.');
        },
        error => {
          console.error('Error deleting language skill:', error);
        }
      );
    }
  }

  async onDeleteEmployeeMarketLanguage(id: number): Promise<void> {
    if ((await zConfirm('Are you sure you want to delete this Marketing language skill?'))) {
      this.EmployeeService.deleteEmployeeMarketanguageSkill(id).subscribe(
        () => {
          // Remove the skill from the local list
          this.EmpMarkkills = this.EmpMarkkills?.filter(skill => skill.id !== id);
          alert('Marketing skill deleted successfully.');
        },
        error => {
          console.error('Error deleting language skill:', error);
        }
      );
    }
  }


  empLanguageOpen():void{
    const dialogRef = this.dialog.open(EmployeeCreateLanguageComponent, {
      width:'80%',
      height:'500px',
      // data: { categoryId: categoryId }
      data: { emp_id: this.employee.id }  // Pass any data you want to display in the modal

      
    });

    dialogRef.afterClosed().subscribe(result => {
      console.log('The dialog was closed');
    });
  }




 registerButtonClicked = false;

 program_skill :any;
 percentage:any;

 marketing_skill :any;

 PrgmLangaguesSkills :any[]=[];
 MarlangaguesSkills :any[]=[];

 
  registerlanguage(): void {
    this.registerButtonClicked = true;
    const companyData = {
      program_skill: this.program_skill,
      percentage:this.percentage,
      emp_id:this.employee.id,
   

      // Add other form field values to the companyData object
    };
   
    this.EmployeeService.registerPrgmLanguage(companyData).subscribe(
      (response) => {
        console.log('Registration successful', response);
       
            alert('program language  has been added ');
          //  this. loadprogramlang();
          //  this.closeAddFieldsModal();
            window.location.reload();
           

      },
      (error) => {
        console.error('Registration failed', error);
        alert('enter all field!')
        // Handle the error appropriately, e.g., show a user-friendly error message.
      }
    );
  }


  loadprogramlang(): void {
    
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.EmployeeService.getPrgmLangaugeSkill(selectedSchema).subscribe(
        (result: any) => {
          this.PrgmLangaguesSkills = result;
          console.log(' fetching Companies:');
  
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
    }


    registerMarlanguage(): void {
      this.registerButtonClicked = true;
      const companyData = {
        marketing_skill: this.marketing_skill,
        percentage:this.percentage,
        emp_id:this.employee.id,
     
  
        // Add other form field values to the companyData object
      };
     
      this.EmployeeService.registerMarPrgmLanguage(companyData).subscribe(
        (response) => {
          console.log('Registration successful', response);
         
          alert('Marketing Language has been added.');
          // Reload the page
          // this.loadMarprogramlang();
          // this.closemarketModal();
          window.location.reload();
        },
        (error) => {
          console.error('Registration failed', error);
          alert('enter all field!')
          // Handle the error appropriately, e.g., show a user-friendly error message.
        }
      );
    }
  
  
    loadMarprogramlang(): void {
      
      const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
    
      console.log('schemastore',selectedSchema )
      // Check if selectedSchema is available
      if (selectedSchema) {
        this.EmployeeService.getMarLangaugeSkill(selectedSchema).subscribe(
          (result: any) => {
            this.MarlangaguesSkills = result;
            console.log(' fetching Companies:');
    
          },
          (error) => {
            console.error('Error fetching Companies:', error);
          }
        );
      }
      }
  
      isMArketingModalOpen:boolean=false;

      openMarketingModal(): void {
        this.isMArketingModalOpen = true;
      }

      closemarketModal(){
        this.isMArketingModalOpen=false;
      }



      isOpeningsModalOpen:boolean=false;
      
      selectedLeaveBalanceId: number | null = null;
      selectedLeaveTypeName: string = '';
      openingBalance: number | null = null;


      openingsModal(leaveBalanceId: number, leaveTypeName: string): void {
        this.selectedLeaveBalanceId = leaveBalanceId;
        this.selectedLeaveTypeName = leaveTypeName;
        this.isOpeningsModalOpen = true;
    
      }
      
      closeModal(): void {
        this.isOpeningsModalOpen = false;
        this.selectedLeaveBalanceId = null;
        this.openingBalance = null;
      }


      submitOpenings(): void {
        if (this.selectedLeaveBalanceId == null || this.openingBalance == null) {
          alert("Please enter opening balance")
          return;
        }
      
        const employeeIdParam = this.route.snapshot.paramMap.get('id');
        if (!employeeIdParam) {
          alert("Employee ID is missing.");
          return;
        }
      
        const payload = {
          employee: +employeeIdParam,
          leave_balance_id: this.selectedLeaveBalanceId,
          openings: this.openingBalance
        };
      
        this.EmployeeService.saveLeaveOpening(payload).subscribe(
          (res) => {
            alert("Opening leave balance saved.");

            this.closeModal();
            this.ngOnInit(); 
          },
          (err) => {
            console.error("Failed to save opening balance", err);
            alert("Failed to save opening balance.");
          }
        );
      }
      


      // Max balance (you can adjust this value as needed)
maxBalance = 30;

// Total circle length (circumference = 2 * π * r)
fullCircle = 2 * Math.PI * 40; // radius is 40

getDashOffset(balance: number): number {
  const percent = Math.min(balance / this.maxBalance, 1); // max 100%
  return this.fullCircle * (1 - percent);
}

get dashboardLeaveBalances() {
  return this.employeeLeaves?.leave_balance
    ?.filter((item: any) => item.include_dashboard === true);
}








employeeSalary: any = {};
fixedSalaryComponents: any[] = [];


loadEmployeeSalary(): void {

  this.EmployeeService.getEmployeeSalary(this.employee).subscribe({

    next: (response: any) => {

      console.log('Employee Salary', response);

      this.employeeSalary = response;

      this.fixedSalaryComponents = response.components.filter(
        (item: any) => item.component_value_type === 'fixed'
      );

    },

    error: (error) => {

      console.error(error);

    }

  });

}


showSalaryRevisions = false;
isRevisionTableVisible = false;

salaryRevisions: any[] = [];

loadSalaryRevisions(employeeId: number) {

  const fromDate = '2026-07-01';
  const toDate = '2026-07-30';

  this.EmployeeService
      .getSalaryRevisions(employeeId, fromDate, toDate)
      .subscribe({

        next: (res) => {

          this.salaryRevisions = res;

          this.showSalaryRevisions =
            res.some(item => item.revisions?.length > 0);

        },

        error: (err) => console.error(err)

      });

}









// edit section-
isEditMode: boolean = false;
employeeBackup: any = null;

selectedFile: File | null = null;

// Master lists for dropdown selections (adjust names as needed)
branchList: any[] = [];
departmentList: any[] = [];
designationList: any[] = [];
categoryList: any[] = [];
religionList: any[] = [];
nationalityList: any[] = [];

workLocationList: any[] = [];
visaLocationList: any[] = [];


onFileSelected(event: any): void {
  if (event.target.files && event.target.files.length > 0) {
    this.selectedFile = event.target.files[0];
  }
}

/** All custom fields of the form designer with this employee's values (also fields added later). */
detailCustom: any[] = [];

loadDetailCustomFields(): void {
  const schema = localStorage.getItem('selectedSchema') || '';
  this.EmployeeService.getFormField(schema).subscribe({
    next: (defs: any) => {
      const values = (this.employee && this.employee.custom_fields) || [];
      this.detailCustom = (Array.isArray(defs) ? defs : []).map((d: any) => {
        const v = values.find((x: any) => (x.emp_custom_field || '').toLowerCase() === (d.emp_custom_field || '').toLowerCase());
        let value: any = v ? v.field_value : '';
        if (d.data_type === 'checkbox') { value = value === true || value === 'true' || value === 'Yes'; }
        // dates are stored as dd-mm-yyyy; the date box needs yyyy-mm-dd
        if (d.data_type === 'date' && /^\d{2}-\d{2}-\d{4}$/.test(String(value))) { const [dd, mm, yy] = String(value).split('-'); value = `${yy}-${mm}-${dd}`; }
        return { ...d, value, original: value };
      });
    },
    // no right to read the designer: show the stored values as text
    error: () => { this.detailCustom = ((this.employee && this.employee.custom_fields) || []).map((v: any) => ({ emp_custom_field: v.emp_custom_field, data_type: 'text', value: v.field_value, original: v.field_value })); },
  });
}

saveEmployee(): void {
  // custom fields ticked "Mandatory" in the form designer
  const missing = ZEmpFieldsComponent.missing(this.detailCustom, 'value', 'edit');
  if (missing.length) {
    alert('Please fill: ' + missing.join(', '));
    return;
  }
  const bad = ZEmpFieldsComponent.problems(this.detailCustom, 'value', 'edit');
  if (bad.length) {
    alert('Please correct: ' + bad.join(' '));
    return;
  }
  const orgMissing = this.orgFields?.problems() || [];   // v1.12.0 required organisation fields
  if (orgMissing.length) {
    alert('Please fill: ' + orgMissing.join(' '));
    return;
  }
  const formData = new FormData();


const getPkValue = (val: any, list: any[] = []): string => {

  // Empty value
  if (val === null || val === undefined || val === '') {
    return '';
  }

  // Already an ID
  if (typeof val === 'number') {
    return String(val);
  }

  // Numeric string ID
  if (typeof val === 'string') {
    const trimmedValue = val.trim();

    if (/^\d+$/.test(trimmedValue)) {
      return trimmedValue;
    }
  }

  // Object containing ID
  if (
    typeof val === 'object' &&
    val !== null &&
    val.id !== undefined &&
    val.id !== null
  ) {
    return String(val.id);
  }

  // Find ID by name/title
  if (typeof val === 'string' && Array.isArray(list)) {

    const searchValue = val.trim().toLowerCase();

    const found = list.find((item: any) => {

      if (!item || typeof item !== 'object') {
        return false;
      }

      const possibleNames = [
        item.name,
        item.location_name,
        item.branch_name,
        item.dept_name,
        item.desgntn_job_title,
        item.ctgry_title,
        item.religion,
        item.N_name
      ];

      return possibleNames.some((name: any) => {

        if (
          name === null ||
          name === undefined
        ) {
          return false;
        }

        const normalizedName = String(name)
          .trim()
          .toLowerCase();

        return normalizedName === searchValue;
      });
    });

    if (
      found &&
      found.id !== undefined &&
      found.id !== null
    ) {
      return String(found.id);
    }
  }

  // not in the list: send the name, the server finds the record by name (sending '' cleared the field)
  return typeof val === 'string' ? val.trim() : '';
};



  const safeAppend = (key: string, value: any) => {
    formData.append(key, value !== null && value !== undefined ? value.toString() : '');
  };

  const formatDate = (date: any): string => {
    if (!date) return '';
    const d = new Date(date);
    return isNaN(d.getTime()) ? '' : zLocalIso(d);
  };

  // --- Profile Picture ---
  if (this.selectedFile) {
    formData.append('emp_profile_pic', this.selectedFile, this.selectedFile.name);
  }

  // --- Regular Text Fields ---
  safeAppend('emp_code', this.employee.emp_code);
  safeAppend('emp_first_name', this.employee.emp_first_name);
  safeAppend('emp_middle_name', this.employee.emp_middle_name);   // v1.13.0
  safeAppend('emp_last_name', this.employee.emp_last_name);
  safeAppend('emp_gender', this.employee.emp_gender);
  safeAppend('emp_date_of_birth', formatDate(this.employee.emp_date_of_birth));
  safeAppend('emp_personal_email', this.employee.emp_personal_email);
  safeAppend('emp_company_email', this.employee.emp_company_email);
  safeAppend('emp_mobile_number_1', this.employee.emp_mobile_number_1);
  safeAppend('emp_mobile_number_2', this.employee.emp_mobile_number_2);
  safeAppend('emp_city', this.employee.emp_city);
  safeAppend('emp_permenent_address', this.employee.emp_permenent_address);
  safeAppend('emp_present_address', this.employee.emp_present_address);
  safeAppend('emp_blood_group', this.employee.emp_blood_group);
  safeAppend('emp_marital_status', this.employee.emp_marital_status);
  safeAppend('emp_father_name', this.employee.emp_father_name);
  safeAppend('emp_mother_name', this.employee.emp_mother_name);
  // v1.13.0: emp_posting_location / emp_company_id are not employee fields (work_location / branch are) – no longer sent
// Work/Visa Location
safeAppend(
  'work_location',
  getPkValue(this.employee.work_location, this.branches)
);

safeAppend(
  'visa_location',
  getPkValue(this.employee.visa_location, this.branches)
);
  safeAppend('attendance_source', this.employee.attendance_source);
  safeAppend('person_id', this.employee.person_id);
  safeAppend('barcode_number', this.employee.barcode_number);

  // --- Dates ---
  safeAppend('emp_date_of_confirmation', formatDate(this.employee.emp_date_of_confirmation));
  safeAppend('emp_joined_date', formatDate(this.employee.emp_joined_date));

  // --- Foreign Keys (Converted to PK Integers) ---
  safeAppend('emp_branch_id', getPkValue(this.employee.emp_branch_id, this.branchList));
  safeAppend('emp_relegion', getPkValue(this.employee.emp_relegion, this.religionList));
  safeAppend('emp_nationality', getPkValue(this.employee.emp_nationality, this.nationalityList));
  safeAppend('emp_dept_id', getPkValue(this.employee.emp_dept_id, this.departmentList));
  safeAppend('emp_desgntn_id', getPkValue(this.employee.emp_desgntn_id, this.designationList));
  safeAppend('emp_ctgry_id', getPkValue(this.employee.emp_ctgry_id, this.categoryList));

  // Reporting Manager
  if (!this.employee.emp_reporting_manager || this.employee.emp_reporting_manager === '0') {
    formData.append('emp_reporting_manager', '');
  } else {
    safeAppend('emp_reporting_manager', getPkValue(this.employee.emp_reporting_manager));
  }

  // --- Booleans ---
  safeAppend('is_ess', this.employee.is_ess ? '1' : '0');
  safeAppend('emp_status', this.employee.emp_status ? '1' : '0');
  safeAppend('emp_ot_applicable', this.employee.emp_ot_applicable ? '1' : '0');
  safeAppend('is_active', this.employee.is_active ? '1' : '0');

  // --- Submit Request ---
  this.EmployeeService.updateEmp(this.employee.id, formData).subscribe({
    next: (response) => {
      // save family, qualification, bank, job history, documents and custom fields next;
      // the page reloads only when all of them are done (an immediate reload used to cancel them)
      // v1.12.0: the organisation fields first (the sections reload the page when done)
      const orgSave = this.orgFields ? this.orgFields.save(this.employee.id) : Promise.resolve('');
      orgSave.then(problem => {
        if (problem) { alert('The employee was saved, but not the organisation details: ' + problem); }
        this.saveAllSections();
      });
      this.isEditMode = false;
      this.selectedFile = null;
    },
    error: (error) => {
      console.error('Update Error:', error);
      if (error.error) {
        let messages: string[] = [];
        for (const key in error.error) {
          if (error.error.hasOwnProperty(key)) {
            messages.push(`${key}: ${error.error[key].join(', ')}`);
          }
        }
        alert(messages.join('\n'));
      }
    }
  });
}

removeSectionItem(
  section: 'family' | 'qualification' | 'bank' | 'jobHistory' | 'document',
  item: any,
  index: number
): void {

  if (!item?.id) {
    this.removeItemFromArray(section, index);
    alert('Removed Successfully!');
    return;
  }

  let removeRequest$: Observable<any>;

  switch (section) {

    case 'family':
      removeRequest$ = this.EmployeeService.RemoveEmpFamily(
        this.employee.id,
        item.id
      );
      break;

    case 'qualification':
      removeRequest$ = this.EmployeeService.RemoveQualification(
        this.employee.id,
        item.id
      );
      break;

    case 'bank':
      removeRequest$ = this.EmployeeService.RemoveBankDetail(
        this.employee.id,
        item.id
      );
      break;

    case 'jobHistory':
      removeRequest$ = this.EmployeeService.RemoveJobHistory(
        this.employee.id,
        item.id
      );
      break;

    case 'document':
      removeRequest$ = this.EmployeeService.RemoveDocument(
        this.employee.id,
        item.id
      );
      break;

    default:
      return;
  }

  removeRequest$.subscribe({
    next: () => {

      // Remove from current UI
      this.removeItemFromArray(section, index);

      alert('Removed Successfully!');

      // Reload only after API deletion is completed
      window.location.reload();
    },

    error: (error) => {
      console.error(`Remove ${section} Error:`, error);
      alert('Failed to remove item.');
    }
  });
}

private removeItemFromArray(
  section: 'family' | 'qualification' | 'bank' | 'jobHistory' | 'document',
  index: number
): void {

  switch (section) {

    case 'family':
      this.emp_family_details?.splice(index, 1);
      break;

    case 'qualification':
      this.Qualifications?.splice(index, 1);
      break;

    case 'bank':
      this.emp_bank_details?.splice(index, 1);
      break;

    case 'jobHistory':
      this.Jobhistorys?.splice(index, 1);
      break;

    case 'document':
      this.employeeDocuments?.splice(index, 1);
      break;
  }
}

saveAllSections(): void {

  // ---------- UPDATES ----------
  const familyReqs = (this.emp_family_details || []).map((member: any) =>
    this.EmployeeService.updateEmpFamily(this.employee.id, member.id, {
      ef_member_name: member.ef_member_name,
      emp_relation: member.emp_relation,
      ef_company_expence: member.ef_company_expence,
      ef_date_of_birth: member.ef_date_of_birth
    })
  );

  const qualificationReqs = (this.Qualifications || []).map((q: any) =>
    this.EmployeeService.updateQualification(this.employee.id, q.id, {
      emp_qualification: q.emp_qualification,
      emp_qf_year: q.emp_qf_year,
      emp_qf_subject: q.emp_qf_subject,
      emp_qf_instituition: q.emp_qf_instituition
    })
  );

  const bankReqs = (this.emp_bank_details || []).map((b: any) =>
    this.EmployeeService.updateBankDetail(this.employee.id, b.id, {
      bank_name: b.bank_name,
      branch_name: b.branch_name,
      account_number: b.account_number,
      bank_address: b.bank_address,
      route_code: b.route_code,
      iban_number: b.iban_number
    })
  );

  const jobHistoryReqs = (this.Jobhistorys || []).map((j: any) =>
    this.EmployeeService.updateJobHistory(this.employee.id, j.id, {
      emp_jh_company_name: j.emp_jh_company_name,
      emp_jh_designation: j.emp_jh_designation,
      emp_jh_from_date: j.emp_jh_from_date,
      emp_jh_end_date: j.emp_jh_end_date,
      emp_jh_leaving_salary_permonth: j.emp_jh_leaving_salary_permonth,
      emp_jh_reason: j.emp_jh_reason,
      emp_jh_years_experiance: j.emp_jh_years_experiance
    })
  );

  const documentReqs = (this.employeeDocuments || []).map((d: any) => {
    const docFormData = new FormData();
    docFormData.append('emp_doc_number', d.emp_doc_number || '');
    docFormData.append('emp_doc_issued_date', d.emp_doc_issued_date || '');
    docFormData.append('emp_doc_expiry_date', d.emp_doc_expiry_date || '');
    docFormData.append('document_type', d.document_type || '');
    docFormData.append('is_active', d.is_active ? '1' : '0');
    if (d._newFile) {
      docFormData.append('emp_doc_document', d._newFile, d._newFile.name);
    }
    return this.EmployeeService.updateDocument(this.employee.id, d.id, docFormData);
  });

  // ---------- DELETES ----------
  const familyDeleteReqs = this.deletedFamilyIds.map(id =>
    this.EmployeeService.RemoveEmpFamily(this.employee.id, id)
  );

  const qualificationDeleteReqs = this.deletedQualificationIds.map(id =>
    this.EmployeeService.RemoveQualification(this.employee.id, id)
  );

  const bankDeleteReqs = this.deletedBankIds.map(id =>
    this.EmployeeService.RemoveBankDetail(this.employee.id, id)
  );

  const jobHistoryDeleteReqs = this.deletedJobHistoryIds.map(id =>
    this.EmployeeService.RemoveJobHistory(this.employee.id, id)
  );

  const documentDeleteReqs = this.deletedDocumentIds.map(id =>
    this.EmployeeService.RemoveDocument(this.employee.id, id)
  );

  // ---------- RUN EVERYTHING ONCE ----------
  const allReqs: Observable<any>[] = [
    ...familyDeleteReqs,
    ...qualificationDeleteReqs,
    ...bankDeleteReqs,
    ...jobHistoryDeleteReqs,
    ...documentDeleteReqs,
    ...familyReqs,
    ...qualificationReqs,
    ...bankReqs,
    ...jobHistoryReqs,
    ...documentReqs
  ];

  forkJoin(allReqs.length ? allReqs : [of(null)]).subscribe({
    next: () => {
      this.deletedFamilyIds = [];
      this.deletedQualificationIds = [];
      this.deletedBankIds = [];
      this.deletedJobHistoryIds = [];
      this.deletedDocumentIds = [];
      this.saveAllCustomFields();
    },
    error: (err) => {
      console.error('Section update failed', err);
      const e = err?.error;
      alert('Employee saved, but some tabs were not: ' + (e ? Object.entries(e).map(([k, v]) => `${k}: ${([] as any[]).concat(v).join(' ')}`).join('; ') : 'please try again'));
      window.location.reload();
    }
  });
}



saveAllCustomFields(): void {
  const schema = localStorage.getItem('selectedSchema');
  const calls: Observable<any>[] = [];

  // the employee's own custom fields (the server updates the value or adds it)
  (this.detailCustom || []).filter((f: any) => f.value !== f.original).forEach((f: any) => {
    calls.push(this.http.post(`${this.apiUrl}/employee/api/custom-field-value/?schema=${schema}`, {
      emp_custom_field: f.emp_custom_field,
      field_value: f.data_type === 'checkbox' ? (f.value ? 'Yes' : 'No') : (f.value ?? ''),
      emp_master: this.employee_id,
    }));
  });

  (this.emp_family_details || []).forEach((member: any) => {
    (member.fam_custom_fields || []).forEach((field: any) => {
      const v = field.data_type === 'checkbox' && typeof field.field_value === 'boolean' ? (field.field_value ? 'Yes' : 'No') : field.field_value;
      if (field._new) {   // a designed field that had no value yet
        if (v !== '' && v !== null && v !== undefined) {
          calls.push(this.http.post(`${this.apiUrl}/employee/api/empfamily-customfieldvalue/?schema=${schema}`, { emp_custom_field: field.emp_custom_field, field_value: v, emp_family: member.id }));
        }
        return;
      }
      calls.push(
        this.http.patch(
          `${this.apiUrl}/employee/api/empfamily-customfieldvalue/${field.id}/?schema=${schema}`,
          { field_value: v }
        )
      );
    });
  });

  (this.Qualifications || []).forEach((q: any) => {
    (q.qualification_fields || []).forEach((field: any) => {
      const v = field.data_type === 'checkbox' && typeof field.field_value === 'boolean' ? (field.field_value ? 'Yes' : 'No') : field.field_value;
      if (field._new) {   // a designed field that had no value yet
        if (v !== '' && v !== null && v !== undefined) {
          calls.push(this.http.post(`${this.apiUrl}/employee/api/empQualification-customfieldvalue/?schema=${schema}`, { emp_custom_field: field.emp_custom_field, field_value: v, emp_qualification: q.id }));
        }
        return;
      }
      calls.push(
        this.http.patch(
          `${this.apiUrl}/employee/api/empQualification-customfieldvalue/${field.id}/?schema=${schema}`,
          { field_value: v }
        )
      );
    });
  });

  (this.Jobhistorys || []).forEach((j: any) => {
    (j.job_history_custom_fields || []).forEach((field: any) => {
      const v = field.data_type === 'checkbox' && typeof field.field_value === 'boolean' ? (field.field_value ? 'Yes' : 'No') : field.field_value;
      if (field._new) {   // a designed field that had no value yet
        if (v !== '' && v !== null && v !== undefined) {
          calls.push(this.http.post(`${this.apiUrl}/employee/api/empjob-history-customfieldvalue/?schema=${schema}`, { emp_custom_field: field.emp_custom_field, field_value: v, emp_job_history: j.id }));
        }
        return;
      }
      calls.push(
        this.http.patch(
          `${this.apiUrl}/employee/api/empjob-history-customfieldvalue/${field.id}/?schema=${schema}`,
          { field_value: v }
        )
      );
    });
  });

  (this.employeeDocuments || []).forEach((d: any) => {
    (d.doc_custom_fields || []).forEach((field: any) => {
      const v = field.data_type === 'checkbox' && typeof field.field_value === 'boolean' ? (field.field_value ? 'Yes' : 'No') : field.field_value;
      if (field._new) {   // a designed field that had no value yet
        if (v !== '' && v !== null && v !== undefined) {
          calls.push(this.http.post(`${this.apiUrl}/employee/api/Documents-customfieldvalue/?schema=${schema}`, { emp_custom_field: field.emp_custom_field, field_value: v, emp_documents: d.id }));
        }
        return;
      }
      calls.push(
        this.http.patch(
          `${this.apiUrl}/employee/api/Documents-customfieldvalue/${field.id}/?schema=${schema}`,
          { field_value: v }
        )
      );
    });
  });

  forkJoin(calls.length ? calls : [of(null)]).subscribe({
    next: () => {
      alert('Employee Details Updated Successfully!');
      window.location.reload();
    },
    error: (err) => {
      console.error('Custom field update failed', err);
      const e = err?.error;
      alert('Employee saved, but some custom fields were not: ' + (e ? Object.values(e).flat().join(' ') : 'please try again'));
      window.location.reload();
    }
  });
}

qualificationBackup: any = null;
bankDetailsBackup: any = null;
jobHistoryBackup: any = null;
documentsBackup: any = null;



toggleEditMode(): void {
  if (!this.isEditMode) {
    // 1. Backup original data
    this.employeeBackup = JSON.parse(JSON.stringify(this.employee));
    this.empFamilyBackup = JSON.parse(JSON.stringify(this.emp_family_details));
    this.qualificationBackup = JSON.parse(JSON.stringify(this.Qualifications || []));
    this.bankDetailsBackup = JSON.parse(JSON.stringify(this.emp_bank_details || []));
    this.jobHistoryBackup = JSON.parse(JSON.stringify(this.Jobhistorys || []));
    this.documentsBackup = JSON.parse(JSON.stringify(this.employeeDocuments || [])); // NEW

    // 2. Fetch master lists if they are empty
    if (!this.departments.length) this.loadDepartments();
    if (!this.designations.length) this.loadDesignation();
    if (!this.catogories.length) this.loadcatg();
    if (!this.branches.length) this.LoadBranch();
    if (!this.Religions.length) this.loadReligoin();
    if (!this.Nationations.length) this.loadNationality();




    // Ensure list APIs are called if they aren't loaded yet
    if (!this.Religions.length) this.loadReligoin();
    if (!this.Nationations.length) this.loadNationality();

    // Map Religion text to ID if needed
    if (typeof this.employee.emp_relegion === 'string') {
      const foundRel = this.Religions.find(r => r.religion?.toLowerCase() === this.employee.emp_relegion.toLowerCase());
      if (foundRel) this.employee.emp_relegion = foundRel.id;
    }

    // Map Nationality text to ID if needed
    if (typeof this.employee.emp_nationality === 'string') {
      const foundNat = this.Nationations.find(n => n.N_name?.toLowerCase() === this.employee.emp_nationality.toLowerCase());
      if (foundNat) this.employee.emp_nationality = foundNat.id;
    }

    // Format Date strings for HTML5 date inputs (YYYY-MM-DD)
    if (this.employee.emp_date_of_birth) {
      this.employee.emp_date_of_birth = this.employee.emp_date_of_birth.split('T')[0];
    }
    if (this.employee.emp_joined_date) {
      this.employee.emp_joined_date = this.employee.emp_joined_date.split('T')[0];
    }

    // 3. Convert string titles to IDs if needed
    this.mapFieldsToIds();



     // Format family DOBs for <input type="date">
    this.emp_family_details.forEach((m: any) => {
      if (m.ef_date_of_birth) {
        m.ef_date_of_birth = m.ef_date_of_birth.split('T')[0];
      }
    });



  }
  this.isEditMode = !this.isEditMode;
}

mapFieldsToIds(): void {
  // Department
  if (typeof this.employee.emp_dept_id === 'string') {
    const found = this.departments.find(d => d.dept_name.toLowerCase() === this.employee.emp_dept_id.toLowerCase());
    if (found) this.employee.emp_dept_id = found.id;
  }

  // Designation
  if (typeof this.employee.emp_desgntn_id === 'string') {
    const found = this.designations.find(d => d.desgntn_job_title.toLowerCase() === this.employee.emp_desgntn_id.toLowerCase());
    if (found) this.employee.emp_desgntn_id = found.id;
  }

  // Category
  if (typeof this.employee.emp_ctgry_id === 'string') {
    const found = this.catogories.find(c => c.ctgry_title.toLowerCase() === this.employee.emp_ctgry_id.toLowerCase());
    if (found) this.employee.emp_ctgry_id = found.id;
  }

  // Branch
  if (typeof this.employee.emp_branch_id === 'string') {
    const found = this.branches.find(b => b.branch_name.toLowerCase() === this.employee.emp_branch_id.toLowerCase());
    if (found) this.employee.emp_branch_id = found.id;
  }

  // Religion
  if (typeof this.employee.emp_relegion === 'string') {
    const found = this.Religions.find(r => r.name?.toLowerCase() === this.employee.emp_relegion.toLowerCase());
    if (found) this.employee.emp_relegion = found.id;
  }

  // Nationality
  if (typeof this.employee.emp_nationality === 'string') {
    const found = this.Nationations.find(n => n.N_name?.toLowerCase() === this.employee.emp_nationality.toLowerCase());
    if (found) this.employee.emp_nationality = found.id;
  }


  
}

cancelEdit(): void {
  if (this.employeeBackup) {
    this.employee = JSON.parse(JSON.stringify(this.employeeBackup));
  }
  if (this.empFamilyBackup) {
    this.emp_family_details = JSON.parse(JSON.stringify(this.empFamilyBackup));
  }
  if (this.qualificationBackup) {
    this.Qualifications = JSON.parse(JSON.stringify(this.qualificationBackup));
  }
  if (this.bankDetailsBackup) {
    this.emp_bank_details = JSON.parse(JSON.stringify(this.bankDetailsBackup));
  }
  if (this.jobHistoryBackup) {
    this.Jobhistorys = JSON.parse(JSON.stringify(this.jobHistoryBackup));
  }
  if (this.documentsBackup) {
    this.employeeDocuments = JSON.parse(JSON.stringify(this.documentsBackup));
  }
  this.isEditMode = false;
  this.selectedFile = null;
}




  // saveFamilyMembers(): void {
  //   const requests = (this.emp_family_details || []).map((member: any) => {
  //     const payload = {
  //       ef_member_name: member.ef_member_name,
  //       emp_relation: member.emp_relation,
  //       ef_company_expence: member.ef_company_expence,
  //       ef_date_of_birth: member.ef_date_of_birth
  //     };
  //     return this.EmployeeService.updateEmpFamily(this.employee.id, member.id, payload);
  //   });
  
  //   forkJoin(requests.length ? requests : [of(null)]).subscribe({
  //     next: () => this.saveFamilyCustomFields(),
  //     error: (err) => console.error('Family update failed', err)
  //   });
  // }

  //   saveQualifications(): void {
  //   const requests = (this.Qualifications || []).map((q: any) => {
  //     const payload = {
  //     emp_qualification: q.emp_qualification,
  //     emp_qf_year: q.emp_qf_year,
  //     emp_qf_subject: q.emp_qf_subject,
  //     emp_qf_instituition: q.emp_qf_instituition
  //     };
  //     return this.EmployeeService.updateQualification(this.employee.id, q.id, payload);
  //   });
  
  //   forkJoin(requests.length ? requests : [of(null)]).subscribe({
  //     next: () => this.saveFamilyCustomFields(),
  //     error: (err) => console.error('Family update failed', err)
  //   });
  // }

// saveQualifications(): void {
//   const requests = (this.Qualifications || []).map((q: any) =>
//     this.EmployeeService.updateQualification(this.employee.id, q.id, {
//       emp_qualification: q.emp_qualification,
//       emp_qf_year: q.emp_qf_year,
//       emp_qf_subject: q.emp_qf_subject,
//       emp_qf_instituition: q.emp_qf_instituition
//     })
//   );
//   forkJoin(requests.length ? requests : [of(null)]).subscribe({
//     next: () => this.saveBankDetails(),
//     error: (err) => console.error('Qualification update failed', err)
//   });
// }


// saveBankDetails(): void {
//   const requests = (this.emp_bank_details || []).map((b: any) =>
//     this.EmployeeService.updateBankDetail(this.employee.id, b.id, {
//       bank_name: b.bank_name,
//       branch_name: b.branch_name,
//       account_number: b.account_number,
//       bank_address: b.bank_address,
//       route_code: b.route_code,
//       iban_number: b.iban_number
//     })
//   );
//   forkJoin(requests.length ? requests : [of(null)]).subscribe({
//     next: () => this.saveJobHistory(),
//     error: (err) => console.error('Bank details update failed', err)
//   });
// }

// saveJobHistory(): void {
//   const requests = (this.Jobhistorys || []).map((j: any) =>
//     this.EmployeeService.updateJobHistory(this.employee.id, j.id, {
//       emp_jh_company_name: j.emp_jh_company_name,
//       emp_jh_designation: j.emp_jh_designation,
//       emp_jh_from_date: j.emp_jh_from_date,
//       emp_jh_end_date: j.emp_jh_end_date,
//       emp_jh_leaving_salary_permonth: j.emp_jh_leaving_salary_permonth,
//       emp_jh_reason: j.emp_jh_reason,
//       emp_jh_years_experiance: j.emp_jh_years_experiance
//     })
//   );
//   forkJoin(requests.length ? requests : [of(null)]).subscribe({
//     next: () => this.saveDocuments(),
//     error: (err) => console.error('Job history update failed', err)
//   });
// }

// saveDocuments(): void {
//   const requests = (this.employeeDocuments || []).map((d: any) => {
//     const formData = new FormData();
//     formData.append('emp_doc_number', d.emp_doc_number || '');
//     formData.append('emp_doc_issued_date', d.emp_doc_issued_date || '');
//     formData.append('emp_doc_expiry_date', d.emp_doc_expiry_date || '');
//     formData.append('document_type', d.document_type || '');
//     formData.append('is_active', d.is_active ? '1' : '0');
//     if (d._newFile) {
//       formData.append('emp_doc_document', d._newFile, d._newFile.name);
//     }
//     return this.EmployeeService.updateDocument(this.employee.id, d.id, formData);
//   });
//   forkJoin(requests.length ? requests : [of(null)]).subscribe({
//     next: () => this.saveFamilyMembers(),
//     error: (err) => console.error('Document update failed', err)
//   });
// }

onDocFileSelected(event: any, document: any): void {
  if (event.target.files && event.target.files.length > 0) {
    document._newFile = event.target.files[0];
  }
}

// v1.16.0: "Fill from document" for the new file of a document being edited – number and dates only (the user confirms)
async fillDocFromFile(document: any): Promise<void> {
  if (!document?._newFile) { return; }
  const v = await openDocFill(this.dialog, document._newFile, [], {
    emp_doc_number: document.emp_doc_number, emp_doc_issued_date: document.emp_doc_issued_date, emp_doc_expiry_date: document.emp_doc_expiry_date,
  }, ['emp_doc_number', 'emp_doc_issued_date', 'emp_doc_expiry_date'], { empId: this.employee?.id, inForm: true });   // v1.53.2
  if (!v) { return; }
  if (v.emp_doc_number !== undefined) { document.emp_doc_number = v.emp_doc_number; }
  if (v.emp_doc_issued_date !== undefined) { document.emp_doc_issued_date = v.emp_doc_issued_date; }
  if (v.emp_doc_expiry_date !== undefined) { document.emp_doc_expiry_date = v.emp_doc_expiry_date; }
}

  // saveFamilyCustomFields(): void {
  //   const schema = localStorage.getItem('selectedSchema');
  //   const calls: Observable<any>[] = [];
  
  //   this.emp_family_details.forEach((member: any) => {
  //     (member.fam_custom_fields || []).forEach((field: any) => {
  //       calls.push(
  //         this.http.put(
  //           `${this.apiUrl}/employee/api/empfamily-customfieldvalue/${field.id}/?schema=${schema}`,
  //           { field_value: field.field_value }
  //         )
  //       );
  //     });
  //   });
  
  //   forkJoin(calls.length ? calls : [of(null)]).subscribe({
  //     next: () => {
  //       alert('Employee & Family Details Updated Successfully!');
  //       this.isEditMode = false;
  //       this.selectedFile = null;
  //       this.ngOnInit();
  //     },
  //     error: (err) => console.error('Custom field update failed', err)
  //   });
  // }

  //   saveQualificationCustomFields(): void {
  //   const schema = localStorage.getItem('selectedSchema');
  //   const calls: Observable<any>[] = [];
  
  //   this.Qualifications.forEach(( q: any) => {
  //     ( q.quali_custom_fields || []).forEach((field: any) => {
  //       calls.push(
  //         this.http.put(
  //           `${this.apiUrl}/employee/api/empfamily-customfieldvalue/${field.id}/?schema=${schema}`,
  //           { field_value: field.field_value }
  //         )
  //       );
  //     });
  //   });
  
  //   forkJoin(calls.length ? calls : [of(null)]).subscribe({
  //     next: () => {
  //       alert('Employee & Family Details Updated Successfully!');
  //       this.isEditMode = false;
  //       this.selectedFile = null;
  //       this.ngOnInit();
  //     },
  //     error: (err) => console.error('Custom field update failed', err)
  //   });
  // }

  deletedFamilyIds: number[] = [];
  deletedQualificationIds: number[] = [];
  deletedBankIds: number[] = [];
  deletedJobHistoryIds: number[] = [];
  deletedDocumentIds: number[] = [];

  removeFamilyMember(member: any, index: number): void {
    this.emp_family_details.splice(index, 1);
    // if it already exists on the server, track it so saveEmployee() can delete it too
    if (member.id) {
      this.deletedFamilyIds = this.deletedFamilyIds || [];
      this.deletedFamilyIds.push(member.id);
    }
  }

  removeQualification(item: any, index: number): void {
  this.Qualifications?.splice(index, 1);
  if (item.id) { this.deletedQualificationIds.push(item.id); }
}

removeBankDetail(item: any, index: number): void {
  this.emp_bank_details?.splice(index, 1);
  if (item.id) { this.deletedBankIds.push(item.id); }
}

removeJobHistory(item: any, index: number): void {
  this.Jobhistorys?.splice(index, 1);
  if (item.id) { this.deletedJobHistoryIds.push(item.id); }
}

removeDocument(item: any, index: number): void {
  this.employeeDocuments.splice(index, 1);
  if (item.id) { this.deletedDocumentIds.push(item.id); }
}


  branches:any[] = [];
  departments:any[] = [];
  designations:any[] = [];
  catogories:any[] =[];


  Religions: any[] = [];
  Nationations: any[] = [];



  loadReligoin(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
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

  
LoadBranch(callback?: Function) {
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
// ✅ Auto select first branch
if (this.branches.length > 0) {
this.emp_branch_id = this.branches[0].id;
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

loadDepartments(): void {
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {

  this.CompanyRegistrationService.getDepartmentsList(selectedSchema).subscribe(
    (result: any) => {
      this.departments = result;
    },
    (error: any) => {
      console.error('Error fetching countries:', error);
    }
  );
  }
}



loadDesignation(): void {

  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
  this.CompanyRegistrationService.getDesignationList(selectedSchema).subscribe(
    (result: any) => {
      this.designations = result;
    },
    (error: any) => {
      console.error('Error fetching designations:', error);
    }
  );
  }
}


loadcatg(): void {
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
  this.CompanyRegistrationService.getcatgoriesList(selectedSchema).subscribe(
    (result: any) => {
      this.catogories = result;
    },
    (error: any) => {
      console.error('Error fetching catogories:', error);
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




}
