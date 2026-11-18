import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { zAsk } from '../shared-ui/z-confirm';   // v1.67.24
import { zToast } from '../shared-ui/z-toast';   // v1.26.0
import { environment } from '../../environments/environment';   // v1.13.1
import { HttpClient } from '@angular/common/http';
import { Component, ViewChild, inject } from '@angular/core';
import { EmpOrgColumnsService } from '../org-structure/emp-org-columns.service';   // v1.12.0
import { AuthenticationService } from '../login/authentication.service';
import { SessionService } from '../login/session.service';
import { LeaveService } from '../leave-master/leave.service';
import { DesignationService } from '../designation-master/designation.service';
import { EmployeeService } from '../employee-master/employee.service';
import { CatogaryService } from '../catogary-master/catogary.service';
import { Route, Router } from '@angular/router';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import {combineLatest, forkJoin, Subscription } from 'rxjs';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window


@Component({
  selector: 'app-pay-roll',
  templateUrl: './pay-roll.component.html',
  styleUrl: './pay-roll.component.css'
})
export class PayRollComponent {
  readonly orgCols = inject(EmpOrgColumnsService);   // v1.12.0: location / division / section … columns when switched on

  private dataSubscription?: Subscription;



  created_by:any='';


  // name:any='';
  // formula_text: string = ''; // Initialize empty
  // description:any='';




  name:any='';
  year:any='';
  month:any='';
  payment_date:any='';

  document_number: number | string | null = null;

  automaticNumbering: boolean = false;

  branch:any='';
  department:any='';
  category:any='';


  payslip_pdf: File | null = null;
  payroll:any='';


  basic_salary:any='';
  gross_salary:any=''; 
  net_salary:any=''; 
  total_deductions:any=''; 
  total_additions:any=''; 


  amount:any=''; 
  payslip:any=''; 
  component:any=''; 


  registerButtonClicked: boolean = false;



  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean =false;
  hasEditPermission: boolean = false;

userId: number | null | undefined;
userDetails: any;
userDetailss: any;
schemas: string[] = []; // Array to store schema names

employees: any[] = [];
Salarycomponent: any[] = [];
filteredEmployees: any[] = [];


Payrolls: any[] = [];
PayrollSettings: any[] = [];
PaySlips: any[] = [];
PaySlipsComponent: any[] = [];
PaySlipsConfrimed: any[] = [];



Branches: any[] = [];
Departments: any[] = [];
Categories: any[] = [];
Designations: any[] = [];


// ============================================================
// FILTER SELECTIONS
// ============================================================

selectedBranches: number[] = [];


selectedDepartments: number[] = [];
selectedCategories: number[] = [];
selectedDesignations: number[] = [];


// ============================================================
// FILTER SEARCH
// ============================================================

branchsearch: string = '';
departmentsearch: string = '';
categorysearch: string = '';
designationsearch: string = '';


// ============================================================
// EMPLOYEE FILTER / PAGINATION
// ============================================================

allEmployeesSelected: boolean = false;

SearchEmployee: string = '';

pagedEmployees: any[] = [];

currentPage: number = 1;
pageSize: number = 100000; // all rows: paging is done by the shared list footer (50 / 100 / 500 / 1000)
totalPages: number = 1;
pageNumbers: number[] = [];


trialSearchQuery: string = '';
filteredTrialPaySlips: any[] = [];

// ============================================================
// TRIAL PAY SHEET — FILTER SELECTIONS (separate from Final)
// ============================================================
trialSelectedStatuses: string[] = [];
trialSelectedYears: number[] = [];
trialSelectedMonths: number[] = [];

trialStatusOptions: string[] = [];
trialYearOptions: number[] = [];
trialMonthOptions = [
  { value: 1, label: 'January' },  { value: 2, label: 'February' },
  { value: 3, label: 'March' },    { value: 4, label: 'April' },
  { value: 5, label: 'May' },      { value: 6, label: 'June' },
  { value: 7, label: 'July' },     { value: 8, label: 'August' },
  { value: 9, label: 'September' },{ value: 10, label: 'October' },
  { value: 11, label: 'November' },{ value: 12, label: 'December' }
];

trialStatusSearch: string = '';
trialYearSearch: string = '';
trialMonthSearch: string = '';

showTrialFilterPanel: boolean = false;



// ============================================================
// MATERIAL SELECT REFERENCES
// ============================================================

@ViewChild('branchSelect') branchSelect!: MatSelect;
@ViewChild('deptSelect') deptSelect!: MatSelect;
@ViewChild('catSelect') catSelect!: MatSelect;
@ViewChild('selectdes') selectdes!: MatSelect;









  constructor(
    private http: HttpClient,
    private authService: AuthenticationService,
    private sessionService: SessionService,
    private leaveService:LeaveService,
    private DesignationService: DesignationService,
    private EmployeeService:EmployeeService,
    private categoryService:CatogaryService,
    private router: Router,
    private employeeService: EmployeeService,
    private DepartmentServiceService: DepartmentServiceService, 


    
    ) {}

    ngOnInit(): void {


 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.EmployeeService.selectedSchema$,
  this.EmployeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchPayrollRun(schema, branchIds);  
    this.fetchLoadPaySlip(schema, branchIds);  
    this.fetchLoadConfrimedPayslip(schema, branchIds);  


  }
});

 // Listen for sidebar changes so the dropdown updates instantly
 this.EmployeeService.selectedBranches$.subscribe(ids => {
  this.LoadBranch();
  this.loadEmp(); 
  this.LoadSalaryCom();
  // this.LoadPayrollSettings();  // endpoint payroll/api/PayrollFormula no longer exists (404) and the data is unused
  this.LoadPaySlipComponent();
  this.LoadDepartment();
  this.LoadCategory();
  this.loadDesignations();


});



      const selectedSchema = this.authService.getSelectedSchema();
      if (selectedSchema) {


      // this.LoadEmployee(selectedSchema);
      // this.LoadSalaryCom(selectedSchema);
this.LoadCategory();
// this.LoadPayroll(selectedSchema);
// this.LoadPayrollSettings(selectedSchema);
// this.LoadPaySlip(selectedSchema)
// this.LoadConfrimedPayslip(selectedSchema)

// this.LoadSalaryCom(selectedSchema)
// this.LoadPaySlipComponent(selectedSchema);

// this.LoadBranch(selectedSchema);
// this.LoadDepartment(selectedSchema);



      }


      this.userId = this.sessionService.getUserId();
