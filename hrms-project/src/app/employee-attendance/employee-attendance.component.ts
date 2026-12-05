import { HttpClient } from '@angular/common/http';
import { Component, ViewChild } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { SessionService } from '../login/session.service';
import { LeaveService } from '../leave-master/leave.service';
import { DesignationService } from '../designation-master/designation.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { CompanyRegistrationService } from '../company-registration.service';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';


@Component({
  selector: 'app-employee-attendance',
  templateUrl: './employee-attendance.component.html',
  styleUrl: './employee-attendance.component.css'
})
export class EmployeeAttendanceComponent {


  attendanceSummary: any[] = [];

  allAttendanceData: any[] = []; // All employees attendance

  Employees: any[] = [];
  branches: any[] = [];
  departments: any[] = [];
  Designations: any[] = [];
  Categoried: any[] = [];



    branch: any = '';

  department: any = '';

  category: any = '';
    designation: any = '';



  year: any = '';
  month: any = '';

  employee_id: any = '';


  hasAddPermission: boolean = false;
  hasDeletePermission: boolean = false;
  hasViewPermission: boolean = false;
  hasEditPermission: boolean = false;
  hasExportPermission: boolean = false;

  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any;
  schemas: string[] = []; // Array to store schema names

  daysArray: number[] = [];



  constructor(
    private http: HttpClient,
    private authService: AuthenticationService,
    private sessionService: SessionService,
    private leaveService: LeaveService,
    private DesignationService: DesignationService,
    private companyRegistrationService: CompanyRegistrationService, 


  ) { }

  ngOnInit(): void {

    this.daysArray = Array.from({ length: 31 }, (_, i) => i + 1);

    const selectedSchema = this.authService.getSelectedSchema();
    if (selectedSchema) {


      this.LoadEmployee(selectedSchema);

      this.loadAllAttendance(selectedSchema); // Load all on init


    }

    this.userId = this.sessionService.getUserId();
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
            this.hasExportPermission = true;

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
                    this.hasExportPermission = true;

                  } else if (firstItem.groups && Array.isArray(firstItem.groups) && firstItem.groups.length > 0) {
                    const groupPermissions = firstItem.groups.flatMap((group: any) => group.permissions);
                    console.log('Group Permissions:', groupPermissions);


                    this.hasAddPermission = this.checkGroupPermission('add_attendancereport', groupPermissions);
                    console.log('Has add permission:', this.hasAddPermission);

                    this.hasEditPermission = this.checkGroupPermission('change_attendancereport', groupPermissions);
                    console.log('Has edit permission:', this.hasEditPermission);

                    this.hasDeletePermission = this.checkGroupPermission('delete_attendancereport', groupPermissions);
                    console.log('Has delete permission:', this.hasDeletePermission);


                    this.hasViewPermission = this.checkGroupPermission('view_attendancereport', groupPermissions);
                    console.log('Has view permission:', this.hasViewPermission);

                    this.hasExportPermission = this.checkGroupPermission('attendance_export_report', groupPermissions);
                    console.log('Has view permission:', this.hasExportPermission);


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
          console.log('scehmas-de', userData)
        },
        (error) => {
          console.error('Failed to fetch user schemas:', error);
        }
      );
    } else {
      console.error('User ID is null.');
    }


  }



  exportToExcel(): void {
    const dataToExport: any[] = [];
  
    // Flatten the nested data for Excel rows
    this.filteredRecords.forEach(emp => {
      emp.attendance.summary_data.forEach((day: any) => {
        dataToExport.push({
          'Employee Name': emp.employee_name,
          'Code': emp.employee_code,
          'Branch': emp.branch,
          'Department': emp.department || 'N/A',
          'Date': day.date,
          'Status': day.status,
          'Leave Type': day.leave_type || 'N/A'
        });
      });
    });
  
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(dataToExport);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance_Report');
  
    /* save to file */
    XLSX.writeFile(wb, `Attendance_Report_${this.start_date}_to_${this.end_date}.xlsx`);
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
  
  checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
    return groupPermissions.some(permission => permission.codename === codeName);
  }



  LoadEmployee(selectedSchema: string): void {
    this.leaveService.getEmployee(selectedSchema, true).subscribe(
      (data: any) => {
        // Filter only approved leave requests
        this.Employees = data;

        console.log('Approved leave requests:', this.Employees);
      },
      (error: any) => {
        console.error('Error fetching leave requests:', error);
      }
    );
  }


  loadAllAttendance(schema: string): void {
    this.leaveService.getAllAttendance(schema).subscribe(
      (data) => {
        this.allAttendanceData = data;
      },
      (error) => {
        console.error('Error loading all attendance', error);
      }
    );
  }




  // generateAttendanceReport(): void {
  //   if (!this.year || !this.month || !this.employee) {
  //     alert('Please select year, month, and employee.');
  //     return;
  //   }

  //   const payload = {
  //     year: this.year,
  //     month: this.month,
  //     employee: this.employee
  //   };

  //   this.leaveService.generateAttendanceReport(this.selectedSchema, payload).subscribe(
  //     (response: any) => {
  //       this.attendanceData = response;
  //       console.log('Attendance Report:', response);
  //     },
  //     (error) => {
  //       console.error('Error fetching attendance report:', error);
  //     }
  //   );
  // }


  attendanceData: any = null; // Define this at the class level

  isLoading: boolean = false;