if (this.userId !== null) {
  this.authService.getUserData(this.userId).subscribe(
    async (userData: any) => {
      this.userDetails = userData; // Store user details in userDetails property

      this.created_by = this.userId;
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

               
                this.hasAddPermission = this.checkGroupPermission('add_payrollrun', groupPermissions);
                console.log('Has add permission:', this.hasAddPermission);
                
                this.hasEditPermission = this.checkGroupPermission('change_payrollrun', groupPermissions);
                console.log('Has edit permission:', this.hasEditPermission);
  
               this.hasDeletePermission = this.checkGroupPermission('delete_payrollrun', groupPermissions);
               console.log('Has delete permission:', this.hasDeletePermission);
  

                this.hasViewPermission = this.checkGroupPermission('view_payrollrun', groupPermissions);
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



  //   exportToExcel(): void {

  //      if (!this.filteredPaySlips || this.filteredPaySlips.length === 0) {
  //   alert('No payslip data to export.');
  //   return;
  // }

  //     const exportData = this.filteredPaySlips.map((p, index) => {
  //       const components = p.components?.map((c: { component_name: any; component_type: any; payslip_amount: any; }) =>
  //         `${c.component_name} (${c.component_type}): ${c.payslip_amount}`
  //       ).join(' | ') || '';
    
  //       return {
  //         No: index + 1,
  //         Employee: p.employee,
  //         'Payroll Name': p.payroll_run?.name,
  //         Year: p.payroll_run?.year,
  //         Month: this.getMonthName(p.payroll_run?.month),
  //         'Gross Salary': p.gross_salary,
  //         'Net Salary': p.net_salary,
  //         'Total Additions': p.total_additions,
  //         'Total Deductions': p.total_deductions,
  //         'Pro Rata Adjustment': p.pro_rata_adjustment,
  //         // Arrears: p.arrears,
  //         'Working Days': p.total_working_days,
  //         'Days Worked': p.days_worked,
  //         Status: p.status,
  //         Components: components
  //       };
  //     });
    
  //     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  //     const workbook: XLSX.WorkBook = {
  //       Sheets: { 'Payslips': worksheet },
  //       SheetNames: ['Payslips']
  //     };
    
  //     const excelBuffer: any = XLSX.write(workbook, {
  //       bookType: 'xlsx',
  //       type: 'array'
  //     });
    
  //     const blobData: Blob = new Blob([excelBuffer], {
  //       type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
  //     });
    
  //     FileSaver.saveAs(blobData, `Payslips_${new Date().toISOString().slice(0,10)}.xlsx`);
  //   }


  async exportDetailedPayslips(): Promise<void> {
    const selectedSchema = this.authService.getSelectedSchema();
  
    if (!selectedSchema) {
      alert('No schema selected.');
      return;
    }
  
    // v1.26.0: the newest run in the final pay sheet (the list is ordered by run now – [0] was the oldest); when the
    // sheet holds several runs the user picks one
    const runs = Array.from(new Map((this.PaySlipsConfrimed || []).filter((p: any) => p?.payroll_run?.id)
      .map((p: any) => [p.payroll_run.id, p.payroll_run])).values()).sort((a: any, b: any) => b.id - a.id) as any[];
    let payrollRunId = runs[0]?.id;
    if (runs.length > 1) {
      const pick = (await zAsk('Export which payroll run?\n' + runs.map((r, i) => `${i + 1}. ${r.name || ''} (${r.month}/${r.year})`).join('\n'), '1'));
      if (pick === null) { return; }
      payrollRunId = runs[Math.max(0, Math.min(runs.length - 1, (parseInt(pick, 10) || 1) - 1))]?.id;
    }
  
    if (!payrollRunId) {
      alert('No payroll run available for detailed payslip export.');
      return;
    }
  
    const url =
      `${environment.apiBaseUrl}/payroll/api/PayrollRun/${payrollRunId}/detailed-payslips/` +
      `?schema=${encodeURIComponent(selectedSchema)}`;
  
    this.isLoading = true;
  
    // Fetch JSON directly (not a blob) — we build the xlsx client-side
    this.http.get<any[]>(url).subscribe({
      next: (data: any[]) => {
        this.isLoading = false;
  
        if (!data || data.length === 0) {
          alert('No detailed payslip data available.');
          return;
        }
  
        this.buildDetailedPayslipExcel(data, payrollRunId);
        zToast(`Detailed payslips downloaded – ${data.length} employees.`, 'ok');   // v1.26.0: say what happened
      },
      error: (error: any) => {
        this.isLoading = false;
        console.error('Detailed payslip export failed:', error);
        alert('Failed to export detailed payslips.');
      }
    });
  }
  
  private buildDetailedPayslipExcel(data: any[], payrollRunId: number): void {
  
    // ---- 1. Discover dynamic component columns (same logic as your table's componentColumns) ----
    const componentColumnsSet = new Set<string>();
    data.forEach(p => (p.components || []).forEach((c: any) => componentColumnsSet.add(c.component_name)));
    const componentColumns = Array.from(componentColumnsSet);
  
    // ---- 2. Base header row (mirrors your <th> order exactly) ----
    const baseHeaders = [
      'No', 'Employee Code', 'Employee Name', 'Payroll Name', 'Year', 'Month',
      'Gross Salary', 'Total Additions', 'Total Deductions', 'Net Salary',
      'Pro Rata Adjustment', 'Working Days', 'Days Worked', 'Arrears', 'Status',
    ];
  
    const headers = [...baseHeaders, ...componentColumns];
  
    // ---- 3. Build row data (array-of-arrays keeps column order exact) ----
    const rows: any[][] = data.map((p, index) => {
      const baseRow = [
        index + 1,
        p.employee_code,
        p.employee_name,
        p.payroll_run?.name,
        p.payroll_run?.year,
        this.getMonthName(p.payroll_run?.month),
        Number(p.gross_salary),
        Number(p.total_additions),
        Number(p.total_deductions),
        Number(p.net_salary),
        Number(p.pro_rata_adjustment),
        p.total_working_days,
        p.days_worked,
        Number(p.arrears),
        p.status,
      ];
  
      const componentValues = componentColumns.map(name =>
        this.getComponentAmountFromList(p.components, name)
      );
  
      return [...baseRow, ...componentValues];
    });
  
    // ---- 4. Build worksheet from header + rows ----
    const sheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  
    // ---- 5. Column widths (approximates your table's column sizing) ----
    const baseWidths = [
      { wch: 5 },  // No
      { wch: 16 }, // Employee Code
      { wch: 20 }, // Employee Name
      { wch: 14 }, // Payroll Name
      { wch: 8 },  // Year
      { wch: 12 }, // Month
      { wch: 14 }, // Gross Salary
      { wch: 15 }, // Total Additions
      { wch: 16 }, // Total Deductions
      { wch: 14 }, // Net Salary
      { wch: 18 }, // Pro Rata Adjustment
      { wch: 13 }, // Working Days
      { wch: 13 }, // Days Worked
      { wch: 12 }, // Arrears
      { wch: 12 }, // Status
    ];
    const componentWidths = componentColumns.map(() => ({ wch: 14 }));
    worksheet['!cols'] = [...baseWidths, ...componentWidths];
  
    // ---- 6. Freeze header row (view stays fixed on scroll) ----
    worksheet['!freeze'] = { xSplit: 0, ySplit: 1 };
    worksheet['!views'] = [{ state: 'frozen', ySplit: 1 }];
  
    // ---- 7. Number formats for money columns ----
    const moneyColIndexes = [6, 7, 8, 9, 10, 13]; // gross, additions, deductions, net, pro-rata, arrears
    const componentStartIndex = baseHeaders.length;
    const allMoneyColIndexes = [
      ...moneyColIndexes,
      ...componentColumns.map((_, i) => componentStartIndex + i),
    ];
  
    const range = XLSX.utils.decode_range(worksheet['!ref']!);
    for (let R = range.s.r + 1; R <= range.e.r; R++) {
      allMoneyColIndexes.forEach(C => {
        const cellRef = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = worksheet[cellRef];
        if (cell) cell.z = '#,##0.00';
      });
    }
  
    // ---- 8. Auto-filter on header row ----
    worksheet['!autofilter'] = { ref: worksheet['!ref']! };
  
    // ---- 9. Optional: separate Leave Balances sheet ----
    const leaveRows: any[][] = [];
    data.forEach(p => {
      (p.leave_balances || []).forEach((lb: any) => {
        leaveRows.push([
          p.employee_code,
          p.employee_name,
          lb.leave_type,
          lb.balance,
          lb.openings,
          lb.updated_at,
        ]);
      });
    });
    const leaveSheet = XLSX.utils.aoa_to_sheet([
      ['Employee Code', 'Employee Name', 'Leave Type', 'Balance', 'Openings', 'Updated At'],
      ...leaveRows,
    ]);
    leaveSheet['!cols'] = [
      { wch: 16 }, { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 20 },
    ];
  
    // ---- 10. Build workbook with both sheets ----
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Detailed Payslips');
    XLSX.utils.book_append_sheet(workbook, leaveSheet, 'Leave Balances');
  
    // ---- 11. Write and save ----
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fileName = `Detailed_Payslips_${payrollRunId}_${zLocalIso()}.xlsx`;
    FileSaver.saveAs(blob, fileName);
  }
  
  // ---- Helpers ----
  
  private getComponentAmountFromList(components: any[] | undefined, componentName: string): number {
    if (!components) return 0;
    const match = components.find(c => c.component_name === componentName);
    return match ? Number(match.amount) : 0;
  }





  exportToExcel(exportAll: boolean = true): void {

    const sourceData = exportAll ? this.PaySlipsConfrimed : this.filteredPaySlips;
  
    if (!sourceData || sourceData.length === 0) {
      alert('No payslip data to export.');
      return;
    }
  
    // Step 1: Collect all unique component names across the export set
    const componentNamesSet = new Set<string>();
  
    sourceData.forEach((p: any) => {
      p.components?.forEach((c: any) => {
        if (c.component_name) {
          componentNamesSet.add(c.component_name);
        }
      });
    });
  
    const componentNames = Array.from(componentNamesSet);
  
    // Step 2: Build export rows with each component as its own column
    const exportData = sourceData.map((p: any, index: number) => {
  
      const baseRow: any = {
        No: index + 1,
        Employee: p.employee,
        'Payroll Name': p.payroll_run?.name,
        Year: p.payroll_run?.year,
        Month: this.getMonthName(p.payroll_run?.month),
        'Gross Salary': p.gross_salary,
        'Net Salary': p.net_salary,
        'Total Additions': p.total_additions,
        'Total Deductions': p.total_deductions,
        'Pro Rata Adjustment': p.pro_rata_adjustment,
        'Working Days': p.total_working_days,
        'Days Worked': p.days_worked,
        Status: p.status
      };
  
      // Add one column per component name, filled with this employee's amount (blank if none)
      componentNames.forEach(name => {
        const match = p.components?.find((c: any) => c.component_name === name);
        baseRow[name] = match ? match.payslip_amount : '';
      });
  
      return baseRow;
    });
  
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
    const workbook: XLSX.WorkBook = {
      Sheets: { 'Payslips': worksheet },
      SheetNames: ['Payslips']
    };
  
    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array'
    });
  
    const blobData: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
    });
  
    const suffix = exportAll ? 'All' : 'Filtered';
    FileSaver.saveAs(blobData, `Payslips_${suffix}_${zLocalIso()}.xlsx`);
  }
    



    checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
      return groupPermissions.some(permission => permission.codename === codeName);
      }



      // RegisterPayrollSettings(): void {
      //   this.registerButtonClicked = true;
      
      //   // Frontend validation
      //   if (!this.name || !this.formula_text ) {
      //     alert('Please fill in all required fields.');
      //     return;
      //   }
      
      //   const formData = new FormData();
      //   formData.append('name', this.name);
      //   formData.append('formula_text', this.formula_text);
      //   formData.append('description', this.description);
   

      //   this.leaveService.requestPayrollSettings(formData).subscribe(
      //     (response) => {
      //       console.log('Registration successful', response);
      //       alert('Payroll Formula has been added');
      //       window.location.reload();
      //     },
      //     (error) => {
      //       console.error('Added failed', error);
      
      //       // Extract backend error message
      //       let errorMessage = 'An unexpected error occurred. Please try again.';
      
      //       if (error.error) {
      //         if (typeof error.error === 'string') {
      //           errorMessage = error.error; // If backend returns a string message
      //         } else if (error.error.detail) {
      //           errorMessage = error.error.detail; // If backend returns { detail: "message" }
      //         } else if (error.error.non_field_errors) {
      //           errorMessage = error.error.non_field_errors.join(', '); // Handle non-field errors array
      //         } else {
      //           // Handle field-specific errors
      //           const fieldErrors = Object.keys(error.error).map(field => `${field}: ${error.error[field]}`).join('\n');
      //           errorMessage = fieldErrors || errorMessage;
      //         }
      //       }
      
      //       alert(errorMessage); // Show extracted error
      //     }
      //   );
      // }
      

 
      
      
      isLoading: boolean = false;

requestPayRoll(): void {
  this.registerButtonClicked = true;

  if (!this.name || !this.year || !this.month) {
    alert('Please fill in all required fields.');
    return;
  }

  const branchIds = (this.selectedBranches || [])
    .map((id: any) => Number(id))
    .filter((id: number) => !isNaN(id) && id > 0);

  if (branchIds.length === 0) {
    alert('Please select at least one branch to run payroll.');
    return;
  }

  const selectedEmployeeIds = this.filteredEmployees
    .filter((e: any) => e.selected)
    .map((e: any) => Number(e.id));

  const payload = {
    name: this.name,
    year: Number(this.year),
    month: Number(this.month),
    payment_date: this.payment_date || null,
    document_number: this.document_number || null,
    branch_ids: branchIds,   // ✅ matches the serializer field name
    department: (this.selectedDepartments || []).map((id: any) => Number(id)),
    category: (this.selectedCategories || []).map((id: any) => Number(id)),
    designation: (this.selectedDesignations || []).map((id: any) => Number(id)),
    employees: selectedEmployeeIds
  };

  console.log('PAYROLL PAYLOAD:', JSON.stringify(payload, null, 2));

  this.isLoading = true;

  this.leaveService.requestPayroll(payload).subscribe({
    next: (response) => {
      this.isLoading = false;
      alert('Payroll has been run – check the Trial pay sheet.');
      this.refreshLists();   // v1.26.0: no full page reload
    },
    error: (error) => {
      this.isLoading = false;
      console.error('Payroll creation error:', error);
      if (error.error && Array.isArray(error.error) && error.error[0]) {
        alert(error.error[0]);
      } else {
        alert('Failed to create payroll. Please check your selections.');
      }
    }
  });
}
     

onFileSelected(event:any){
  const file = event.target.files[0];
  if  (file){
    this.payslip_pdf =file;


  }
}


toggleSelectAllEmployees(): void {

  const selectAll = this.allEmployeesSelected;

  this.filteredEmployees.forEach((emp: any) => {
    emp.selected = selectAll;
  });

  this.pagedEmployees = this.filteredEmployees.slice(
    (this.currentPage - 1) * this.pageSize,
    this.currentPage * this.pageSize
  );
}