// Filter variables
start_date: string = '';
end_date: string = '';
selectedBranch: string = '';
selectedDept: string = '';
selectedDesg: string = '';
searchText: string = '';

allAttendanceRecords: any[] = []; // Raw JSON
filteredRecords: any[] = [];    // Table data

// Unique lists for dropdowns
uniqueBranches: string[] = [];
uniqueDepts: string[] = [];
uniqueDesgs: string[] = [];


// generateAttendanceReport(): void {
//   if (!this.start_date || !this.end_date) {
//     alert("Please select both start and end dates.");
//     return;
//   }

//   // Start Loading
//   this.isLoading = true;
//   this.allAttendanceRecords = []; // Clear old data while loading

//   const payload = {
//     start_date: this.start_date,
//     end_date: this.end_date
//   };

//   this.leaveService.CreateEmployeeattendance(payload).subscribe({
//     next: (response: any[]) => {
//       this.allAttendanceRecords = response;
      
//       // Update unique filter lists
//       this.uniqueBranches = [...new Set(response.map(item => item.branch).filter(v => v))];
//       this.uniqueDepts = [...new Set(response.map(item => item.department).filter(v => v))];
//       this.uniqueDesgs = [...new Set(response.map(item => item.designation).filter(v => v))];

//       this.applyLocalFilters();
//       this.isLoading = false; // Stop Loading
//     },
//     error: (error) => {
//       console.error('Error generating report', error);
//       this.isLoading = false; // Stop Loading on error
//       alert('Failed to fetch data.');
//     }
//   });
// }


generateAttendanceReport(): void {
  if (!this.start_date || !this.end_date) {
    alert("Please select both start and end dates.");
    return;
  }

  // 1. Get branch IDs from localStorage
  const savedBranchIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

  this.isLoading = true;
  this.allAttendanceRecords = [];

  const payload = {
    start_date: this.start_date,
    end_date: this.end_date
  };

  // 2. Pass branches to the service method
  this.leaveService.CreateEmployeeattendanceNew(payload, savedBranchIds).subscribe({
    next: (response: any[]) => {
      this.allAttendanceRecords = response;
      
      this.uniqueBranches = [...new Set(response.map(item => item.branch).filter(v => v))];
      this.uniqueDepts = [...new Set(response.map(item => item.department).filter(v => v))];
      this.uniqueDesgs = [...new Set(response.map(item => item.designation).filter(v => v))];

      this.applyLocalFilters();
      this.isLoading = false;
    },
    error: (error) => {
      console.error('Error generating report', error);
      this.isLoading = false;
      alert('Failed to fetch data.');
    }
  });
}