applyEmployeeFilter(): void {
  // Start with all employees
  let data = [...this.employees];

  // Apply Branch filter
  if (this.selectedBranches.length > 0) {
    data = data.filter(emp =>
      this.selectedBranches.some(id => Number(emp.emp_branch_id) === Number(id))
    );
  }

  // Apply Department filter
  if (this.selectedDepartments.length > 0) {
    data = data.filter(emp =>
      this.selectedDepartments.some(id => Number(emp.emp_dept_id) === Number(id))
    );
  }

  // Apply Category filter
  if (this.selectedCategories.length > 0) {
    data = data.filter(emp =>
      this.selectedCategories.some(id => Number(emp.emp_ctgry_id) === Number(id))
    );
  }

  // Apply Designation filter
  if (this.selectedDesignations.length > 0) {
    data = data.filter(emp =>
      this.selectedDesignations.some(id => Number(emp.emp_desgntn_id) === Number(id))
    );
  }

  // Apply Search text (crucial - this was missing!)
  const search = (this.SearchEmployee || '').trim().toLowerCase();
  if (search) {
    data = data.filter(emp => {
      const name = `${emp.emp_first_name || ''} ${emp.emp_last_name || ''}`.trim().toLowerCase();
      const code = String(emp.emp_code || '').toLowerCase();
      return name.includes(search) || code.includes(search);
    });
  }

  this.filteredEmployees = data;
  this.currentPage = 1;
  this.updatePagination();
}


getBranchName(id: number): string {
  const item = this.Branches.find(x => x.id == id);
  return item ? item.branch_name : '';
}


getDepartmentName(id: number): string {
  const item = this.Departments.find(x => x.id == id);
  return item ? item.dept_name : '';
}


getCategoryName(id: number): string {
  const item = this.Categories.find(x => x.id == id);
  return item ? item.ctgry_title : '';
}


getDesignationName(id: number): string {
  const item = this.Designations.find(x => x.id == id);
  return item ? item.desgntn_job_title : '';
}

toggleAllBranches(): void {

  if (this.selectedBranches.length === this.Branches.length) {
    this.selectedBranches = [];
  } else {
    this.selectedBranches = this.Branches.map(x => x.id);
  }

  this.applyEmployeeFilter();
}


isAllBranchesSelected(): boolean {
  return (
    this.Branches.length > 0 &&
    this.selectedBranches.length === this.Branches.length
  );
}


isSomeBranchesSelected(): boolean {
  return (
    this.selectedBranches.length > 0 &&
    this.selectedBranches.length < this.Branches.length
  );
}

toggleAllDepartments(): void {

  if (this.selectedDepartments.length === this.Departments.length) {
    this.selectedDepartments = [];
  } else {
    this.selectedDepartments = this.Departments.map(x => x.id);
  }

  this.applyEmployeeFilter();
}


isAllDepartmentsSelected(): boolean {
  return (
    this.Departments.length > 0 &&
    this.selectedDepartments.length === this.Departments.length
  );
}


isSomeDepartmentsSelected(): boolean {
  return (
    this.selectedDepartments.length > 0 &&
    this.selectedDepartments.length < this.Departments.length
  );
}

toggleAllCategories(): void {

  if (this.selectedCategories.length === this.Categories.length) {
    this.selectedCategories = [];
  } else {
    this.selectedCategories = this.Categories.map(x => x.id);
  }

  this.applyEmployeeFilter();
}


isAllCategoriesSelected(): boolean {
  return (
    this.Categories.length > 0 &&
    this.selectedCategories.length === this.Categories.length
  );
}


isSomeCategoriesSelected(): boolean {
  return (
    this.selectedCategories.length > 0 &&
    this.selectedCategories.length < this.Categories.length
  );
}

toggleAllDesignations(): void {

  if (this.selectedDesignations.length === this.Designations.length) {
    this.selectedDesignations = [];
  } else {
    this.selectedDesignations = this.Designations.map(x => x.id);
  }

  this.applyEmployeeFilter();
}


isAllDesignationsSelected(): boolean {
  return (
    this.Designations.length > 0 &&
    this.selectedDesignations.length === this.Designations.length
  );
}


isSomeDesignationsSelected(): boolean {
  return (
    this.selectedDesignations.length > 0 &&
    this.selectedDesignations.length < this.Designations.length
  );
}

filterBranches(): any[] {

  const search = this.branchsearch.trim().toLowerCase();

  if (!search) {
    return this.Branches;
  }

  return this.Branches.filter(branch =>
    branch.branch_name?.toLowerCase().includes(search)
  );
}


filterDepartment(): any[] {

  const search = this.departmentsearch.trim().toLowerCase();

  if (!search) {
    return this.Departments;
  }

  return this.Departments.filter(dept =>
    dept.dept_name?.toLowerCase().includes(search)
  );
}


filterCategory(): any[] {

  const search = this.categorysearch.trim().toLowerCase();

  if (!search) {
    return this.Categories;
  }

  return this.Categories.filter(category =>
    category.ctgry_title?.toLowerCase().includes(search)
  );
}


filterDesignation(): any[] {

  const search = this.designationsearch.trim().toLowerCase();

  if (!search) {
    return this.Designations;
  }

  return this.Designations.filter(designation =>
    designation.desgntn_job_title?.toLowerCase().includes(search)
  );
}

FilterEmployee(): void {
  this.applyEmployeeFilter();
}


updatePagination(): void {

  this.totalPages = Math.ceil(
    this.filteredEmployees.length / this.pageSize
  );

  if (this.totalPages === 0) {
    this.totalPages = 1;
  }

  if (this.currentPage > this.totalPages) {
    this.currentPage = this.totalPages;
  }

  const startIndex =
    (this.currentPage - 1) * this.pageSize;

  const endIndex =
    startIndex + this.pageSize;

  this.pagedEmployees =
    this.filteredEmployees.slice(startIndex, endIndex);

  this.pageNumbers =
    Array.from(
      { length: this.totalPages },
      (_, i) => i + 1
    );
}


goToPage(page: number): void {

  if (page < 1 || page > this.totalPages) {
    return;
  }

  this.currentPage = page;
  this.updatePagination();
}


previousPage(): void {

  if (this.currentPage > 1) {
    this.currentPage--;
    this.updatePagination();
  }
}


nextPage(): void {

  if (this.currentPage < this.totalPages) {
    this.currentPage++;
    this.updatePagination();
  }
}


// Select a branch
onBranchChange(branchIds: number[]): void {
  this.selectedBranches = branchIds;
  this.applyEmployeeFilter();
}

    // LoadEmployee(selectedSchema: string) {
    //   this.EmployeeService.getemployees(selectedSchema).subscribe(
    //     (data: any) => {
    //       // Filtering employees where is_active is null or true
    //       this.employees = data.filter((employee: any) => employee.is_active === null || employee.is_active === true);
    //       this.filteredEmployees = this.employees;
    
    
    //       console.log('Filtered Employees:', this.filteredEmployees);
    //     },
    //     (error: any) => {
    
    //       console.error('Error fetching employees:', error);
    //     }
    //   );
    // }

    
loadEmp(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

  if (selectedSchema) {
    this.EmployeeService.getemployeesMasterNew(selectedSchema, savedIds).subscribe(
      (data: any) => {
        this.employees = data.filter((employee: any) => 
          employee.is_active === null || employee.is_active === true
        );
        
        // ✅ Apply filters immediately after loading
        this.applyEmployeeFilter();
        
        if (callback) callback();
      },
      (error) => {
        console.error('Error fetching Employees:', error);
      }
    );
  }
}


    LoadSalaryCom(callback?: Function) {

      const selectedSchema = this.authService.getSelectedSchema();
      const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
      if (selectedSchema) {
      this.leaveService.getSalaryComNew(selectedSchema,savedIds).subscribe(
        (data: any) => {
          this.Salarycomponent = data;
        
          console.log('employee:', this.Salarycomponent);
          if (callback) callback();
        },
        (error: any) => {
          console.error('Error fetching categories:', error);
        }
      );
    }
    }



    LoadCategory() {
      this.categoryService.getcatogary().subscribe(
        (data: any) => {
          this.Categories = data;
        
          console.log('Categories:', this.Categories);
        },
        (error: any) => {
          console.error('Error fetching categories:', error);
        }
      );
    }

  loadDesignations(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.employeeService.getDesignations(selectedSchema).subscribe(
        (result: any) => {
          this.Designations = result;
          console.log(' fetching Companies:');

        },
        (error) => {
          console.error('Error fetching Designations:', error);
        }
      );
    }
  }

    


    // LoadPayroll(selectedSchema: string) {
    //   this.leaveService.getPayroll(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.Payrolls = data;

        
    //       console.log('Payrolls:', this.Payrolls);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching Payrolls:', error);
    //     }
    //   );
    // }

  

    /** v1.26.0 – totals row of the trial pay sheet */
    trialTotal(key: string): number {
      return (this.filteredTrialPaySlips || []).reduce((a: number, p: any) => a + (Number(p?.[key]) || 0), 0);
    }

    /** v1.26.0 – reload the three lists in place (the screen used to reload the whole app after every action). */
    refreshLists(): void {
      const schema = localStorage.getItem('selectedSchema') || '';
      let ids: number[] = [];
      try { ids = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]'); } catch { ids = []; }
      if (!ids?.length) { ids = (this.selectedBranches || []).map((x: any) => Number(x)).filter((x: number) => x > 0); }
      this.fetchPayrollRun(schema, ids);
      this.fetchLoadPaySlip(schema, ids);
      this.fetchLoadConfrimedPayslip(schema, ids);
    }

    fetchPayrollRun(schema: string, branchIds: number[]): void {
      this.isLoading = true;
      this.leaveService.getPayrollNew(schema, branchIds).subscribe({
        next: (data: any) => {
          // Filter active employees
          this.Payrolls = data;
  
          this.isLoading = false;
        },
        error: (err) => {
          console.error('Fetch error:', err);
          this.isLoading = false;
        }
      });
    }


    async deletePayroll(payrollId: number): Promise<void> {
      if ((await zConfirm('Are you sure you want to delete this payroll entry?'))) {
        this.leaveService.deletePayroll(payrollId).subscribe(
          () => {
            // Filter out the deleted payroll from the list
            this.Payrolls = this.Payrolls.filter(p => p.id !== payrollId);
            this.refreshLists();   // v1.26.0: no full page reload
          },
          (error) => {
            console.error('Failed to delete payroll', error);
            alert(this.runError(error, 'delete'));   // v1.16.0: e.g. a paid run is closed and cannot be deleted
          }
        );
      }
    }
    
    // v1.16.0 (D16): approve / close a payroll run from the screen (it could only be done through the API). Same rules as
    // the API: processed → approved (no payslip waiting for approval) → paid (= closed); an approval can be undone
    // (approved → processed) while the run is not paid.
    runBusyId: number | null = null;

    runStatusLabel(status: any): string {
      const s = String(status || '').toLowerCase();
      return ({ pending: 'Pending', processed: 'Processed', approved: 'Approved', paid: 'Paid (closed)' } as any)[s] || String(status || '-');
    }

    canApproveRun(run: any): boolean {
      return this.hasEditPermission && String(run?.status || '').toLowerCase() === 'processed';
    }

    canPayRun(run: any): boolean {
      return this.hasEditPermission && String(run?.status || '').toLowerCase() === 'approved';
    }

    async setRunStatus(run: any, status: 'approved' | 'paid' | 'processed'): Promise<void> {
      const question = status === 'approved'
        ? 'Approve this payroll run? Every payslip must be approved or rejected first.'
        : status === 'paid'
          ? 'Mark this payroll run as paid and close it? Do this after the salaries were transferred (WPS). A closed run cannot be changed or deleted.'
          : 'Undo the approval of this payroll run? It goes back to processed so payslips can be corrected.';
      if (!(await zConfirm(question))) return;
      const body: any = { status };
      if (status === 'paid') {   // v1.18.0: the bank / WPS reference of the salary transfer is kept with the run
        const ref = (await zAsk('Payment reference (bank transfer / WPS file)', ''));
        if (ref === null) return;
        body.payment_ref = ref;
      }
      const schema = this.authService.getSelectedSchema();
      if (!schema) { alert('No schema selected.'); return; }
      const url = `${environment.apiBaseUrl}/payroll/api/PayrollRun/${run.id}/?schema=${encodeURIComponent(schema)}`;
      this.runBusyId = run.id;
      this.http.patch<any>(url, body).subscribe({
        next: (res: any) => {
          this.runBusyId = null;
          run.status = res?.status || status;
          if (res?.control) { run.control = res.control; }
          alert(status === 'approved' ? 'The payroll run is approved.'
            : status === 'paid' ? 'The payroll run is marked as paid and closed.' : 'The approval is undone. The payroll run is processed again.');
        },
        error: (err: any) => {
          this.runBusyId = null;
          alert(this.runError(err, status));
        }
      });
    }

    private runError(err: any, status: string): string {
      if (err?.status === 403 && err?.error?.detail && /segregation/i.test(err.error.detail)) {   // v1.18.0
        return err.error.detail;
      }
      if (err?.status === 403) {
        return status === 'delete'
          ? 'You do not have the right to delete payroll runs. Ask your administrator for the "Can delete payroll run" right.'
          : 'You do not have the right to change payroll runs. Ask your administrator for the "Can change payroll run" right.';
      }
      const e = err?.error;
      const pick = (v: any): string => Array.isArray(v) ? v.join(' ') : (typeof v === 'string' ? v : '');
      const text = e && typeof e === 'object'
        ? (pick(e.status) || pick(e.detail) || pick(e.non_field_errors) || pick(e.error) || '')
        : (typeof e === 'string' && e.length < 300 ? e : '');
      return text || ({ approved: 'The payroll run could not be approved. Try again.', paid: 'The payroll run could not be marked as paid. Try again.',
        processed: 'The approval could not be undone. Try again.', delete: 'The payroll run could not be deleted. Try again.' } as any)[status]
        || 'The payroll run could not be changed. Try again.';
    }

    // LoadPayrollSettings(selectedSchema: string) {
    //   this.leaveService.getPayrollSettings(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.PayrollSettings = data;
        
    //       console.log('payrollsettings:', this.PayrollSettings);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching PayrollSettings:', error);
    //     }
    //   );
    // }

    LoadPayrollSettings(callback?: Function): void {
      const selectedSchema = this.authService.getSelectedSchema();
      const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
    
    
      if (selectedSchema) {
        this.leaveService.getPayrollSettingsNew(selectedSchema, savedIds).subscribe(
          (data: any) => {
           // Filtering employees where is_active is null or true
           this.PayrollSettings = data;
            if (callback) callback();
          },
          (error) => {
            console.error('Error fetching Companies:', error);
          }
        );
      }
    }
    

    
    

    // LoadPaySlip(selectedSchema: string) {
    //   this.leaveService.getPaySlip(selectedSchema).subscribe(
    //     (data: any[]) => {
    //       this.PaySlips = data
    //         .filter((payslip: any) => payslip.confirm_status === false) // Only pending confirm status
    //         .map((payslip: any) => ({
    //           ...payslip,
    //           payslip_pdf: payslip.payslip_pdf ? payslip.payslip_pdf : null
    //         }));
    //     },
    //     (error: any) => {
    //       console.error('Error fetching Payslips:', error);
    //     }
    //   );
    // }