applyLocalFilters(): void {
  this.filteredRecords = this.allAttendanceRecords.filter(emp => {
    const matchName = !this.searchText || emp.employee_name.toLowerCase().includes(this.searchText.toLowerCase());
    const matchBranch = !this.selectedBranch || emp.branch === this.selectedBranch;
    const matchDept = !this.selectedDept || emp.department === this.selectedDept;
    const matchDesg = !this.selectedDesg || emp.designation === this.selectedDesg;
    
    return matchName && matchBranch && matchDept && matchDesg;
  });
}



// generateAttendanceReport(): void {
//     if (!this.year || !this.month || !this.employee_id) {
//       alert('Please enter Year, Month, and Employee');
//       return;
//     }

//     const formData = new FormData();
//     formData.append('year', this.year.toString());
//     formData.append('month', this.month.toString());
//     formData.append('employee_id', this.employee_id.toString());

//     this.leaveService.CreateEmployeeattendance(formData).subscribe(
//       (response) => {
//         console.log('Report data received', response);
//         this.attendanceData = response[0]; // Assuming response is an array as shown in your backend example
//       },
//       (error) => {
//         console.error('Error generating report', error);
//         alert('Failed to generate report. Please try again.');
//       }
//     );
//   }



  
  loadbranches(): void {
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.companyRegistrationService.getBranchesList(selectedSchema).subscribe(
        (result: any) => {
          this.branches = result;
        },
        (error: any) => {
          console.error('Error fetching countries:', error);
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
        this.departments = result;
      },
      (error: any) => {
        console.error('Error fetching countries:', error);
      }
    );
  }
}


    
loadDesignations(): void {
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore', selectedSchema)
  // Check if selectedSchema is available
  if (selectedSchema) {

    this.companyRegistrationService.getDesignationList(selectedSchema).subscribe(
      (result: any) => {
        this.Designations = result;
      },
      (error: any) => {
        console.error('Error fetching countries:', error);
      }
    );
  }
}

loadCategoried(): void {
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore', selectedSchema)
  // Check if selectedSchema is available
  if (selectedSchema) {

    this.companyRegistrationService.getcatgoriesList(selectedSchema).subscribe(
      (result: any) => {
        this.Categoried = result;
      },
      (error: any) => {
        console.error('Error fetching countries:', error);
      }
    );
  }
}





allSelected = false;
allSelecteddept = false;
allSelectedcat = false;
allSelecteddes = false;

allSelectedEmp = false;

  @ViewChild('select') select: MatSelect | undefined;
  @ViewChild('selectdept') selectdept: MatSelect | undefined;

  @ViewChild('selectdes') selectdes: MatSelect | undefined;

  @ViewChild('selectcat') selectcat: MatSelect | undefined;
  @ViewChild('selectemp') selectemp: MatSelect | undefined;




  

  toggleAllSelection(): void {
    if (this.select) {
      if (this.allSelected) {

        this.select.options.forEach((item: MatOption) => item.select());
      } else {
        this.select.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

  toggleAllSelectiondept(): void {
    if (this.select) {
      if (this.allSelecteddept) {
        this.select.options.forEach((item: MatOption) => item.select());
      } else {
        this.select.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }

  toggleAllSelectioncat(): void {
    if (this.select) {
      if (this.allSelectedcat) {
        this.select.options.forEach((item: MatOption) => item.select());
      } else {
        this.select.options.forEach((item: MatOption) => item.deselect());
      }
    }
  }


  toggleAllSelectiondes(): void {
    if (this.selectdes) {
      if (this.allSelecteddes) {
        this.selectdes.options.forEach((item: MatOption) => item.select());
      } else {
        this.selectdes.options.forEach((item: MatOption) => item.deselect());
      }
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



}