fetchLoadPaySlip(schema: string, branchIds: number[]): void {
  this.isLoading = true;

  this.leaveService.getPaySlipNew(schema, branchIds).subscribe({
    next: (data: any) => {

      this.PaySlips = data
        .filter((payslip: any) => payslip.confirm_status === false)
        .map((payslip: any) => ({
          ...payslip,
          payslip_pdf: payslip.payslip_pdf ? payslip.payslip_pdf : null
        }));

      // Initialize Trial Pay Sheet filtered data
      this.filteredTrialPaySlips = [...this.PaySlips];

      // ✅ Build trial filter dropdown options from trial data
      this.trialStatusOptions = [...new Set(
        this.PaySlips.map(p => p.status).filter(Boolean)
      )];
      this.trialYearOptions = [...new Set(
        this.PaySlips.map(p => p.payroll_run?.year).filter(Boolean)
      )].sort((a, b) => b - a);

      this.isLoading = false;
    },

    error: (err) => {
      console.error('Fetch error:', err);
      this.isLoading = false;
    }
  });
}

filterTrialPaySlips(): void {
  const search = (this.trialSearchQuery || '').trim().toLowerCase();

  this.filteredTrialPaySlips = this.PaySlips.filter((p: any) => {

    // ---- Text search ----
    const matchesSearch = !search ||
      String(p.employee || '').toLowerCase().includes(search) ||
      String(p.payroll_run?.name || '').toLowerCase().includes(search) ||
      String(p.payroll_run?.year || '').toLowerCase().includes(search) ||
      String(this.getMonthName(p.payroll_run?.month) || '').toLowerCase().includes(search) ||
      String(p.status || '').toLowerCase().includes(search);

    // ---- Dropdown filters ----
    const matchesStatus =
      this.trialSelectedStatuses.length === 0 ||
      this.trialSelectedStatuses.includes(p.status);

    const matchesYear =
      this.trialSelectedYears.length === 0 ||
      this.trialSelectedYears.includes(p.payroll_run?.year);

    const matchesMonth =
      this.trialSelectedMonths.length === 0 ||
      this.trialSelectedMonths.includes(p.payroll_run?.month);

    return matchesSearch && matchesStatus && matchesYear && matchesMonth;
  });
}

// ---------- Trial: Search-within-dropdown ----------
filterTrialStatusOptions(): string[] {
  if (!this.trialStatusSearch) return this.trialStatusOptions;
  const s = this.trialStatusSearch.toLowerCase();
  return this.trialStatusOptions.filter(x => x.toLowerCase().includes(s));
}

filterTrialYearOptions(): number[] {
  if (!this.trialYearSearch) return this.trialYearOptions;
  return this.trialYearOptions.filter(y => y.toString().includes(this.trialYearSearch));
}

filterTrialMonthOptions(): { value: number, label: string }[] {
  if (!this.trialMonthSearch) return this.trialMonthOptions;
  const s = this.trialMonthSearch.toLowerCase();
  return this.trialMonthOptions.filter(m => m.label.toLowerCase().includes(s));
}

// ---------- Trial: Select All — Status ----------
isAllTrialStatusSelected(): boolean {
  return this.trialStatusOptions.length > 0 &&
         this.trialSelectedStatuses.length === this.trialStatusOptions.length;
}
isSomeTrialStatusSelected(): boolean {
  return this.trialSelectedStatuses.length > 0 &&
         this.trialSelectedStatuses.length < this.trialStatusOptions.length;
}
toggleAllTrialStatus(): void {
  this.trialSelectedStatuses = this.isAllTrialStatusSelected()
    ? []
    : [...this.trialStatusOptions];
  this.filterTrialPaySlips();
}

// ---------- Trial: Select All — Year ----------
isAllTrialYearSelected(): boolean {
  return this.trialYearOptions.length > 0 &&
         this.trialSelectedYears.length === this.trialYearOptions.length;
}
isSomeTrialYearSelected(): boolean {
  return this.trialSelectedYears.length > 0 &&
         this.trialSelectedYears.length < this.trialYearOptions.length;
}
toggleAllTrialYear(): void {
  this.trialSelectedYears = this.isAllTrialYearSelected()
    ? []
    : [...this.trialYearOptions];
  this.filterTrialPaySlips();
}

// ---------- Trial: Select All — Month ----------
isAllTrialMonthSelected(): boolean {
  return this.trialSelectedMonths.length === this.trialMonthOptions.length;
}
isSomeTrialMonthSelected(): boolean {
  return this.trialSelectedMonths.length > 0 &&
         this.trialSelectedMonths.length < this.trialMonthOptions.length;
}
toggleAllTrialMonth(): void {
  this.trialSelectedMonths = this.isAllTrialMonthSelected()
    ? []
    : this.trialMonthOptions.map(m => m.value);
  this.filterTrialPaySlips();
}

// ---------- Trial: Remove single chip ----------
removeTrialStatus(status: string): void {
  this.trialSelectedStatuses = this.trialSelectedStatuses.filter(s => s !== status);
  this.filterTrialPaySlips();
}
removeTrialYear(year: number): void {
  this.trialSelectedYears = this.trialSelectedYears.filter(y => y !== year);
  this.filterTrialPaySlips();
}
removeTrialMonth(month: number): void {
  this.trialSelectedMonths = this.trialSelectedMonths.filter(m => m !== month);
  this.filterTrialPaySlips();
}

// ---------- Trial: Clear all filters ----------
clearTrialFilters(): void {
  this.trialSearchQuery = '';
  this.trialSelectedStatuses = [];
  this.trialSelectedYears = [];
  this.trialSelectedMonths = [];
  this.trialStatusSearch = '';
  this.trialYearSearch = '';
  this.trialMonthSearch = '';
  this.filteredTrialPaySlips = [...this.PaySlips];
}

// ---------- Trial: Filter panel visibility ----------
toggleTrialFilterPanel(): void {
  this.showTrialFilterPanel = !this.showTrialFilterPanel;
}

// ---------- Trial: Active filter count ----------
activeTrialFilterCount(): number {
  return this.trialSelectedStatuses.length +
         this.trialSelectedYears.length +
         this.trialSelectedMonths.length;
}
    

    getMonthName(month: number): string {
      const months = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];
      return months[month - 1] || 'N/A';
    }
    

    // LoadPaySlipComponent(selectedSchema: string) {
    //   this.leaveService.getPayslipComponent(selectedSchema).subscribe(
    //     (data: any) => {
    //       // Ensure each payslip has a valid URL
    //       this.PaySlipsComponent = data;
    
    //       console.log('Fetched Payslips:', this.PaySlips);
    //     },
    //     (error: any) => {
    //       console.error('Error fetching Payslips:', error);
    //     }
    //   );
    // }
    

    LoadPaySlipComponent(callback?: Function): void {
      const selectedSchema = this.authService.getSelectedSchema();
      const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
    
    
      if (selectedSchema) {
        this.leaveService.getPayslipComponentNew(selectedSchema, savedIds).subscribe(
          (data: any) => {
           // Filtering employees where is_active is null or true
           this.PaySlipsComponent = data;
    
            
            if (callback) callback();
          },
          (error) => {
            console.error('Error fetching Companies:', error);
          }
        );
      }
    }
    

    
  // LoadBranch(selectedSchema: string) {
  //   this.leaveService.getBranches(selectedSchema).subscribe(
  //     (data: any) => {
  //       this.Branches = data;

  //       console.log('employee:', this.Branches);
  //     },
  //     (error: any) => {
  //       console.error('Error fetching categories:', error);
  //     }
  //   );
  // }

  LoadBranch(callback?: Function): void {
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
            this.Branches = result.filter(branch => sidebarSelectedIds.includes(branch.id));
          } else {
            this.Branches = result; // Fallback: show all if nothing is selected in sidebar
          }
          // Inside the subscribe block of loadDeparmentBranch
          // ✅ Auto select first branch
          if (this.Branches.length > 0) {
           this.branch = this.Branches[0].id;
          }
  
          console.log('Filtered branches for selection:', this.Branches);
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching branches:', error);
        }
      );
    }
  }


  // LoadDepartment(selectedSchema: string) {
  //   this.leaveService.getDepartments(selectedSchema).subscribe(
  //     (data: any) => {
  //       this.Departments = data;

  //       console.log('employee:', this.Departments);
  //     },
  //     (error: any) => {
  //       console.error('Error fetching categories:', error);
  //     }
  //   );
  // }


  LoadDepartment(callback?: Function): void {
    const selectedSchema = this.authService.getSelectedSchema();
    const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');
  
  
    if (selectedSchema) {
      this.leaveService.getDepartmentsNew(selectedSchema, savedIds).subscribe(
        (data: any) => {
         // Filtering employees where is_active is null or true
         this.Departments = data;
          if (callback) callback();
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
  }
  




 
  // LoadConfrimedPayslip(selectedSchema: string) {
  //   this.leaveService.getPaySlipApproved(selectedSchema).subscribe(
  //     (data: any) => {
  //       this.PaySlipsConfrimed = data;
  //       this.filteredDocuments = this.PaySlipsConfrimed;  // Initialize filtered data
  //       console.log('Confirmed Payslips:', this.PaySlipsConfrimed);
  //     },
  //     (error: any) => {
  //       console.error('Error fetching Payrolls:', error);
  //     }
  //   );
  // }

// ---------- Filter state ----------
selectedStatuses: string[] = [];
selectedYears: number[] = [];
selectedMonths: number[] = [];

statusOptions: string[] = [];
yearOptions: number[] = [];
monthOptions = [
  { value: 1, label: 'January' },  { value: 2, label: 'February' },
  { value: 3, label: 'March' },    { value: 4, label: 'April' },
  { value: 5, label: 'May' },      { value: 6, label: 'June' },
  { value: 7, label: 'July' },     { value: 8, label: 'August' },
  { value: 9, label: 'September' },{ value: 10, label: 'October' },
  { value: 11, label: 'November' },{ value: 12, label: 'December' }
];

statusSearch: string = '';
yearSearch: string = '';
monthSearch: string = '';

  // Search and Data Array State
  searchQuery: string = '';

  filteredPaySlips: any[] = [];  // Array rendered in *ngFor
  
  
  fetchLoadConfrimedPayslip(schema: string, branchIds: number[]): void {
    this.isLoading = true;
    this.leaveService.getPaySlipApprovedNew(schema, branchIds).subscribe({
      next: (data: any) => {
        this.PaySlipsConfrimed = data;
        this.filteredPaySlips = [...this.PaySlipsConfrimed];
  
        this.statusOptions = [...new Set(this.PaySlipsConfrimed.map(p => p.status).filter(Boolean))];
        this.yearOptions = [...new Set(this.PaySlipsConfrimed.map(p => p.payroll_run?.year).filter(Boolean))]
          .sort((a, b) => b - a);
  
        this.updateComponentColumns();   // ✅ build columns after data loads
  
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Fetch error:', err);
        this.isLoading = false;
      }
    });
  }
  
  

  // Call this whenever filteredPaySlips changes (after fetch, after filter, after search)
updateComponentColumns(): void {
  const namesSet = new Set<string>();

  this.filteredPaySlips.forEach((p: any) => {
    p.components?.forEach((c: any) => {
      if (c.component_name) {
        namesSet.add(c.component_name);
      }
    });
  });

  this.componentColumns = Array.from(namesSet);
}
  
  // ---------- Search-within-dropdown helpers ----------
  filterStatusOptions(): string[] {
    if (!this.statusSearch) return this.statusOptions;
    const s = this.statusSearch.toLowerCase();
    return this.statusOptions.filter(x => x.toLowerCase().includes(s));
  }
  
  filterYearOptions(): number[] {
    if (!this.yearSearch) return this.yearOptions;
    return this.yearOptions.filter(y => y.toString().includes(this.yearSearch));
  }
  
  filterMonthOptions(): { value: number, label: string }[] {
    if (!this.monthSearch) return this.monthOptions;
    const s = this.monthSearch.toLowerCase();
    return this.monthOptions.filter(m => m.label.toLowerCase().includes(s));
  }
  
  // ---------- Select All logic: Status ----------
  isAllStatusSelected(): boolean {
    return this.statusOptions.length > 0 && this.selectedStatuses.length === this.statusOptions.length;
  }
  isSomeStatusSelected(): boolean {
    return this.selectedStatuses.length > 0 && this.selectedStatuses.length < this.statusOptions.length;
  }
  toggleAllStatus(): void {
    this.selectedStatuses = this.isAllStatusSelected() ? [] : [...this.statusOptions];
    this.filterPaySlips();
  }
  
  // ---------- Select All logic: Year ----------
  isAllYearSelected(): boolean {
    return this.yearOptions.length > 0 && this.selectedYears.length === this.yearOptions.length;
  }
  isSomeYearSelected(): boolean {
    return this.selectedYears.length > 0 && this.selectedYears.length < this.yearOptions.length;
  }
  toggleAllYear(): void {
    this.selectedYears = this.isAllYearSelected() ? [] : [...this.yearOptions];
    this.filterPaySlips();
  }
  
  // ---------- Select All logic: Month ----------
  isAllMonthSelected(): boolean {
    return this.selectedMonths.length === this.monthOptions.length;
  }
  isSomeMonthSelected(): boolean {
    return this.selectedMonths.length > 0 && this.selectedMonths.length < this.monthOptions.length;
  }
  toggleAllMonth(): void {
    this.selectedMonths = this.isAllMonthSelected() ? [] : this.monthOptions.map(m => m.value);
    this.filterPaySlips();
  }
  
  // ---------- Remove single chip ----------
  removeStatus(status: string): void {
    this.selectedStatuses = this.selectedStatuses.filter(s => s !== status);
    this.filterPaySlips();
  }
  removeYear(year: number): void {
    this.selectedYears = this.selectedYears.filter(y => y !== year);
    this.filterPaySlips();
  }
  removeMonth(month: number): void {
    this.selectedMonths = this.selectedMonths.filter(m => m !== month);
    this.filterPaySlips();
  }
  
  // ---------- Combined filter ----------


 filterPaySlips(): void {
  const search = this.searchQuery.toLowerCase().trim();

  this.filteredPaySlips = this.PaySlipsConfrimed.filter(p => {

    const matchesSearch = !search ||
      (p.employee && p.employee.toLowerCase().includes(search)) ||
      (p.status && p.status.toLowerCase().includes(search)) ||
      (p.payroll_run?.year && p.payroll_run.year.toString().includes(search)) ||
      (this.getMonthName(p.payroll_run?.month)?.toLowerCase().includes(search));

    const matchesStatus = this.selectedStatuses.length === 0 ||
      this.selectedStatuses.includes(p.status);

    const matchesYear = this.selectedYears.length === 0 ||
      this.selectedYears.includes(p.payroll_run?.year);

    const matchesMonth = this.selectedMonths.length === 0 ||
      this.selectedMonths.includes(p.payroll_run?.month);

    return matchesSearch && matchesStatus && matchesYear && matchesMonth;
  });

  this.updateComponentColumns();   // ✅ recompute columns for current filtered view
}

clearFilters(): void {
  this.searchQuery = '';
  this.selectedStatuses = [];
  this.selectedYears = [];
  this.selectedMonths = [];
  this.statusSearch = '';
  this.yearSearch = '';
  this.monthSearch = '';
  this.filteredPaySlips = [...this.PaySlipsConfrimed];

  this.updateComponentColumns();   // ✅ reset columns too
}


  // Filter panel visibility
showFilterPanel: boolean = false;

toggleFilterPanel(): void {
  this.showFilterPanel = !this.showFilterPanel;
}

// Count active filters, used for badge + export button label switching
activeFilterCount(): number {
  return this.selectedStatuses.length + this.selectedYears.length + this.selectedMonths.length;
}

  // LoadPayslip(selectedSchema: string) {
  //   this.leaveService.getPaySlip(selectedSchema).subscribe(
  //     (data: any[]) => {
  //       this.PaySlips = data;
  //       this.masterSelected = false;
  //       console.log('Payrolls:', this.PaySlips);
  //     },
  //     (error: any) => {
  //       console.error('Error fetching Payrolls:', error);
  //     }
  //   );
  // }
  



  filteredDocuments: any[] = [];  // Filtered list
// Filter documents based on searchQuery
filterDocuments() {
  this.filteredDocuments = this.PaySlips.filter(doc =>
    doc.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
    doc.employee.toLowerCase().includes(this.searchQuery.toLowerCase())
  );

  
}

isExpanded = false;


toggleSearch() {
  this.isExpanded = !this.isExpanded;
}



viewPayrollDetails(payslip: any) {
  // Navigate and pass the payslip ID as a route parameter (or use state)
  this.router.navigate(['/main-sidebar/salary-options/payroll-details', payslip.id]);
}



masterSelected: boolean = false;


selectAllRows() {
  for (let payslip of this.PaySlips) {
    payslip.selected = this.masterSelected;
  }
}

checkIfAllSelected() {
  this.masterSelected = this.PaySlips.every(item => item.selected);
}


confirmSelectedPayslips() {
  const selectedPayslips = this.PaySlips.filter(p => p.selected && !p.confirm_status);

  if (selectedPayslips.length === 0) {
    alert('No unconfirmed payslips selected.');
    return;
  }

  const payload = selectedPayslips.map(p => ({
    id: p.id,
    confirm_status: true
  }));

  this.leaveService.confirmPayslips(payload).subscribe(
    (response: any) => {
      // Update local state
      for (let p of selectedPayslips) {
        p.confirm_status = true;
        p.selected = false;
      }
      this.masterSelected = false;
      alert(response?.message || 'Selected payslips confirmed.');
      this.refreshLists();   // v1.26.0: no full page reload
    },
    
    (error: any) => {
      alert(error?.error?.detail || 'Failed to confirm payslips.');
    }
  );
}



editedRows: any[] = [];

markAsEdited(row: any) {
  if (!this.editedRows.includes(row)) {
    this.editedRows.push(row);
  }

  // Auto calculation
  row.net_salary =
    (row.gross_salary || 0) +
    (row.total_additions || 0) -
    (row.total_deductions || 0);
}

isSaving: boolean = false;

saveAllEdited(): void {

  if (this.editedRows.length === 0) return;

  this.isSaving = true;

  const updateCalls = this.editedRows.map(row => {
    const payload = {
      gross_salary: row.gross_salary,
      total_additions: row.total_additions,
      total_deductions: row.total_deductions,
      net_salary: row.net_salary
    };
    return this.leaveService.updatePayslipnew(row.id, payload);
  });

  forkJoin(updateCalls).subscribe({
    next: () => {
      this.isSaving = false;
      alert('Saved successfully!');
      this.editedRows = [];
    },
    error: () => {
      this.isSaving = false;
      alert('Save failed');
    }
  });
}


resetChanges(): void {


  // this.dataSubscription = combineLatest([
  //   this.EmployeeService.selectedSchema$,
  //   this.EmployeeService.selectedBranches$
  // ]).subscribe(([schema, branchIds]) => {
  //   if (schema) {
   
  //     this.fetchLoadPaySlip(schema, branchIds);  
     
  
  
  //   }
  // });
  // this.fetchLoadPaySlip(this.selectedSchema, this.selectedBranchIds);
  // this.editedRows = [];
}




componentColumns: string[] = [];


buildComponentColumns(): void {
  const namesSet = new Set<string>();
  this.filteredPaySlips.forEach(p => {
    p.components?.forEach((c: any) => namesSet.add(c.component_name));
  });
  this.componentColumns = Array.from(namesSet).sort();
}

// Helper to look up a specific component's amount for a row
getComponentAmount(payslip: any, componentName: string): string {
  const match = payslip.components?.find((c: any) => c.component_name === componentName);
  return match ? match.payslip_amount : '-';
}



searchText: string = '';
selectedStatus: string = '';
selectedYear: string = '';
selectedMonth: string = '';


availableYears: any[] = [];

months = [
  { value: 1, name: 'January' },
  { value: 2, name: 'February' },
  { value: 3, name: 'March' },
  { value: 4, name: 'April' },
  { value: 5, name: 'May' },
  { value: 6, name: 'June' },
  { value: 7, name: 'July' },
  { value: 8, name: 'August' },
  { value: 9, name: 'September' },
  { value: 10, name: 'October' },
  { value: 11, name: 'November' },
  { value: 12, name: 'December' }
];

applyFilters(): void {

  const search = this.searchText.trim().toLowerCase();

  this.filteredPaySlips = this.PaySlips.filter((payslip: any) => {

    const employee = String(payslip.employee || '').toLowerCase();

    const payrollName = String(
      payslip.payroll_run?.name || ''
    ).toLowerCase();

    const status = String(
      payslip.status || ''
    ).toLowerCase();

    const year = String(
      payslip.payroll_run?.year || ''
    );

    const month = String(
      payslip.payroll_run?.month || ''
    );

    // Search
    const matchesSearch =
      !search ||
      employee.includes(search) ||
      payrollName.includes(search) ||
      status.includes(search);

    // Status
    const matchesStatus =
      !this.selectedStatus ||
      status === this.selectedStatus.toLowerCase();

    // Year
    const matchesYear =
      !this.selectedYear ||
      year === String(this.selectedYear);

    // Month
    const matchesMonth =
      !this.selectedMonth ||
      month === String(this.selectedMonth);

    return (
      matchesSearch &&
      matchesStatus &&
      matchesYear &&
      matchesMonth
    );
  });
}







}
