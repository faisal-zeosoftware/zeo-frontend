import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { style } from '@angular/animations';
import { dmy } from '../shared-ui/z-present';   // v1.62.0 ui
import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthenticationService } from '../login/authentication.service';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http'; // Import HttpErrorResponse
import { EmployeeService } from '../employee-master/employee.service';
import { SessionService } from '../login/session.service';
import { environment } from '../../environments/environment';
import { LeaveService } from '../leave-master/leave.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { DepartmentServiceService } from '../department-master/department-service.service';
import { CountryService } from '../country.service';
import { Subscription } from 'rxjs';
import {combineLatest} from 'rxjs';

import { BrowserMultiFormatReader } from '@zxing/browser';


import { Chart, registerables } from 'chart.js';
import { statusLabel } from '../shared-ui/status-label';   // v1.15.1
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
Chart.register(...registerables);

  
@Component({
  selector: 'app-employee-dashboard',
  templateUrl: './employee-dashboard.component.html',
  styleUrl: './employee-dashboard.component.css'
})
export class EmployeeDashboardComponent implements OnInit, AfterViewInit, OnDestroy{
  statusLabel = statusLabel;   // v1.15.1: readable status ("In progress", not "In_progress")

  // @ViewChild('video', { static: false }) videoElement!: ElementRef;
  @ViewChild('video') videoElement!: ElementRef<HTMLVideoElement>;

  // Add these new properties inside your component class
@ViewChild('attendanceChart') attendanceChartCanvas!: ElementRef;
attendanceChart: any = null;

    private dataSubscription?: Subscription;

  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local


  selectedBranchId: number | null = null;
  

  expiredDocumentsCount: number = 0;
  expiredDocuments: any[] = []; // Assuming this array holds the list of expired documents

  hideButton = false;
  // constructor(public authService: AuthService) {}

  schemas: string[] = []; // Array to store schema names

  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any;
  username: any;
  selectedSchema: string | null = null;

  employee: any;


  
  // employeesec: any[] = [];
  Employees: any[] = [];
  // selectedDepartment: any;
  emp_first_name: string = '';
  emp_last_name:string = '';
  id:string = '';
  emp_desgntn_id:string = '';
  isEssUser: boolean | undefined;

  hasAddPermission: boolean = true;
  hasDeletePermission: boolean = true;
  hasViewPermission: boolean =true;
  hasEditPermission: boolean = true;

 

  employees: any[] = [];

  filteredEmployees: any[] = [];
  searchQuery: string = '';
  searchType: string = 'name';  // Default search type
  showSearchOptions: boolean = false;  // Flag to toggle search options visibility
  serSubSec: boolean = true;  // Flag to toggle search options visibility

  searchPlaceholder: string = 'Search Employees'; // Default placeholder
  employeesec: any = {}; // Initialize an empty object for employee details

  emp_family_details: any[] | undefined;


  selectedEmployeeId: number | null = null;


  AllNotifications: any[] = [];  
  Documents: any[] = []; // store expired document notifications
  notificationCount: number = 0;

  ResignationApr: any[] = [];
  AssetAprNot: any[] = [];
  AirticketAprNot: any[] = [];
  LeaveAprNot: any[] = [];
  GeneralAprNot: any[] = [];
  DocAprNot: any[] = [];
  LoanAprNot: any[] = [];
  AdvancesalaryAprNot: any[] = [];
  LinEoutAprNot: any[] = [];


branchIds: number[] = [];


startDate: string = '';
endDate: string = '';
attendanceList: any[] = [];
todayDate: string = '';

  constructor(private authService: AuthenticationService,
     private http: HttpClient,
     private router: Router,
    private EmployeeService: EmployeeService,
    private employeeService: EmployeeService,
    private route: ActivatedRoute,
    private sessionService: SessionService,
    private leaveService: LeaveService,
    private DepartmentServiceService: DepartmentServiceService,
    private CountryService: CountryService,

    ) { }
  
  // marginLeftValue = '200px';
  onToolbarMenuToggle(){
   
    console.log('On toolbar toggled', this.isMenuOpen );
    this.isMenuOpen = !this.isMenuOpen;
    // this.updateMarginLeft();
  }

  isMenuOpen: boolean = true;

  /** v1.13.0: links from the portal to the self-service pages of the main app. */
  essLinks: { label: string; link: string; icon: string }[] = [
    { label: 'Self service home', link: '/main-sidebar/self-service/home', icon: 'bi-grid' },
    { label: 'My profile', link: '/main-sidebar/self-service/profile', icon: 'bi-person-badge' },
    { label: 'My change requests', link: '/main-sidebar/self-service/my-requests', icon: 'bi-hourglass-split' },
    { label: 'My leave', link: '/main-sidebar/self-service/leave', icon: 'bi-calendar-x' },
    { label: 'My attendance', link: '/main-sidebar/attendance-plus/my-attendance', icon: 'bi-fingerprint' },
    { label: 'Corrections', link: '/main-sidebar/attendance-plus/corrections', icon: 'bi-pencil-square' },
    { label: 'My schedule', link: '/main-sidebar/shift-planner/my-schedule', icon: 'bi-calendar-week' },
    { label: 'Payslips', link: '/main-sidebar/self-service/payslips', icon: 'bi-receipt' },
    { label: 'Expenses', link: '/main-sidebar/expense-options/expenses', icon: 'bi-wallet2' },
    { label: 'My requests', link: '/main-sidebar/self-service/requests', icon: 'bi-cash-stack' },
    { label: 'My documents', link: '/main-sidebar/self-service/documents', icon: 'bi-folder2-open' },
    { label: 'My letters', link: '/main-sidebar/self-service/letters', icon: 'bi-file-earmark-text' },
    { label: 'My goals', link: '/main-sidebar/performance-options/goal-setting', icon: 'bi-flag' },
    { label: 'Self appraisal', link: '/main-sidebar/performance-options/self-appraisal', icon: 'bi-star-half' },
    { label: 'Learning', link: '/main-sidebar/learning-options/my-learning', icon: 'bi-mortarboard' },
    { label: 'My policies', link: '/main-sidebar/my-policies', icon: 'bi-shield-check' },
    { label: 'My assets', link: '/main-sidebar/asset-plus/my-assets', icon: 'bi-laptop' },
    { label: 'Complaints', link: '/main-sidebar/self-service/complaints', icon: 'bi-megaphone' },
    { label: 'Announcements', link: '/main-sidebar/self-service/announcements', icon: 'bi-bell' },
  ];

   toggleSidebarMenu(): void {
  this.isMenuOpen = !this.isMenuOpen;
}

 // number to show in the red badge


  // private updateMarginLeft() {
  //   this.marginLeftValue = this.isMenuOpen ? '200px' : '0px';
  // 
  ngOnInit(): void {
    // v1.13.0: the portal was reachable without a login (no AuthGuard on the route) – send anonymous visitors to the login page
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    // v1.62.0 air ticket: My air ticket → "Request a ticket" opens the request tab (?tab=airticketRequest)
    const atTab = new URLSearchParams(window.location.search).get('tab');
    if (atTab === 'airticketRequest') { this.selectTabNav(atTab); }

    

      const today = new Date();
  this.todayDate = zLocalIso(today);
      // ✅ Get schema first
  this.selectedSchema = this.authService.getSelectedSchema() || '';

  // ✅ Get branch IDs from localStorage
  this.branchIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

  // ✅ Now call API safely
  if (this.selectedSchema && this.branchIds.length > 0) {
    this.fetchTimeEmployees(this.selectedSchema, this.branchIds);
  }

  this.fetchTimeEmployees(this.selectedSchema, this.branchIds);

    this.loadExpiredDoc(); // load notifications on page load
    this.LoadDocType();
    this.loadRequestType();
    this.loadAllocations();
    this.loadLAsset();
    this.loadLAssetType();
    this.loadLoanTypes();
    // this.LoadLeaveRequest();
    this.loadDeparmentBranch();
    // this.fetchingApprovals();
    this.loadGeeralReqAprovals();
    this.loadResReqAprovals();
    this.loadLeaveReqApprovals();
    this.loadAdvSalReqAprovals();
    this.loadLoanReqAprovals();
    this.loadAssetReqApprovals();
    this.loadAirticketReqApprovals();
    this.loadDocReqApprovals();
    this.loadLinEoutReqApprovals();
    this.loadLTasks();
    this.loadProject();
    this.loadStages();
  
    this.initCamera();
    this.getLocation();
    this.getLocationfacePunch();
    this.determineNextAlternatingPunchAction();
    
this.filterAttendanceChart();

    this.daysArray = Array.from({ length: 31 }, (_, i) => i + 1);

    // Get the selected schema
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
   
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    // if (selectedSchema) {
     
    //   this.EmployeeService.getEmployees(selectedSchema).subscribe(
    //     (data: any) => {
    //       this.employees = data;
    //       console.log('employee:' ,this.employees)
    //     },
    //     (error: any) => {
    //       console.error('Error fetching employees:', error);
    //     }
    //   );
    // } else {
    //   console.error('No schema selected.');
    // }
         
         
      // Extract schema name from the URL
      const urlParts = window.location.href.split('.');
      if (urlParts.length >= 2) {
        this.selectedSchema = urlParts[0].replace('http://', '');
        console.log(urlParts)
      } else {
        console.error("No schema selected.");
      }
   
         
         
         // this.loadEmployee();

    if (selectedSchema) {
      this.loadAllNotifications(selectedSchema);
    }
   
      
     // Retrieve user ID
   this.userId = this.sessionService.getUserId();
   
   // Fetch user details using the obtained user ID
   if (this.userId !== null) {
     this.authService.getUserData(this.userId).subscribe(
       async (userData: any) => {
         this.userDetails = userData; // Store user details in userDetails property
         console.log('User ID:', this.userId); // Log user ID
         console.log('User Details:', this.userDetails); // Log user details
   
         this.username = this.userDetails.username;
         // Check if user is_superuser is true or false
         let isSuperuser = this.userDetails.is_superuser || false;
         const isEssUser = this.userDetails.is_ess || false; // Default to false if is_superuser is undefined
         const selectedSchema = this.authService.getSelectedSchema();
     if (!selectedSchema) {
       console.error('No schema selected.');
       return;
     }
   
         if (isSuperuser || isEssUser) {
           console.log('User is superuser or ESS user');
           // Grant all permissions
           this.hasViewPermission = true;
           this.hasAddPermission = true;
           this.hasDeletePermission = true;
           this.hasEditPermission = true;
       
           // Fetch designations without checking permissions
           this.fetchDesignations(selectedSchema);
   
         } else {
           console.log('User is not superuser');
   
           const selectedSchema = this.authService.getSelectedSchema();
           if (selectedSchema) {
             
             
   
             try {
               const permissionsData: any = await this.EmployeeService.getDesignationsPermission(selectedSchema).toPromise();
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
   
                     this.hasViewPermission = this.checkGroupPermission('view_emp_master', groupPermissions);
                console.log('Has view permission:', this.hasViewPermission);
           
                  this.hasAddPermission = this.checkGroupPermission('add_emp_master', groupPermissions);
                 console.log('Has add permission:', this.hasAddPermission);
           
                this.hasDeletePermission = this.checkGroupPermission('delete_emp_master', groupPermissions);
             console.log('Has delete permission:', this.hasDeletePermission);
           
                 this.hasEditPermission = this.checkGroupPermission('change_emp_master', groupPermissions);
                console.log('Has edit permission:', this.hasEditPermission);
                 } else {
                   console.debug('No permission groups for this user.');   // v1.17.0 (audit M12): normal for an employee, not an error
                 }
               } else {
                 console.error('Permissions data is not an array or is empty.', permissionsData);
               }
   
               // Fetching designations after checking permissions
               this.fetchDesignations(selectedSchema);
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
   
     this.authService.getUserSchema(this.userId).subscribe(
       (userData:any)=>{
         this.userDetailss=userData;
         console.log('Schema :',this.userDetailss);
            // Extract schema names from userData and add them to the schemas array
       this.schemas = userData.map((schema: any) => schema.schema_name);
   
       }
       
   
     );
   } else {
     console.error('User ID is null.');
   }

 
        }


loadAllNotifications(selectedSchema: string): void {
// Listen for sidebar changes so the dropdown updates instantly
this.EmployeeService.selectedBranches$.subscribe(ids => {
  this.loadResignationApprovals();
  this.loadLeaveNotifications();
  this.loadAssetNotifications();
  this.loadAirTicketNotifications();
  this.loadGeneralReqNotifications();
  this.loadDocumentReqNotifications();
  this.loadLoanReqNotifications();
  this.loadAdvancesalaryReqNotifications();
  this.loadLinEoutReqNotifications();
});
}


loadResignationApprovals(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.CountryService.getResignationAprNoti(selectedSchema, savedIds).subscribe({
      next: (docs: any[]) => {
        this.ResignationApr = (docs || []).map(item => ({
          ...item,
          type: 'Resignationapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading resignation approval notifications:', err);
        this.ResignationApr = [];
        this.combineNotifications();
      }
    });
  }
  }





loadLeaveNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.EmployeeService.getLeaveNotifyNew(selectedSchema, savedIds).subscribe({
      next: (leaves: any[]) => {
        this.LeaveAprNot = (leaves || []).map(item => ({
          ...item,
          type: 'Leaveapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading leave approval notifications:', err);
        this.LeaveAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }


loadAssetNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.CountryService.getAssetaprNotifyNew(selectedSchema, savedIds).subscribe({
      next: (assets: any[]) => {
        this.AssetAprNot = (assets || []).map(item => ({
          ...item,
          type: 'Assetapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading airticket approval notifications:', err);
        this.AssetAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }


  loadAirTicketNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.CountryService.getAirTicketaprNotifyNew(selectedSchema, savedIds).subscribe({
      next: (airtickets: any[]) => {
        this.AirticketAprNot = (airtickets || []).map(item => ({
          ...item,
          type: 'Airticketapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading airticket approval notifications:', err);
        this.AirticketAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }

  loadGeneralReqNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.EmployeeService.getGeneralReqNotNew(selectedSchema, savedIds).subscribe({
      next: (leaves: any[]) => {
        this.GeneralAprNot = (leaves || []).map(item => ({
          ...item,
          type: 'Genapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading general approval notifications:', err);
        this.GeneralAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }

  loadDocumentReqNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.EmployeeService.getDocumentReqNotNew(selectedSchema, savedIds).subscribe({
      next: (docs: any[]) => {
        this.DocAprNot = (docs || []).map(item => ({
          ...item,
          type: 'Docapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading Document approval notifications:', err);
        this.DocAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }

loadLoanReqNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.EmployeeService.getLoanReqNotNew(selectedSchema, savedIds).subscribe({
      next: (loan: any[]) => {
        this.LoanAprNot = (loan || []).map(item => ({
          ...item,
          type: 'Loanapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading loan Approval notifications:', err);
        this.LoanAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }

  loadAdvancesalaryReqNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.EmployeeService.getAdvancesalaryReqNotNew(selectedSchema, savedIds).subscribe({
      next: (loan: any[]) => {
        this.AdvancesalaryAprNot = (loan || []).map(item => ({
          ...item,
          type: 'Advsalapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading salary Approval notifications:', err);
        this.AdvancesalaryAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }

loadLinEoutReqNotifications(callback?: Function): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const savedIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');


  if (selectedSchema) {
    this.CountryService.getLateinEarlyoutReqNotNew(selectedSchema, savedIds).subscribe({
      next: (loan: any[]) => {
        this.LinEoutAprNot = (loan || []).map(item => ({
          ...item,
          type: 'lateinearlyapproval',
          highlighted: false
        }));
        this.combineNotifications();
      },
      error: (err) => {
        console.error('❌ Error loading LateinEarlyout Approval notifications:', err);
        this.LinEoutAprNot = [];
        this.combineNotifications();
      }
    });
  }
  }



combineNotifications(): void {
  // Load previously read notifications from localStorage
  const readNotifications = JSON.parse(localStorage.getItem('readNotifications') || '{}');

  const allItems = [
    ...this.ResignationApr.map(item => ({ ...item, type: 'Resignationapproval' as const, highlighted: false })),
    ...this.LeaveAprNot.map(item => ({ ...item, type: 'Leaveapproval' as const, highlighted: false })),
    ...this.AssetAprNot.map(item => ({ ...item, type: 'Assetapproval' as const, highlighted: false })),
    ...this.AirticketAprNot.map(item => ({ ...item, type: 'Airticketapproval' as const, highlighted: false })),
    ...this.GeneralAprNot.map(item => ({ ...item, type: 'Genapproval' as const, highlighted: false })),
    ...this.DocAprNot.map(item => ({ ...item, type: 'Docapproval' as const, highlighted: false })),
    ...this.LoanAprNot.map(item => ({ ...item, type: 'Loanapproval' as const, highlighted: false })),
    ...this.AdvancesalaryAprNot.map(item => ({ ...item, type: 'Advsalapproval' as const, highlighted: false })),
    ...this.LinEoutAprNot.map(item => ({ ...item, type: 'lateinearlyapproval' as const, highlighted: false }))
  ];

  this.AllNotifications = allItems
    .filter(noti => {
      // Hide if already marked as read in localStorage
      const notiKey = `${noti.type}-${noti.id}`;
      if (readNotifications[notiKey]) {
        return false;
      }
      // Also hide if backend says is_read: true
      return noti.is_read === false || noti.is_read == null;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  this.notificationCount = this.AllNotifications.length;
}







// 🔔 Control Dropdown
isNotificationOpen = false;

toggleNotification() {
  this.isNotificationOpen = !this.isNotificationOpen;
}

// 📌 Click Single Notification
onNotificationClick(noti: any): void {

  // Highlight effect
  noti.highlighted = true;
  setTimeout(() => noti.highlighted = false, 1000);

  // Open correct section
  this.activeTabNav = noti.type;

  // 🔐 Save as read in localStorage
  const readNotifications = JSON.parse(localStorage.getItem('readNotifications') || '{}');
  const notiKey = `${noti.type}-${noti.id}`;
  readNotifications[notiKey] = true;
  localStorage.setItem('readNotifications', JSON.stringify(readNotifications));

  // Remove from dropdown (UI)
  this.AllNotifications =
    this.AllNotifications.filter(n => n.id !== noti.id || n.type !== noti.type);

  // Update count
  this.notificationCount = this.AllNotifications.length;

  // Close dropdown
  this.isNotificationOpen = false;
}

// 📂 View All Notifications
openAllNotifications() {
  this.activeTabNav = 'AllNotifications';
  this.isNotificationOpen = false;
}
       
loadExpiredDoc(): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (!selectedSchema) {
    console.error('Schema missing for notifications.');
    return;
  }

  this.EmployeeService.getExpiredDocuments(selectedSchema).subscribe(
    (result: any) => {
      // Assuming backend returns a list of expired documents
      this.Documents = result.filter((item: any) =>
        item.message && item.message.toLowerCase().includes('document')
      );

      // Set notification count
      this.notificationCount = this.Documents.length;

      console.log('Fetched Expired Documents:', this.Documents);
    },
    (error) => {
      console.error('Error fetching expired documents:', error);
    }
  );
}
       
   
       handleImageError(event: any): void {
        // console.error('Error loading image:', event);
      }
  

   
      isPDF(url: string): boolean {
        return url.toLowerCase().endsWith('.pdf');
      }

      
      checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
       return groupPermissions.some(permission => permission.codename === codeName);
     }

   


     fetchDesignations(selectedSchema: string) {

      this.EmployeeService.getemployees(selectedSchema, false, true).subscribe(   // v1.106.17 (QA 10/16) only the user's own record, in full
        (data: any[]) => {
    
          console.log("All Employees", data);
          console.log("Logged User Id", this.userId);
    
          // Filter employee by logged user id
          this.employees = data.filter(emp => emp.users == this.userId);
    
          console.log("Filtered Employee", this.employees);
    
          if (this.employees.length > 0) {
    
            this.selectedEmployeeId = this.employees[0].id;
            this.selectedBranchId = this.employees[0]?.branch?.id || null;
    
            console.log("Employee ID :", this.selectedEmployeeId);
            console.log("Branch ID :", this.selectedBranchId);
            if (selectedSchema && this.selectedEmployeeId !== null) {
            this.loadEmpAssetsDetails(selectedSchema, this.selectedEmployeeId);
            this.loadEmpLoanDetails(selectedSchema, this.selectedEmployeeId);
            this.loadEmpAirticketDetails(selectedSchema, this.selectedEmployeeId);
            this.loadEmpAdvSalaryDetails(selectedSchema, this.selectedEmployeeId);
            this.loadEmpLeaveBalance(selectedSchema, this.selectedEmployeeId);
            this.loadEmployeeSalary(this.selectedEmployeeId);
            this.loadSalaryRevisions(this.selectedEmployeeId);
            this.loadEmpAnnouncement(selectedSchema, this.selectedEmployeeId);

            this.filterAttendanceChart();
    
          } else {
    
            console.log("No Employee mapped to Logged User");
    
            this.employees = [];
          }
        }
        },
        (error) => {
          console.error(error);
        }
      );
    }


       calculateDaysLeft(startDate: string): string {
        const today = new Date();
        const start = new Date(startDate);
        const diffTime = start.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
        if (diffDays > 0) {
          return `${diffDays} days left`;
        } else if (diffDays === 0) {
          return 'Today';
        } else {
          return 'Expired';
        }
      }



       
  loadExpiredDocuments(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
    this.EmployeeService.getExpiredDocuments(selectedSchema).subscribe(
      (result: any) => {
        this.expiredDocuments = result;
        this.expiredDocumentsCount = this.expiredDocuments.length;
        console.log('Fetching expired documents:', this.expiredDocuments);
        console.log('Fetching expired documents count:', this.expiredDocumentsCount);
      },
      (error) => {
        console.error('Error fetching expired documents:', error);
      }
    );
  }
  }


  redirectToExpiredDocuments(): void {
    this.router.navigate(['/main-sidebar/sub-sidebar/document-expired']);   // v1.15.1: was under settings (no such page)
    this.expiredDocumentsCount = 0;
  }


  logout(): void {
    this.authService.logout().subscribe(() => {
      // Clear any user-related data
      localStorage.removeItem('token'); // Remove authentication token
  
      // If you need to reset the hostname (for subdomain logout scenarios)
      const currentUrl = window.location.href;
      const baseUrl = new URL(currentUrl);
      baseUrl.hostname = environment.apiBaseUrl; 
  
      // Redirect to login after logout and ensure a full reload
      window.location.href = baseUrl.origin + '/login';
      
    }, (error: HttpErrorResponse) => { 
      console.error('Logout failed:', error);
    });
    
  }


  activeTab: string = 'signup';  // default tab

selectTab(tabName: string): void {
  this.activeTab = tabName;
}



activeTabNav: string = 'dashboard';

selectTabNav(tabNameNav: string): void {
  // v1.67.16 (bug list 11/11 item 12): the employee's own requests are made in one place – Self service › My requests
  const hub: Record<string, string> = { generalRequest: 'general', documentRequest: 'document', advsalaryRequest: 'advance', loanRequest: 'loan',
    assetRequest: 'asset', airticketRequest: 'air', resignationRequest: 'resign', lateinearlyoutRequest: 'late' };
  if (hub[tabNameNav]) { this.router.navigate(['/main-sidebar/self-service/requests'], { queryParams: { new: hub[tabNameNav] } }); return; }
  this.activeTabNav = tabNameNav;

  if (tabNameNav === 'facepunch') {
    // Wait for Angular to render the *ngIf block
    setTimeout(() => {
      this.initCamera();
    }, 200); 
  } else {
    this.stopCamera(); // Clean up when leaving the tab
  }

}

activetTab: string = 'home'; 

setActiveTab(tab: string) {
  this.activetTab = tab;
  // Optional: close dropdown after selection
  this.isAssetDropdownOpen = false;
}



EmpAssets: any[] = [];

loadEmpAssetsDetails(selectedSchema: string, empId: number): void {
  this.EmployeeService.getEmpAssetDetails(selectedSchema, empId).subscribe(
    (result: any) => {
      this.EmpAssets = result;
      console.log('Employee Assets:', this.EmpAssets);
    },
    (error) => {
      console.error('Error fetching Employee Assets:', error);
    }
  );
}

downloadExcel() {

  if (!this.EmpAssets || this.EmpAssets.length === 0) {
    alert('No asset data available to export.');
    return;
  }

  const exportData = this.EmpAssets.map(member => ({
    'Asset Name': member.asset || '',
    'Assigned Date': member.assigned_date || '',
    'Return Condition': member.return_condition || '',
    'Return Date': member.returned_date || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee Assets');

  XLSX.writeFile(wb, 'Employee_Assets_Report.xlsx');
}

downloadPunchExcel() {

  if (!this.attendanceList || this.attendanceList.length === 0) {
    alert('No Punching data available to export.');
    return;
  }

  const exportData = this.attendanceList.map(att => ({
    'Date': att.date || '',
    'Checkin Time': att.check_in_time || '',
    'Checkout Time': att.check_out_time || '',
    'Total Hours': att.total_hours || '',
    'Checkin Location': att.check_in_location || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee Punching');

  XLSX.writeFile(wb, 'Employee_Punching_Report.xlsx');
}

EmpAirticket: any[] = [];

loadEmpAirticketDetails(selectedSchema: string, empId: number): void {
  this.CountryService.getEmpAirticketDetails(selectedSchema, empId).subscribe(
    (result: any) => {
      this.EmpAirticket = result;
      console.log('Employee Airticket:', this.EmpAirticket);
    },
    (error) => {
      console.error('Error fetching Employee Airticket:', error);
    }
  );
}

downloadAirExcel() {

  if (!this.EmpAirticket || this.EmpAirticket.length === 0) {
    alert('No airticket data available to export.');
    return;
  }

  const exportData = this.EmpAirticket.map(Air => ({
    'Airticket Name': Air.policy || '',
    'Allocated Date': Air.allocated_date || '',
    'Amount': Air.amount || '',
    'Expiry Date': Air.expiry_date || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee Airticket');

  XLSX.writeFile(wb, 'Employee_Airticket_Report.xlsx');
}

EmpLoan: any[] = [];


loadEmpLoanDetails(selectedSchema: string, empId: number): void {
  this.EmployeeService.getEmpLoanDetails(selectedSchema, empId).subscribe(
    (result: any) => {
      this.EmpLoan = result;
      console.log('Employee Assets:', this.EmpLoan);
    },
    (error) => {
      console.error('Error fetching Employee EmpLoan:', error);
    }
  );
}

downloadLoanExcel() {

  if (!this.EmpLoan || this.EmpLoan.length === 0) {
    alert('No loan data available to export.');
    return;
  }

  const exportData = this.EmpLoan.map(loan => ({
    'Amount requested': loan.amount_requested || '',
    'EMI Amount': loan.emi_amount || '',
    'Remaining Balance': loan.remaining_balance || '',
    'Loan Type': loan.loan_type || '',
    'Repayment Period': loan.repayment_period || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee Loan');

  XLSX.writeFile(wb, 'Employee_Loan_Report.xlsx');
}

AdvSalary: any[] = [];

loadEmpAdvSalaryDetails(selectedSchema: string, empId: number): void {
  this.EmployeeService.getEmpAdvSalaryDetails(selectedSchema, empId).subscribe(
    (result: any) => {
      this.AdvSalary = result;
      console.log('Employee AdvSalary:', this.AdvSalary);
    },
    (error) => {
      console.error('Error fetching Employee AdvSalary:', error);
    }
  );
}

downloadAdvSalExcel() {

  if (!this.AdvSalary || this.AdvSalary.length === 0) {
    alert('No advance salary data available to export.');
    return;
  }

  const exportData = this.AdvSalary.map(advanceSalary => ({
    'Amount requested': advanceSalary.document_number || '',
    'EMI Amount': advanceSalary.branch || '',
    'Remaining Balance': advanceSalary.requested_amount || '',
    'Loan Type': advanceSalary.reason || '',
    'Repayment Period': advanceSalary.remarks || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee Advance Salary');

  XLSX.writeFile(wb, 'Employee_Advance_Salary_Report.xlsx');
}

downloadFamilyExcel(employee: any) {

  console.log('Employee Section:', employee);
  console.log('Family Data:', employee?.emp_family);

  const familyList = employee?.emp_family;

  if (!familyList || familyList.length === 0) {
    alert('No family data available to export.');
    return;
  }

  const exportData = familyList.map((familyMember: any, index: number) => ({
    'No': index + 1,
    'Member Name': familyMember.ef_member_name || '',
    'Date Of Birth': familyMember.ef_date_of_birth || '',
    'Employee Relation': familyMember.emp_relation || '',
    'Family Company Expense': familyMember.ef_company_expence || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Family Details');

  XLSX.writeFile(wb, 'Employee_Family_Details.xlsx');
}
downloadQualificationExcel(employee: any) {

  const QualificationList = employee?.emp_qualification;

  if (!QualificationList || QualificationList.length === 0) {
    alert('No qualification data available to export.');
    return;
  }

  const exportData = QualificationList.map((Qualification: any) => ({
    'Employee Qualification': Qualification.emp_qualification || '',
    'Year': Qualification.emp_qf_year || '',
    'Subject': Qualification.emp_qf_subject || '',
    'Institution': Qualification.emp_qf_instituition || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Qualification Details');

  XLSX.writeFile(wb, 'Employee_Qualification_Details.xlsx');
}

downloadBankExcel(employee: any) {

  const bankList = employee?.emp_bank;

  if (!bankList || bankList.length === 0) {
    alert('No Bank data available to export.');
    return;
  }

  const exportData = bankList.map((Bnk: any) => ({
    'Bank Name': Bnk.bank_name || '',
    'Branch name': Bnk.branch_name || '',
    'Account Number': Bnk.account_number || '',
    'Bank Address': Bnk.bank_address || '',
    'Route Code': Bnk.route_code || '',
    'Iban Number': Bnk.iban_number || '',
    'Active Status': Bnk.is_active || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bank Details');

  XLSX.writeFile(wb, 'Employee_Bank_Details.xlsx');
}

downloadJobHistoryExcel(employee: any) {

  const jobHistoryList = employee?.emp_job_history;

  if (!jobHistoryList || jobHistoryList.length === 0) {
    alert('No Job History data available to export.');
    return;
  }

  const exportData = jobHistoryList.map((Jobhistory: any) => ({
    'Company Name': Jobhistory.emp_jh_company_name || '',
    'Designation': Jobhistory.emp_jh_designation || '',
    'From Date': Jobhistory.emp_jh_from_date || '',
    'End Date': Jobhistory.emp_jh_end_date || '',
    'Last Leaving Salary Per Month': Jobhistory.emp_jh_leaving_salary_permonth || '',
    'Leaving Reason': Jobhistory.emp_jh_reason || '',
    'Total Experiance': Jobhistory.emp_jh_years_experiance || ''
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Job History Details');

  XLSX.writeFile(wb, 'Employee_Job_History_Details.xlsx');
}

downloadDocumnetExcel(employee: any) {

  const DocList = employee?.emp_documents;

  if (!DocList || DocList.length === 0) {
    alert('No Document data available to export.');
    return;
  }

  const exportData = DocList.map((document: any) => ({
    'Document number': document.emp_doc_number || '',
    'issue Date': document.emp_doc_issued_date || '',
    'expired date': document.emp_doc_expiry_date || '',
    'Type': document.document_type || '',
    'Status': document.is_active || '',
  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Document Details');

  XLSX.writeFile(wb, 'Employee_Document_Details.xlsx');
}

downloadSalaryExcel(employee: any) {

  const payslips = employee?.payslip;

  if (!payslips || payslips.length === 0) {
    alert('No salary data available to export.');
    return;
  }

  const exportData = payslips.map((pay: any, index: number) => ({

    'No': index + 1,
    'Name': pay.payroll_run?.name || '',
    'Year': pay.payroll_run?.year || '',
    'Month': pay.payroll_run?.month || '',
    'Total Working Days': pay.total_working_days || '',
    'Days Worked': pay.days_worked || '',
    'Payment Date': pay.payroll_run?.payment_date 
        ? dmy(new Date(pay.payroll_run.payment_date))   // v1.62.0 ui

        : '',
    'Components': this.formatComponents(pay.components),
    'Gross Salary': pay.gross_salary || '',
    'Net Salary': pay.net_salary || '',
    'Status': pay.status || ''

  }));

  const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  const wb: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Salary Details');

  XLSX.writeFile(wb, 'Employee_Salary_Report.xlsx');
}

formatComponents(components: any[]): string {

  if (!components || components.length === 0) {
    return '';
  }

  return components
    .map(comp => 
      `${comp.component_name} (${comp.component_type}): ${comp.payslip_amount}`
    )
    .join(' | ');
}





allLeaveTypes: any[] = [];
  leaveBalances: any[] = [];
LeaveTypes: any[] = [];

loadEmpLeaveBalance(selectedSchema: string, empId: number): void {
  this.EmployeeService.getEmpLeaveBalance(selectedSchema, empId).subscribe(
    (data: any) =>  {
      this.leaveBalances = data.leave_balance;
      this.allLeaveTypes = data.available_leave_types;

      // Filter available leave types based on the employee's leave balance
      const leaveTypeNames = this.leaveBalances.map(lb => lb.leave_type);
      const ok: number[] | undefined = (data as any)?.applicable_type_ids;   // v1.26.0: per-event / unpaid types too
      this.LeaveTypes = this.allLeaveTypes.filter(lt => ok ? ok.includes(lt.id) : leaveTypeNames.includes(lt.name));

      console.log('Filtered Leave Types:', this.LeaveTypes);
    },
    (error: any) => {
      console.error('Error fetching leave balance:', error);
    }
  );
}


daysArray: number[] = [];



year: any = '';
month: any = '';

// employee_id: any = '';



attendanceData: any = null; // Define this at the class level

// ✅ Generate Attendance Report
generateAttendanceReport(): void {
  // Check if employee ID is set
  if (!this.year || !this.month || !this.selectedEmployeeId) {
    alert('Please select Year, Month, and ensure Employee is loaded.');
    return;
  }

  const formData = new FormData();
  formData.append('year', this.year.toString());
  formData.append('month', this.month.toString());
  formData.append('employee_id', this.selectedEmployeeId.toString()); // ✅ automatically set employee ID

  this.leaveService.CreateEmployeeattendance(formData).subscribe(
    (response) => {
      console.log('Report data received', response);
      this.attendanceData = response[0]; // Assuming backend sends array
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

  selectedRequestId: number | null = null; // Property to track the selected leave request ID

  selectRequest(requestId: number) {
    this.selectedRequestId = requestId === this.selectedRequestId ? null : requestId; // Toggle the selected request
  }


  isRequestsDropdownOpen = false;

toggleRequestsDropdown() {
  this.isRequestsDropdownOpen = !this.isRequestsDropdownOpen;
}



  isPunchingDropdownOpen = false;

togglePunchingDropdown() {
  this.isPunchingDropdownOpen = !this.isPunchingDropdownOpen;
}

isAssetDropdownOpen = false;

toggleAssetDropdown() {
  this.isAssetDropdownOpen = !this.isAssetDropdownOpen;
}

isAirtickDropdownOpen = false;

toggleAirtickDropdown() {
  this.isAirtickDropdownOpen = !this.isAirtickDropdownOpen;
}

isLoanDropdownOpen = false;

toggleLoanDropdown() {
  this.isLoanDropdownOpen = !this.isLoanDropdownOpen;
}

isAdvSalDropdownOpen = false;

toggleAdvSalDropdown() {
  this.isAdvSalDropdownOpen = !this.isAdvSalDropdownOpen;
}

isApprovalsDropdownOpen = false;

toggleApprovalsDropdown() {
  this.isApprovalsDropdownOpen = !this.isApprovalsDropdownOpen;
}


  start_date:any='';
  end_date:any='';
  note:any='';
  reason:any='';                  
  status:any='';
  applied_on:any='';
  approved_by:any='';
  approved_on:any='';
  half_day_period:any='' ;
  leave_type:any='' ;
  dis_half_day: boolean = false;
  LeaveRequests: any[] = [];
  totalDays: number = 0;

  requestLeave(): void {
    if (!this.selectedEmployeeId) return alert('Employee data not loaded.');
    if (!this.leave_type) return alert('Please select a Leave Type.');
  
    const formData = new FormData();
    
    formData.append('start_date', this.start_date);
    formData.append('end_date', this.end_date);
    formData.append('reason', this.reason || '');
    formData.append('dis_half_day', String(this.dis_half_day));
    formData.append('half_day_period', this.dis_half_day ? this.half_day_period : '');
    formData.append('leave_type', String(this.leave_type));
    formData.append('employee', String(this.selectedEmployeeId));
    
    // Add Branch if your backend requires it for the employee_leave_request model
    if (this.selectedBranchId) {
      formData.append('branch', String(this.selectedBranchId));
    }
  
    this.leaveService.requestLeaveAdmin(formData).subscribe({
      next: (response) => {
        alert('Leave Request sent successfully!');
    const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
      },
      error: (error) => {
        console.error('Error Details:', error.error);
        // This will now alert "Invalid pk" specifically if that's the error
        const msg = error.error?.leave_type?.[0] || error.error?.detail || "Server Error";
        alert("Leave Request Failed: " + msg);
      }
    });
  }

  // Properties
isLeaveFormOpen: boolean = false;
isEditingLeave: boolean = false;
editingLeaveId: number | null = null;

// Toggle form visibility
toggleLeaveForm(): void {
  this.isLeaveFormOpen = !this.isLeaveFormOpen;
  if (!this.isLeaveFormOpen) {
    this.cancelLeaveEdit();
  }
}

// Edit leave request
editLeaveRequest(leavereq: any, event?: Event): void {
  if (event) event.stopPropagation();
  
  this.isEditingLeave = true;
  this.editingLeaveId = leavereq.id;
  this.isLeaveFormOpen = true;
  
  // Populate form fields
  this.leave_type = leavereq.leave_type_id || leavereq.leave_type;
  this.document_number = leavereq.document_number;
  this.start_date = leavereq.start_date;
  this.end_date = leavereq.end_date;
  this.reason = leavereq.reason;
  this.dis_half_day = leavereq.dis_half_day || false;
  this.half_day_period = leavereq.half_day_period || '';
  
  // Scroll to form
  setTimeout(() => {
    const formElement = document.querySelector('#leaverequest form');
    if (formElement) formElement.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

// Cancel edit mode
cancelLeaveEdit(): void {
  this.isEditingLeave = false;
  this.editingLeaveId = null;
  this.leave_type = '';
  this.document_number = null;
  this.start_date = '';
  this.end_date = '';
  this.reason = '';
  this.dis_half_day = false;
  this.half_day_period = '';
  this.totalDays = 0;
  this.registerButtonClicked = false;
}

// Update leave request
updateLeaveRequest(): void {
  if (!this.editingLeaveId) return;
  if (!this.selectedEmployeeId) {
    alert('Employee data not loaded.');
    return;
  }
  if (!this.leave_type) {
    alert('Please select a Leave Type.');
    return;
  }

  const formData = new FormData();
  formData.append('start_date', this.start_date);
  formData.append('end_date', this.end_date);
  formData.append('reason', this.reason || '');
  formData.append('dis_half_day', String(this.dis_half_day));
  formData.append('half_day_period', this.dis_half_day ? this.half_day_period : '');
  formData.append('leave_type', String(this.leave_type));
  formData.append('employee', String(this.selectedEmployeeId));
  
  if (this.selectedBranchId) {
    formData.append('branch', String(this.selectedBranchId));
  }

  // Call your update API endpoint
  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/calendars/api/emp-leave-request/${this.editingLeaveId}/?schema=${selectedSchema}`;

  this.http.put(apiUrl, formData).subscribe({
    next: (response) => {
      alert('Leave Request updated successfully!');
      this.cancelLeaveEdit();
      this.isLeaveFormOpen = false;
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    error: (error) => {
      console.error('Error Details:', error.error);
      const msg = error.error?.detail || "Server Error";
      alert("Leave Request Update Failed: " + msg);
    }
  });
}

// Delete leave request
async deleteLeaveRequest(leaveId: number, event?: Event): Promise<void> {
  if (event) event.stopPropagation();
  
  if (!(await zConfirm('Are you sure you want to delete this leave request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/calendars/api/emp-leave-request/${leaveId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe({
    next: (response) => {
      alert('Leave Request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    error: (error) => {
      console.error('Error deleting leave request:', error);
      alert('Failed to delete leave request. Please try again.');
    }
  });
}

  getLocation(): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject("Geolocation not supported by this browser.");
        return;
      }
  
      const options: PositionOptions = {
        enableHighAccuracy: true, // Use GPS if available
        timeout: 15000,           // Increased to 15s to allow GPS to wake up
        maximumAge: 0             // Strictly force a fresh location fetch
      };
  
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy // Useful for debugging
          });
        },
        (error) => {
          let errorMsg = "";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMsg = "User denied the request for Geolocation.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMsg = "Location information is unavailable.";
              break;
            case error.TIMEOUT:
              errorMsg = "The request to get user location timed out.";
              break;
            default:
              errorMsg = "An unknown error occurred.";
              break;
          }
          reject(errorMsg);
        },
        options
      );
    });
  }


getAddress(lat: number, lng: number): Promise<string> {
  // Adding zoom=18 helps get more precise building-level addresses
  // accept-language=en ensures the address is in English for consistency
  return fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`)
    .then(res => res.json())
    .then(data => {
      if (data && data.display_name) {
        return data.display_name;
      }
      return "Address not found";
    })
    .catch(() => "Unable to retrieve address");
}



 isLoading: boolean = false;

 async EmployeePunching(): Promise<void> {
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }
  this.isLoading = true;

  try {
    const position = await this.getLocation();
    console.log(`Accuracy: ${position.accuracy} meters`); // Log this to see how precise it is
    
    const address = await this.getAddress(position.lat, position.lng);

    const data = {
      employee: this.selectedEmployeeId,
      check_in_lat: position.lat,
      check_in_lng: position.lng,
      check_in_location: address
    };

    this.EmployeeService.registerEmployeeAttendenceCheckIn(data).subscribe({
      next: (res) => {
        alert('✅ Check-In successful!');
        this.isLoading = false;
      },
      error: (err) => {
        this.handleError(err);
        this.isLoading = false;
      }
    });
  } catch (error) {
    this.isLoading = false;
    alert('⚠️ Location Error: ' + error);
  }
}

isLoadingout: boolean = false;

async EmployeePunchingOut(): Promise<void> {
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  this.isLoadingout = true; // Start loading

  try {
    const position = await this.getLocation();
    const address = await this.getAddress(position.lat, position.lng);

    const data = {
      employee: this.selectedEmployeeId,
      check_in_lat: position.lat,
      check_in_lng: position.lng,
      check_in_location: address
    };

    this.EmployeeService.registerEmployeeAttendenceCheckOut(data).subscribe({
      next: (response) => {
        alert('✅ Employee Check-Out successful!');
        this.isLoadingout = false;
      },
      error: (error) => {
        this.handleError(error);
        this.isLoadingout = false;
      }
    });

  } catch (error) {
    this.isLoadingout = false;
    alert('⚠️ Error: ' + error);
  }
}
  





  async recheckEmployee(): Promise<void> {
    // 1. Validation: Ensure employee is loaded
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }
  
  
    try {
      // 2. Fetch Geolocation
      const position = await this.getLocation();
      
      // 3. Fetch Readable Address
      const address = await this.getAddress(position.lat, position.lng);
  
      // 4. Construct Payload (matching your registerCheckIn model)
      const data = {
        employee: this.selectedEmployeeId,
        check_in_lat: position.lat,
        check_in_lng: position.lng,
        check_in_location: address
      };
  
      // 5. Send to Service
      this.leaveService.EmployeeRechecIn(data).subscribe({
        next: (response) => {
          console.log('Re Check-In successful:', response);
          alert('✅ Re Check-In successful!');
        
        },
        error: (error) => {
      
          this.handleError(error); // Using a helper for cleaner code
        }
      });
  
    } catch (error) {
      
      console.error('Location Error:', error);
      alert('⚠️ Error: ' + error + '. Please allow location access to proceed.');
    }
  }
  
  // Helper to handle backend errors
  private handleError(error: any) {
    if (error.error && typeof error.error === 'object') {
      let errorMsg = '';
      for (const key in error.error) {
        errorMsg += `${key}: ${error.error[key]}\n`;
      }
      alert(`⚠️ Validation Errors:\n\n${errorMsg}`);
    } else {
      alert('⚠️ Server error. Please try again later.');
    }
  }
  
  // ✅ Utility to force YYYY-MM-DD format
  convertToDateString(dateInput: any): string {
    if (!dateInput) return '';
  
    if (typeof dateInput === 'string' && dateInput.includes('-')) {
      // Already in YYYY-MM-DD format
      return dateInput;
    }
  
    const date = new Date(dateInput);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

    calculateTotalDays() {
    if (this.start_date && this.end_date) {
      const start = new Date(this.start_date);
      const end = new Date(this.end_date);
      const diff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  
      this.totalDays = diff > 0 ? diff : 0;
    } else {
      this.totalDays = 0;
    }
  }
  

// doc_number: any = '';
document_number: string | number | null = null;
total: any = '';
branch: any = '';
request_type: any = '';
created_by: any = '';
approved:  boolean = false;


automaticNumbering: boolean = false;

remarks: string = '';
request_document: File | null = null;



registerGeneralreq(): void {
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  const formData = new FormData();

  formData.append('document_number', this.document_number?.toString() || '');
  formData.append('reason', this.reason || '');
  formData.append('total', this.total?.toString() || '');
  formData.append('request_type', this.request_type || '');
  formData.append('employee', this.selectedEmployeeId.toString());
  // formData.append('created_by', this.created_by || '');
  formData.append('approved', this.approved ? 'true' : 'false');
  formData.append('remarks', this.remarks || '');
  formData.append('branch', this.branch?.toString() || '');
    // ✅ Automatically add branch
  formData.append('branch', this.selectedBranchId.toString());

  if (this.request_document) {
    formData.append('request_document', this.request_document);
  }

  this.EmployeeService.registerGeneralReq(formData).subscribe(
    (response) => {
      alert('✅ General request has been added successfully!');
 
    const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
         window.location.reload();
    },
(error) => {
  console.error('General request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`General request failed!\n\n${errorMessage}`);
}
  );
}

// ========== GENERAL REQUEST PROPERTIES ==========
isGeneralFormOpen: boolean = false;
isEditingGeneral: boolean = false;
editingGeneralId: number | null = null;

// ========== GENERAL REQUEST METHODS ==========

toggleGeneralForm(): void {
  this.isGeneralFormOpen = !this.isGeneralFormOpen;
  if (!this.isGeneralFormOpen) {
    this.cancelGeneralEdit();
  }
}

// Edit general request
editGeneralRequest(genreq: any): void {
  this.isEditingGeneral = true;
  this.editingGeneralId = genreq.id;
  this.isGeneralFormOpen = true;
  
  // Populate form fields
  this.document_number = genreq.document_number;
  this.request_type = genreq.request_type_id || genreq.request_type;
  this.reason = genreq.reason;
  this.remarks = genreq.remarks;
  this.total = genreq.total;
  
  setTimeout(() => {
    const formElement = document.querySelector('#generalRequest form');
    if (formElement) formElement.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

// Cancel edit
cancelGeneralEdit(): void {
  this.isEditingGeneral = false;
  this.editingGeneralId = null;
  this.document_number = null;
  this.request_type = '';
  this.reason = '';
  this.remarks = '';
  this.total = '';
  this.request_document = null;
  this.selectedSalaryComponent = null;
  this.registerButtonClicked = false;
}

// Update general request
updateGeneralReq(): void {
  if (!this.editingGeneralId) return;
  if (!this.selectedEmployeeId || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  const formData = new FormData();
  formData.append('document_number', this.document_number?.toString() || '');
  formData.append('reason', this.reason || '');
  formData.append('total', this.total?.toString() || '');
  formData.append('request_type', this.request_type || '');
  formData.append('employee', this.selectedEmployeeId.toString());
  formData.append('approved', this.approved ? 'true' : 'false');
  formData.append('remarks', this.remarks || '');
  formData.append('branch', this.selectedBranchId.toString());

  if (this.request_document) {
    formData.append('request_document', this.request_document);
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/employee/api/general-request/${this.editingGeneralId}/?schema=${selectedSchema}`;

  this.http.put(apiUrl, formData).subscribe(
    (response) => {
      alert('✅ General request updated successfully!');
      this.cancelGeneralEdit();
      this.isGeneralFormOpen = false;
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('General request update failed:', error);
      let errorMessage = 'Something went wrong.';
      if (error.error) {
        if (typeof error.error === 'string') {
          errorMessage = error.error;
        } else if (typeof error.error === 'object') {
          const messages: string[] = [];
          Object.keys(error.error).forEach((field) => {
            const value = error.error[field];
            if (Array.isArray(value)) messages.push(`${field}: ${value.join(', ')}`);
            else if (typeof value === 'string') messages.push(`${field}: ${value}`);
          });
          if (messages.length > 0) errorMessage = messages.join('\n');
        } else if (error.error.detail) {
          errorMessage = error.error.detail;
        }
      }
      alert(`General request update failed!\n\n${errorMessage}`);
    }
  );
}

// Delete general request
async deleteGeneralRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this general request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/employee/api/general-request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ General request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting general request:', error);
      alert('Failed to delete general request. Please try again.');
    }
  );
}

    
          onFileChange(event: any) {
            const file = event.target.files[0];
            if (file) {
              this.request_document = file;
            }
          }

          
selectedSalaryComponent: string | null = null;

onRequestTypeChange(event: any): void {
  const selectedId = +event.target.value;
  const selectedReq = this.RequestType.find((r: any) => r.id === selectedId);

  if (selectedReq) {
    this.selectedSalaryComponent = selectedReq.salary_component;
    console.log('Selected salary_component:', this.selectedSalaryComponent);
  } else {
    this.selectedSalaryComponent = null;
  }
}


RequestType:any []=[];



loadRequestType(): void {
    
  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
    this.DepartmentServiceService.getReqType(selectedSchema).subscribe(
      (result: any) => {
        this.RequestType = result;
        console.log(' fetching Companies:');

      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
  }



 


 
  asset_type: any = '';
  requested_asset: any = '';

CreateAssetType(): void {
  this.registerButtonClicked = true;
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }


  const companyData = {
    reason: this.reason || '',

    asset_type: this.asset_type?.toString() || '',
    requested_asset: this.requested_asset || '',
     employee: this.selectedEmployeeId,
    branch: this.selectedBranchId.toString() || '',
    // Convert document_number safely to string
    document_number: this.document_number,

 
  };

  this.employeeService.registerAssetRequest(companyData).subscribe({
    next: (response) => {
      console.log('Registration successful', response);
      alert('Asset request has been added!');
   
       const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
       window.location.reload();
    },
    error: (error) => {
      // same error handling as above...
      console.error('Added failed', error);
      let errorMessage = 'Enter all required fields!';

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
  });
}

// ========== ASSET REQUEST PROPERTIES ==========
isAssetFormOpen: boolean = false;
isEditingAsset: boolean = false;
editingAssetId: number | null = null;


// ========== ASSET REQUEST METHODS ==========

toggleAssetForm(): void {
  this.isAssetFormOpen = !this.isAssetFormOpen;
  if (!this.isAssetFormOpen) {
    this.cancelAssetEdit();
  }
}

// Edit asset request
editAssetRequest(assetreq: any): void {
  this.isEditingAsset = true;
  this.editingAssetId = assetreq.id;
  this.isAssetFormOpen = true;
  
  // Populate form fields
  this.document_number = assetreq.document_number;
  this.asset_type = assetreq.asset_type_id || assetreq.asset_type;
  this.requested_asset = assetreq.requested_asset_id || assetreq.requested_asset;
  this.reason = assetreq.reason;
  
  setTimeout(() => {
    const formElement = document.querySelector('#assetRequest form');
    if (formElement) formElement.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

// Cancel edit
cancelAssetEdit(): void {
  this.isEditingAsset = false;
  this.editingAssetId = null;
  this.document_number = null;
  this.asset_type = '';
  this.requested_asset = '';
  this.reason = '';
  this.registerButtonClicked = false;
}

// Update asset request
updateAssetReq(): void {
  if (!this.editingAssetId) return;
  if (!this.selectedEmployeeId || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  const companyData = {
    reason: this.reason || '',
    asset_type: this.asset_type?.toString() || '',
    requested_asset: this.requested_asset || '',
    employee: this.selectedEmployeeId,
    branch: this.selectedBranchId.toString() || '',
    document_number: this.document_number,
  };

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/organisation/api/asset-Request/${this.editingAssetId}/?schema=${selectedSchema}`;

  this.http.put(apiUrl, companyData).subscribe(
    (response) => {
      alert('✅ Asset request updated successfully!');
      this.cancelAssetEdit();
      this.isAssetFormOpen = false;
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Asset request update failed:', error);
      let errorMessage = 'Something went wrong.';
      if (error.error) {
        if (typeof error.error === 'string') {
          errorMessage = error.error;
        } else if (typeof error.error === 'object') {
          const messages: string[] = [];
          Object.keys(error.error).forEach((field) => {
            const value = error.error[field];
            if (Array.isArray(value)) messages.push(`${field}: ${value.join(', ')}`);
            else if (typeof value === 'string') messages.push(`${field}: ${value}`);
          });
          if (messages.length > 0) errorMessage = messages.join('\n');
        } else if (error.error.detail) {
          errorMessage = error.error.detail;
        }
      }
      alert(`Asset request update failed!\n\n${errorMessage}`);
    }
  );
}

// Delete asset request
async deleteAssetRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Asset request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/organisation/api/asset-Request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Asset request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting asset request:', error);
      alert('Failed to delete Asset request. Please try again.');
    }
  );
}


  Assets:any []=[];


  loadLAsset(): void {
    
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.EmployeeService.getAsset(selectedSchema).subscribe(
        (result: any) => {
          this.Assets = result;
          console.log(' fetching Loantypes:');
  
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
    }
  
    AssetTypes:any []=[];

     
    loadLAssetType(): void {
    
      const selectedSchema = this.authService.getSelectedSchema(); 
    
      console.log('schemastore',selectedSchema )
      // Check if selectedSchema is available
      if (selectedSchema) {
        this.EmployeeService.getAssetType(selectedSchema).subscribe(
          (result: any) => {
            this.AssetTypes = result;
            console.log(' fetching Loantypes:');
    
          },
          (error) => {
            console.error('Error fetching Companies:', error);
          }
        );
      }
      }


    
      requested_amount: any = '';
   
    
      rejection_reason: any = '';
    
      pause_start_date: any = '';
    
      resume_date: any = '';
    
      pause_reason: any = '';
    
    
      is_compensatory: boolean = false;

      SentAdvanceSalaryReq(): void {
        // if (!this.name || !this.code || !this.valid_to) {
        //   return;
        // }
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

        const formData = new FormData();
        formData.append('reason', this.reason);
    
        formData.append('document_number', this.document_number?.toString() || '');

    
    
        formData.append('remarks', this.remarks);
    
        formData.append('requested_amount', this.requested_amount);
        formData.append('employee', this.selectedEmployeeId.toString());
        formData.append('created_by', this.created_by);
    
    
    
    
    
    
        this.leaveService.CreateAdvSalaryRequest(formData).subscribe(
          (response) => {
            console.log('Registration successful', response);
    
    
            alert('Advanced salary Request  has been Sent');
    
           
                   const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
     window.location.reload();
          },
(error) => {
  console.error('Advance Salary request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`Advance Salary request failed!\n\n${errorMessage}`);
}
        );
      }

      // Delete general request
async deleteAdvSalRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Advance Salary request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/payroll/api/advance-salary-request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Advance Salary request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting Advance Salary request:', error);
      alert('Failed to delete Advance Salary request. Please try again.');
    }
  );
}


isAdvSalFormOpen: boolean = false;

toggleAdvSalForm(): void {
  this.isAdvSalFormOpen = !this.isAdvSalFormOpen;
  if (!this.isAdvSalFormOpen) {
  }
}




      
  amount_requested:any='';
  repayment_period:any='';
  emi_amount:any='';
  disbursement_date:any='';
  remaining_balance:any='';
  // approved_on:any='';

 
  loan_type:any='';

  CreateLoanApplication(): void {
    this.registerButtonClicked = true;
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  
    const formData = new FormData();
    formData.append('amount_requested', this.amount_requested);
    formData.append('repayment_period', this.repayment_period);
    formData.append('emi_amount', this.emi_amount);

    formData.append('remaining_balance', this.remaining_balance);
    // formData.append('branch', this.branch);
 
    formData.append('employee', this.selectedEmployeeId.toString());

  
    formData.append('document_number', this.document_number?.toString() || '');

    formData.append('pause_start_date', this.pause_start_date);
    formData.append('resume_date', this.resume_date );
    formData.append('pause_reason', this.pause_reason);
    // formData.append('employee', this.employee);
    formData.append('loan_type', this.loan_type);


  
    this.employeeService.registerLoanApplication(formData).subscribe(
      (response) => {
        console.log('Registration successful', response);
        alert('Loan application has been added');
               const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
        window.location.reload();
      },
(error) => {
  console.error('Loan request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`Loan request failed!\n\n${errorMessage}`);
}
 
    );
  }

  isLoanFormOpen: boolean = false;

toggleLoanForm(): void {
  this.isLoanFormOpen = !this.isLoanFormOpen;
  if (!this.isLoanFormOpen) {
  }
}

      // Delete general request
async deleteLoanRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Loan request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/payroll/api/loan-application/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Loan request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting Loan request:', error);
      alert('Failed to delete Loan request. Please try again.');
    }
  );
}

  LoanTypes:any[]=[];

  loadLoanTypes(): void {
    
    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.EmployeeService.getLoanTypes(selectedSchema).subscribe(
        (result: any) => {
          this.LoanTypes = result;
          console.log(' fetching Loantypes:');
  
        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
    }




    

  document_date:any='';
  resigned_on:any='' ;
  notice_period:any='' ;

  last_working_date:any='' ;
  location:any = '';
  termination_type: any = '';
  reason_for_leaving: any = '';

  
  SetEmployeeResignation(): void {
    // if (!this.name || !this.code || !this.valid_to) {
    //   return;
    // }
  
  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  
    const formData = new FormData();
    formData.append('document_date', this.document_date);
    formData.append('resigned_on', this.resigned_on);




    formData.append('notice_period', this.notice_period);
  
    formData.append('last_working_date', this.last_working_date);
    formData.append('location', this.location);
    formData.append('termination_type', this.termination_type);

    formData.append('reason_for_leaving', this.reason_for_leaving);

     formData.append('branch', this.selectedBranchId.toString());
  
    formData.append('employee', this.selectedEmployeeId.toString());



    
  
  
    this.leaveService.CreateEmpResignationRequest(formData).subscribe(
      (response) => {
        console.log('Registration successful', response);


        alert('Resignation Request has been Send');
               const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }

        // window.location.reload();
      },  
(error) => {
  console.error('Resignation request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`Resignation request failed!\n\n${errorMessage}`);
}
    );
  }

  isResignationFormOpen: boolean = false;

toggleResignationForm(): void {
  this.isResignationFormOpen = !this.isResignationFormOpen;
  if (!this.isResignationFormOpen) {
  }
}

async deleteResignationRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Resignation request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/employee/api/employee-resignation/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Resignation request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting Resignation request:', error);
      alert('Failed to delete Resignation request. Please try again.');
    }
  );
}

      DocRequest: any[] = [];


fetchResignation(schema: string, branchIds: number[]): void {
  this.employeeService.getLateInEarlyOutNew(schema, branchIds).subscribe({
    next: (data: any) => {
      console.log("ESS API Response:", data);
      this.DocRequest = data;
    },
    error: (err) => console.error(err)
  });
}

  

        SetLateInEarlyOut(): void {

   if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

      
        const formData = new FormData();
        formData.append('date', this.date);
        // formData.append('status', this.status);
  
        formData.append('request_type', this.request_type);
        formData.append('document_number', this.document_number?.toString() || '');
  
        formData.append('reason', this.reason);

        formData.append('employee', this.selectedEmployeeId.toString());
      

    this.isLoading = true;
    
    

        this.leaveService.CreateLateinEarlyOutRequest(formData).subscribe(
          (response) => {
            this.isLoading = false;
            console.log('Latein Early Out successful', response);
             
    
    
            alert('Late in / early out request has been sent');
    
            // window.location.reload();
          },  
    (error) => {
      this.isLoading = false;
      // same error handling as above...
      console.error('Added failed', error);
      let errorMessage = 'Enter all required fields!';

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

      isLinEoutFormOpen: boolean = false;

toggleLinEoutForm(): void {
  this.isLinEoutFormOpen = !this.isLinEoutFormOpen;
  if (!this.isLinEoutFormOpen) {
  }
}

async deleteLinEoutRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this late in / early out request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/calendars/api/lateinearly-request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Late In Early Out request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting late in / early out request:', error);
      alert('Failed to delete late in / early out request. Please try again.');
    }
  );
}

        
    LeaveapprovalLevels: any[] = [];

            LoadLeaveApprovalLevel(selectedSchema: string) {
        this.leaveService.getDocReqApprovalLevel(selectedSchema).subscribe(
          (data: any) => {
            this.LeaveapprovalLevels = data;
          
            console.log('employee:', this.LeaveapprovalLevels);
          },
          (error: any) => {
            console.error('Error fetching categories:', error);
          }
        );
      }




  EmpAnnouncement: any[] = [];

  loadEmpAnnouncement(selectedSchema: string, empId: number): void {
    this.EmployeeService.getEmpAnnouncement(selectedSchema, empId).subscribe(
      (result: any) => {
        this.EmpAnnouncement = result.map((a: any) => ({
          ...a,
          expanded: false // add toggle flag for UI
        }));
        console.log('Employee Announcements:', this.EmpAnnouncement);
      },
      (error) => {
        console.error('Error fetching Employee Announcements:', error);
      }
    );
  }
  
  toggleExpand(announcement: any): void {
    announcement.expanded = !announcement.expanded;
  }


  // Airticket Requset


  allocation: any = '';
  request_date: any = '';
  departure_date: any = '';
  return_date: any = '';
  origin: any = '';
  destination: any = '';
  notes: any = '';


  allowed_in_probation:  boolean = false;



  Users:any []=[];

  Allocations:any[]=[];






  customFieldHeaders: { custom_field_id: number, custom_field_name: string }[] = [];


  use_common_workflow:  boolean = false;



  registerButtonClicked = false;


  custom_fieldsFam :any[] = [];


     branches:any []=[];

  loadDeparmentBranch(callback?: Function): void {
    
    const selectedSchema = this.authService.getSelectedSchema(); 
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.DepartmentServiceService.getDeptBranchList(selectedSchema).subscribe(
        (result: any) => {
          this.branches = result;
          console.log(' fetching Companies:');
            if (callback) callback();

        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
    }
 

              SentRequest(): void {
            this.registerButtonClicked = true;
            const companyData = {
              allocation: this.allocation,
            
              request_type:this.request_type,
              request_date:this.request_date,
              departure_date:this.departure_date,
              return_date:this.return_date,
              origin:this.origin,
              destination:this.destination,
              notes:this.notes,
              approved_by:this.approved_by,
              employee:this.selectedEmployeeId,
              // employee:this.employee,
              document_number:this.document_number,
              // branch:this.branch



              // Add other form field values to the companyData object
            };
          

        
            this.employeeService.registerAirTicketRequest(companyData).subscribe(
              (response) => {
                console.log('Registration successful', response);
                    alert('Request sent successfully');
                    window.location.reload();
         const selectedSchema = this.authService.getSelectedSchema();
     if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
               
        
              },
(error) => {
  console.error('Airticket request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`Airticket request failed!\n\n${errorMessage}`);
}
            );
          }


isAirticketFormOpen: boolean = false;

toggleAirticketForm(): void {
  this.isAirticketFormOpen = !this.isAirticketFormOpen;
  if (!this.isAirticketFormOpen) {
  }
}

    async deleteAirticketRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Airticket request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/payroll/api/airticket-request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Airticket request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting Airticket request:', error);
      alert('Failed to delete Airticket request. Please try again.');
    }
  );
}
    

 loadAllocations(callback?: Function): void {

  const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

  console.log('schemastore',selectedSchema )
  // Check if selectedSchema is available
  if (selectedSchema) {
    this.employeeService.getairticketAllocations(selectedSchema).subscribe(
      (result: any) => {
        this.Allocations = result;
        console.log(' fetching Loantypes:');
          if (callback) callback();

      },
      (error) => {
        console.error('Error fetching Companies:', error);
      }
    );
  }
  }

  // Document Request 

    DocType: any[] = [];
  
   LoadDocType(callback?: Function) {
     const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
  
    console.log('schemastore',selectedSchema )
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.leaveService.getDocRequestType(selectedSchema).subscribe(
        (data: any) => {
          this.DocType = data;
             if (callback) callback();
          console.log('DocType:', this.DocType);
        },
        (error: any) => {
          console.error('Error fetching DocType:', error);
        }
      );
    }
  }


      SetDocApprovaLevel(): void {
      this.registerButtonClicked = true;
      // if (!this.name || !this.code || !this.valid_to) {
      //   return;
      // }

  if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

    
      const formData = new FormData();
      formData.append('document_number', this.document_number?.toString() || '');
      formData.append('reason', this.reason);
      formData.append('branch', this.selectedBranchId.toString());
      formData.append('total', this.total);
      formData.append('remarks', this.remarks);
      formData.append('employee', this.selectedEmployeeId.toString());
      formData.append('request_type', this.request_type);
      formData.append('created_by', this.created_by);

     
  
      
    
    
      this.leaveService.CreateDocRequest(formData).subscribe(
        (response) => {
          console.log('Registration successful', response);
  
  
          alert('Document Request  has been Sent');
                 const selectedSchema = this.authService.getSelectedSchema();
          if (selectedSchema) {
      this.fetchDesignations(selectedSchema);
    }
  
          window.location.reload();
        },  
(error) => {
  console.error('Document request failed:', error);

  let errorMessage = 'Something went wrong.';

  if (error.error) {

    // 🔹 Case 1: Plain string error
    if (typeof error.error === 'string') {
      errorMessage = error.error;
    }

    // 🔹 Case 2: DRF validation errors (object)
    else if (typeof error.error === 'object') {

      const messages: string[] = [];

      Object.keys(error.error).forEach((field) => {
        const value = error.error[field];

        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(', ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });

      if (messages.length > 0) {
        errorMessage = messages.join('\n');
      }
    }

    // 🔹 Case 3: DRF "detail" message
    else if (error.error.detail) {
      errorMessage = error.error.detail;
    }
  }

  alert(`Document request failed!\n\n${errorMessage}`);
}
      );
    }

    async deleteDocumentRequest(requestId: number): Promise<void> {
  if (!(await zConfirm('Are you sure you want to delete this Document request?'))) {
    return;
  }

  const selectedSchema = this.authService.getSelectedSchema();
  const apiUrl = `${this.apiUrl}/employee/api/Doc-request/${requestId}/?schema=${selectedSchema}`;

  this.http.delete(apiUrl).subscribe(
    (response) => {
      alert('✅ Document request deleted successfully!');
      if (selectedSchema) {
        this.fetchDesignations(selectedSchema);
      }
    },
    (error) => {
      console.error('Error deleting Document request:', error);
      alert('Failed to delete Document request. Please try again.');
    }
  );
}


isDocumentFormOpen: boolean = false;

toggleDocumentForm(): void {
  this.isDocumentFormOpen = !this.isDocumentFormOpen;
  if (!this.isDocumentFormOpen) {
  }
}

get dashboardLeaveBalances() {
  return this.employeesec?.leave_balance
    ?.filter((item: any) => item.include_dashboard === true);
}


employeeSalary: any = {};
fixedSalaryComponents: any[] = [];

loadEmployeeSalary(empId: number): void {

  this.EmployeeService.getEmployeeSalary(empId).subscribe({

    next: (response: any) => {

      console.log('Employee Salary:', response);

      this.employeeSalary = response;

      this.fixedSalaryComponents = response.components?.filter(
        (item: any) => item.component_value_type === 'fixed'
      ) || [];

    },

    error: (error) => {
      console.error(error);
    }

  });

}

showSalaryRevisions = false;
isRevisionTableVisible = false;

salaryRevisions: any[] = [];

loadSalaryRevisions(employeeId: number): void {

  const today = new Date();

  const fromDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;

  const toDate = `${today.getFullYear()}-${String(
    new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  ).padStart(2, '0')}`;

  this.EmployeeService.getSalaryRevisions(employeeId, fromDate, toDate)
    .subscribe({

      next: (res: any[]) => {

        console.log('Salary Revisions', res);

        this.salaryRevisions = res;

        this.showSalaryRevisions =
          res.some(item => item.revisions?.length > 0);

      },

      error: err => {
        console.error(err);
      }

    });

}




// general request approvals ts code 

Approvals: any[] = []; // Assuming this array holds the list of expired documents

loadGeeralReqAprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.employeeService.getGenReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.Approvals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.Approvals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

selectedApproval: any = null;
isAddFieldsModalOpen: boolean = false;

selectedaprovaldetalis(approvalId: number): void {
const selectedSchema = this.authService.getSelectedSchema();

if (selectedSchema) {
const apiUrl = `${this.apiUrl}/employee/api/request-approvals/${approvalId}/?schema=${selectedSchema}`;

this.EmployeeService.getApprovalDetails(apiUrl).subscribe(
  (response: any) => {
    this.selectedApproval = response;
    this.isAddFieldsModalOpen = true; // Open the modal
    console.log('detalis',this.selectedApproval)
  },
  (error) => {
    console.error('Error fetching approval details:', error);
  }
);
}
}

// Function for handling approval rejection
rejectApproval(approvalId: number): void {
const selectedSchema = this.authService.getSelectedSchema();


   // Data to be sent in the request body (including the note)
   const approvalData = {
    note: this.note,          // The note entered by the user
    status: 'Rejected',       // Setting status to "Approved"
  };
if (selectedSchema) {
  const apiUrl = `${this.apiUrl}/employee/api/request-approvals/${approvalId}/reject/?schema=${selectedSchema}`;

  this.EmployeeService.rejectApprovalRequest(apiUrl, approvalData).subscribe(
    (response: any) => {
      console.log('Approval status changed to Rejected:', response);

      // Update the selected approval status in the local UI
      if (this.selectedApproval) {
        this.selectedApproval.status = 'Rejected';
      }

      // Optionally, update the main approvals list if needed
      const approvalIndex = this.Approvals.findIndex(approval => approval.id === approvalId);
      if (approvalIndex !== -1) {
        this.Approvals[approvalIndex].status = 'Rejected';
      }

      // Close the modal after successful approval
      this.isAddFieldsModalOpen = false;
    },
    (error) => {
      console.error('Error approving the approval request:', error);
    }
  );
}

}



// Function for handling approval status change to "Approved"
approveApproval(approvalId: number): void {
const selectedSchema = this.authService.getSelectedSchema();

if (selectedSchema) {
const apiUrl = `${this.apiUrl}/employee/api/request-approvals/${approvalId}/approve/?schema=${selectedSchema}`;


   // Data to be sent in the request body (including the note)
   const approvalData = {
    note: this.note,          // The note entered by the user
    status: 'Approved',       // Setting status to "Approved"
  };

  this.EmployeeService.approveApprovalRequest(apiUrl, approvalData).subscribe(
    (response: any) => {
    console.log('Approval status changed to Approved:', response);

    // Update the selected approval status in the local UI
    if (this.selectedApproval) {
      this.selectedApproval.status = 'Approved';
    }

    // Optionally, update the main approvals list if needed
    const approvalIndex = this.Approvals.findIndex(approval => approval.id === approvalId);
    if (approvalIndex !== -1) {
      this.Approvals[approvalIndex].status = 'Approved';
    }

    // Close the modal after successful approval
    this.isAddFieldsModalOpen = false;
  },
  (error) => {
    console.error('Error approving the approval request:', error);
  }
);
}
}


closemarketModal(){
this.isAddFieldsModalOpen=false;
}



// Resignation request approvals ts code 


ResApprovals: any[] = [];

loadResReqAprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getResiReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.ResApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.ResApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

 approveResApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/resign-approval/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.EmployeeService.approveApprovalRequestResignation(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);
        //  this.fetchingApprovals();
        // 1. Get current selection state
    const currentSchema = localStorage.getItem('selectedSchema');
    const currentBranchIds = JSON.parse(localStorage.getItem('selectedBranchIds') || '[]');

    // 2. Refresh the list using the new function
    if (currentSchema) {
      this.fetchEmployees(currentSchema, currentBranchIds);
    }
        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.ResApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.ResApprovals[approvalIndex].status = 'Approved';
        }

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}

fetchEmployees(schema: string, branchIds: number[]): void {
  this.isLoading = true;
  this.EmployeeService.getGeneralResignApprovalsMasterNew(schema, branchIds).subscribe({
    next: (data: any) => {
      // Filter active employees
      this.ResApprovals = data;
      console.log('approvals :', this.ResApprovals)


      this.isLoading = false;
    },
    error: (err) => {
      console.error('Fetch error:', err);
      this.isLoading = false;
    }
  });
}


confirmResRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/resign-approval/${approvalId}/reject/?schema=${selectedSchema}`;

    this.EmployeeService.rejectApprovalRequestResignation(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.ResApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.ResApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}


 selectedResiaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/resign-approval/${approvalId}/?schema=${selectedSchema}`;

    this.EmployeeService.getApprovalDetailsLeave(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}

  RejectionResons: any[] = [];

LoadLeaveRejectionReasons(selectedSchema: string) {
  this.leaveService.getLeaverejectionReasons(selectedSchema).subscribe(
    (data: any) => {
      this.RejectionResons = data;
    
      console.log('employee:', this.RejectionResons);
    },
    (error: any) => {
      console.error('Error fetching categories:', error);
    }
  );
}


// Function for handling approval rejection

showRejectionReason: boolean = false; 

confirmRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/resign-approval/${approvalId}/reject/?schema=${selectedSchema}`;

    this.EmployeeService.rejectApprovalRequestResignation(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.ResApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.ResApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}

// Leave Request Approvals Code

LeaveApprovals: any[] = [];

loadLeaveReqApprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getLeaveReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.LeaveApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.LeaveApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

 approveLeaveApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/leave-approvals/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.leaveService.approveApprovalRequestLeave(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LeaveApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LeaveApprovals[approvalIndex].status = 'Approved';
        }

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}

confirmLeaveRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/leave-approvals/${approvalId}/reject/?schema=${selectedSchema}`;

    this.leaveService.rejectApprovalRequestLeave(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LeaveApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LeaveApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}


 selectedLeaveaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/leave-approvals/${approvalId}/?schema=${selectedSchema}`;

    this.leaveService.getApprovalDetailsLeave(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}

// Advance salary request Approval Code

AdvSalApprovals: any[] = [];

loadAdvSalReqAprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getAdvSalReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.AdvSalApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.AdvSalApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

 approveAdvsalApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/approval-salaryrequest/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.EmployeeService.approveApprovalRequestadvSalary(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);
 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.EmployeeService.selectedSchema$,
  this.EmployeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchEmployees(schema, branchIds);  
    

  }
});        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.AdvSalApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.AdvSalApprovals[approvalIndex].status = 'Approved';
        }

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}

confirmAdvSalRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/approval-salaryrequest/${approvalId}/reject/?schema=${selectedSchema}`;

    this.EmployeeService.rejectApprovalRequestadvSalary(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.AdvSalApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.AdvSalApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}

LoadAdvsalRejectionReasons(selectedSchema: string) {
  this.leaveService.getLeaverejectionReasons(selectedSchema).subscribe(
    (data: any) => {
      this.RejectionResons = data;
    
      console.log('employee:', this.RejectionResons);
    },
    (error: any) => {
      console.error('Error fetching categories:', error);
    }
  );
}

 selectedAdvSalaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/approval-salaryrequest/${approvalId}/?schema=${selectedSchema}`;

    this.EmployeeService.getApprovalDetailsadvSalary(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}

// Loan request Approval Code

LoanApprovals: any[] = [];

loadLoanReqAprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getLoanReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.LoanApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.LoanApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

 approveLoanApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/loan-approval/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.EmployeeService.approveApprovalRequestLeave(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);
        //  this.fetchingApprovals();
        window.location.reload();
        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LoanApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LoanApprovals[approvalIndex].status = 'Approved';
        }

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}


 selectedloanaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/loan-approval/${approvalId}/?schema=${selectedSchema}`;

    this.EmployeeService.getApprovalDetailsLeave(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}

confirmLoanRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/payroll/api/loan-approval/${approvalId}/reject/?schema=${selectedSchema}`;

    this.EmployeeService.rejectApprovalRequestLeave(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);

        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LoanApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LoanApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}

// Asset request Approval Code

AssetApprovals: any[] = [];

loadAssetReqApprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getAssetReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.AssetApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.AssetApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}


 approveAssetApproval(approvalId: number): void {
    const selectedSchema = this.authService.getSelectedSchema();
  
    if (selectedSchema) {
      const apiUrl = `${this.apiUrl}/organisation/api/asset-request-approvals/${approvalId}/approve/?schema=${selectedSchema}`;
  
  
         // Data to be sent in the request body (including the note)
         const approvalData = {
          note: this.note,          // The note entered by the user
          status: 'Approved',       // Setting status to "Approved"
        };
  
        this.EmployeeService.approveApprovalRequestLeave(apiUrl, approvalData).subscribe(
          (response: any) => {
          console.log('Approval status changed to Approved:', response);
             // combineLatest waits for both Schema and Branches to have a value
        this.dataSubscription = combineLatest([
          this.EmployeeService.selectedSchema$,
          this.EmployeeService.selectedBranches$
        ]).subscribe(([schema, branchIds]) => {
          if (schema) {
            this.fetchEmployees(schema, branchIds);

          }
        });
          // Update the selected approval status in the local UI
          if (this.selectedApproval) {
            this.selectedApproval.status = 'Approved';
          }
  
          // Optionally, update the main approvals list if needed
          const approvalIndex = this.AssetApprovals.findIndex(approval => approval.id === approvalId);
          if (approvalIndex !== -1) {
            this.AssetApprovals[approvalIndex].status = 'Approved';
          }
  
          // Close the modal after successful approval
          this.isAddFieldsModalOpen = false;
        },
        (error) => {
          console.error('Error approving the approval request:', error);
        }
      );
    }
  }

 confirmAssetRejection(approvalId: number): void {
    const selectedSchema = this.authService.getSelectedSchema();
  
    // Data to be sent in the request body (including the note and rejection reason)
    const approvalData = {
      note: this.note, // The note entered by the user
      status: 'Rejected', // Setting status to "Rejected"
      rejection_reason: this.rejection_reason, // Adding the rejection reason
    };
  
    if (selectedSchema) {
      const apiUrl = `${this.apiUrl}/organisation/api/asset-request-approvals/${approvalId}/reject/?schema=${selectedSchema}`;
  
      this.EmployeeService.rejectApprovalRequestLeave(apiUrl, approvalData).subscribe(
        (response: any) => {
          console.log('Approval status changed to Rejected:', response);
  
          // Update the selected approval status in the local UI
          if (this.selectedApproval) {
            this.selectedApproval.status = 'Rejected';
          }
  
          // Optionally, update the main approvals list if needed
          const approvalIndex = this.AssetApprovals.findIndex(approval => approval.id === approvalId);
          if (approvalIndex !== -1) {
            this.AssetApprovals[approvalIndex].status = 'Rejected';
          }
  
          // Reset the rejection reason and close the modal
          this.rejection_reason = '';
          this.showRejectionReason = false;
          this.isAddFieldsModalOpen = false;
        },
        (error) => {
          console.error('Error rejecting the approval request:', error);
        }
      );
    }
  }

 selectedassetaprovaldetalis(approvalId: number): void {
    const selectedSchema = this.authService.getSelectedSchema();
  
    if (selectedSchema) {
      const apiUrl = `${this.apiUrl}/organisation/api/asset-request-approvals/${approvalId}/?schema=${selectedSchema}`;
  
      this.EmployeeService.getApprovalDetailsLeave(apiUrl).subscribe(
        (response: any) => {
          this.selectedApproval = response;
          this.isAddFieldsModalOpen = true; // Open the modal
          console.log('detalis',this.selectedApproval)
        },
        (error) => {
          console.error('Error fetching approval details:', error);
        }
      );
    }
  }

// Airticket request Approval Code


AirticketApprovals: any[] = [];

loadAirticketReqApprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getAirtickReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.AirticketApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.AirticketApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

     approveAirticketApproval(approvalId: number): void {
      const selectedSchema = this.authService.getSelectedSchema();
    
      if (selectedSchema) {
        const apiUrl = `${this.apiUrl}/payroll/api/airticket-approval/${approvalId}/approve/?schema=${selectedSchema}`;
    
    
           // Data to be sent in the request body (including the note)
           const approvalData = {
            note: this.note,          // The note entered by the user
            status: 'Approved',       // Setting status to "Approved"
          };
    
          this.EmployeeService.approveApprovalRequestLeave(apiUrl, approvalData).subscribe(
            (response: any) => {
            console.log('Approval status changed to Approved:', response);
          
 // combineLatest waits for both Schema and Branches to have a value
       this.dataSubscription = combineLatest([
        this.EmployeeService.selectedSchema$,
        this.EmployeeService.selectedBranches$
      ]).subscribe(([schema, branchIds]) => {
        if (schema) {
          this.fetchEmployees(schema, branchIds);  
          

        }
      });
            // Update the selected approval status in the local UI
            if (this.selectedApproval) {
              this.selectedApproval.status = 'Approved';
            }
    
            // Optionally, update the main approvals list if needed
            const approvalIndex = this.AirticketApprovals.findIndex(approval => approval.id === approvalId);
            if (approvalIndex !== -1) {
              this.AirticketApprovals[approvalIndex].status = 'Approved';
            }
    
            // Close the modal after successful approval
            this.isAddFieldsModalOpen = false;
          },
          (error) => {
            console.error('Error approving the approval request:', error);
          }
        );
      }
    }

        confirmAirtickRejection(approvalId: number): void {
      const selectedSchema = this.authService.getSelectedSchema();
    
      // Data to be sent in the request body (including the note and rejection reason)
      const approvalData = {
        note: this.note, // The note entered by the user
        status: 'Rejected', // Setting status to "Rejected"
        rejection_reason: this.rejection_reason, // Adding the rejection reason
      };
    
      if (selectedSchema) {
        const apiUrl = `${this.apiUrl}/payroll/api/airticket-approval/${approvalId}/reject/?schema=${selectedSchema}`;
    
        this.EmployeeService.rejectApprovalRequestLeave(apiUrl, approvalData).subscribe(
          (response: any) => {
            console.log('Approval status changed to Rejected:', response);
    
            // Update the selected approval status in the local UI
            if (this.selectedApproval) {
              this.selectedApproval.status = 'Rejected';
            }
    
            // Optionally, update the main approvals list if needed
            const approvalIndex = this.AirticketApprovals.findIndex(approval => approval.id === approvalId);
            if (approvalIndex !== -1) {
              this.AirticketApprovals[approvalIndex].status = 'Rejected';
            }
    
            // Reset the rejection reason and close the modal
            this.rejection_reason = '';
            this.showRejectionReason = false;
            this.isAddFieldsModalOpen = false;
          },
          (error) => {
            console.error('Error rejecting the approval request:', error);
          }
        );
      }
    }

      selectedAiraprovaldetalis(approvalId: number): void {
      const selectedSchema = this.authService.getSelectedSchema();
    
      if (selectedSchema) {
        const apiUrl = `${this.apiUrl}/payroll/api/airticket-approval/${approvalId}/?schema=${selectedSchema}`;
    
        this.EmployeeService.getApprovalDetailsLeave(apiUrl).subscribe(
          (response: any) => {
            this.selectedApproval = response;
            this.isAddFieldsModalOpen = true; // Open the modal
            console.log('detalis',this.selectedApproval)
          },
          (error) => {
            console.error('Error fetching approval details:', error);
          }
        );
      }
    }


// Document request Type code 


DocApprovals: any[] = [];

loadDocReqApprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getDocReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.DocApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.DocApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

approveDocApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/Doc-request-approval/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.leaveService.approveApprovalDocRequest(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);
        window.location.reload();
        
 


        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.DocApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.DocApprovals[approvalIndex].status = 'Approved';
        }

  

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}

confirmDocRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/Doc-request-approval/${approvalId}/reject/?schema=${selectedSchema}`;

    this.leaveService.rejectApprovalDocRequest(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);
        window.location.reload();


        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.DocApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.DocApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}

 selectedDocaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/employee/api/Doc-request-approval/${approvalId}/?schema=${selectedSchema}`;

    this.leaveService.getApprovalDetailsDocRequest(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}

// Late in Early out Request Approvals Code 

LinEoutApprovals: any[] = [];

loadLinEoutReqApprovals(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  
  if (!selectedSchema) {
    console.error('No schema found in authService');
    return;
  }

  this.CountryService.getLinEoutReqApprovals(selectedSchema).subscribe({
    next: (result: any) => {
      // Logic check: many APIs return data inside a 'results' or 'data' property
      this.LinEoutApprovals = Array.isArray(result) ? result : (result.data || []);
      console.log('Successfully loaded approvals:', this.LinEoutApprovals);
    },
    error: (error) => {
      console.error('API Error:', error);
    }
  });
}

approveLinEoutApproval(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/lateineralyout-approval/${approvalId}/approve/?schema=${selectedSchema}`;


       // Data to be sent in the request body (including the note)
       const approvalData = {
        note: this.note,          // The note entered by the user
        status: 'Approved',       // Setting status to "Approved"
      };

      this.CountryService.approveApprovalLinEoutRequest(apiUrl, approvalData).subscribe(
        (response: any) => {
        console.log('Approval status changed to Approved:', response);
        window.location.reload();
        
 


        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Approved';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LinEoutApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LinEoutApprovals[approvalIndex].status = 'Approved';
        }

  

        // Close the modal after successful approval
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error approving the approval request:', error);
      }
    );
  }
}

confirmLinEoutRejection(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // Data to be sent in the request body (including the note and rejection reason)
  const approvalData = {
    note: this.note, // The note entered by the user
    status: 'Rejected', // Setting status to "Rejected"
    rejection_reason: this.rejection_reason, // Adding the rejection reason
  };

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/lateineralyout-approval/${approvalId}/reject/?schema=${selectedSchema}`;

    this.CountryService.rejectApprovalLinEoutRequest(apiUrl, approvalData).subscribe(
      (response: any) => {
        console.log('Approval status changed to Rejected:', response);
        window.location.reload();


        // Update the selected approval status in the local UI
        if (this.selectedApproval) {
          this.selectedApproval.status = 'Rejected';
        }

        // Optionally, update the main approvals list if needed
        const approvalIndex = this.LinEoutApprovals.findIndex(approval => approval.id === approvalId);
        if (approvalIndex !== -1) {
          this.LinEoutApprovals[approvalIndex].status = 'Rejected';
        }

        // Reset the rejection reason and close the modal
        this.rejection_reason = '';
        this.showRejectionReason = false;
        this.isAddFieldsModalOpen = false;
      },
      (error) => {
        console.error('Error rejecting the approval request:', error);
      }
    );
  }
}

 selectedlateinEarlyoutaprovaldetalis(approvalId: number): void {
  const selectedSchema = this.authService.getSelectedSchema();

  if (selectedSchema) {
    const apiUrl = `${this.apiUrl}/calendars/api/lateineralyout-approval/${approvalId}/?schema=${selectedSchema}`;

    this.CountryService.getApprovalDetailsLinEoutRequest(apiUrl).subscribe(
      (response: any) => {
        this.selectedApproval = response;
        this.isAddFieldsModalOpen = true; // Open the modal
        console.log('detalis',this.selectedApproval)
      },
      (error) => {
        console.error('Error fetching approval details:', error);
      }
    );
  }
}


// Timesheet Type code 

 date: any = '';
 time_spent: any = '';
 description: any = '';
 project: any = '';
 task: any = '';
 Projects:any []=[];
 Timesheets:any []=[];
 Tasks:any []=[];
 Stages:any []=[];


   CreateProject(): void {
       this.registerButtonClicked = true;

 if (!this.selectedEmployeeId  || !this.selectedBranchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

          
          
            const formData = new FormData();
          
            formData.append('date', this.date);
            formData.append('status', this.status);
            formData.append('time_spent', this.time_spent);
            formData.append('description', this.description);
            formData.append('project', this.project);
            formData.append('task', this.task);
            formData.append('employee', this.selectedEmployeeId.toString());

        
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

          isTimeSheeetFormOpen: boolean = false;

toggleTimeSheetForm(): void {
  this.isTimeSheeetFormOpen = !this.isTimeSheeetFormOpen;
  if (!this.isTimeSheeetFormOpen) {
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





            fetchTimeEmployees(schema: string, branchIds: number[]): void {
              this.isLoading = true;
              this.employeeService.getProjectTimesheetNew(schema, branchIds).subscribe({
                next: (data: any) => {
                  // Filter active employees
                  this.Timesheets = data;
          
                  this.isLoading = false;
                },
                error: (err) => {
                  console.error('Fetch error:', err);
                  this.isLoading = false;
                }
              });
            }


// Face punching section 

            punchMode: 'face' | 'barcode' = 'face';
            capturedImage: string | null = null;
            currentLat: number | null = null;
            currentLng: number | null = null;
           
            cameraStream: MediaStream | null = null;

            isScannerActive: boolean = false;
  isCooldown: boolean = false;
  

  cooldownTimer: any = null;
  cooldownCountdown: number = 5; // Seconds pause between auto scans

            // 🌟 Automated Workflow Additions
  autoCaptureTimer: any;
  nextPunchAction: 'CHECK-IN' | 'CHECK-OUT' = 'CHECK-IN'; // Dynamic alternating toggle state
            
// CRITICAL: Initialize camera after view is ready
ngAfterViewInit() {
  this.initCamera();
  this.getLocationfacePunch();
}



/**
   * Evaluates historical records to determine if the next status should alternate
   */
determineNextAlternatingPunchAction() {
  const schema = localStorage.getItem('selectedSchema') || '';
  const todayStr = zLocalIso();
  
  // Call existing attendance layout service to check if employee checked in today
  this.employeeService.getAttendanceCalendarAllemployee(schema, 1, todayStr, todayStr).subscribe({
    next: (res: any) => {
      let hasCheckedInToday = false;
      
      if (res && res.employees) {
        const empRecord = res.employees.find((e: any) => e.employee_id === this.selectedEmployeeId);
        if (empRecord && empRecord.calendar && empRecord.calendar.length > 0) {
          // If status exists and isn't absent, they have checked in already
          const status = empRecord.calendar[0].status;
          if (status && status !== 'Absent') {
            hasCheckedInToday = true;
          }
        }
      }
      
      // 🔄 Alternating Rule: If already checked in today, alternate next action to Check-Out
      this.nextPunchAction = hasCheckedInToday ? 'CHECK-OUT' : 'CHECK-IN';
      console.log(`Determined alternating flow state: Next action is ${this.nextPunchAction}`);
    },
    error: () => {
      // Fallback default state configuration rules
      this.nextPunchAction = 'CHECK-IN';
    }
  });
}

// 2. Add a null check in initCamera
initCamera() {
  if (!this.videoElement) {
    console.error("Video element not found in DOM yet.");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Camera access is only available over HTTPS or localhost.");
    return;
  }

  const constraints = {
    video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }
  };

  navigator.mediaDevices.getUserMedia(constraints)
    .then(stream => {
      this.cameraStream = stream;
      const video = this.videoElement.nativeElement;
      video.srcObject = stream;
      video.onloadedmetadata = () => {
        video.play();
        // 🚀 START AUTOMATED COUNTDOWN: Wait 2.5 seconds for face stabilization, then auto-punch
        this.startAutoCaptureCountdown();
      };
    })
    .catch(err => {
      console.error("Camera access denied:", err);
    });
}




startAutoCaptureCountdown() {
  this.clearAllTimers();

  // Do not initiate capture if system is processing, in cooldown, or missing valid state
  if (this.isPunching || this.isCooldown || this.capturedImage) return;

  this.autoCaptureTimer = setTimeout(() => {
    if (!this.capturedImage && !this.isPunching && !this.isCooldown) {
      console.log("Triggering automated secure snapshot capture...");
      this.executeAutoCaptureAndPunch();
    }
  }, 2500); // 2.5-second face positioning delay
}

executeAutoCaptureAndPunch() {
  if (!this.videoElement || !this.videoElement.nativeElement) return;

  const video = this.videoElement.nativeElement;
  
  // Ensure video stream is actively playing before capturing
  if (video.paused || video.ended || video.readyState < 2) {
    this.startAutoCaptureCountdown();
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(video, 0, 0);

  this.capturedImage = canvas.toDataURL('image/jpeg');
  this.isScannerActive = false;

  this.processAttendancePunch();
}

async processAttendancePunch(): Promise<void> {
  if (!this.selectedEmployeeId) {
    console.warn("Employee not selected. Retrying scan...");
    this.retakePhoto();
    return;
  }

  if (!this.capturedImage || !this.currentLat || !this.currentLng) {
    console.warn("Missing GPS location or captured frame. Resetting scan...");
    this.retakePhoto();
    return;
  }

  this.isPunching = true;

  try {
    const blob = this.base64ToBlob(this.capturedImage, 'image/jpeg');
    const formData = new FormData();

    formData.append('employee', this.selectedEmployeeId.toString());
    formData.append('face_photo', blob, 'face.jpg');
    formData.append('attendance_image', blob, 'attendance.jpg');
    formData.append('latitude', this.currentLat.toString());
    formData.append('longitude', this.currentLng.toString());
    formData.append('location', this.currentLocationName || '');

    this.employeeService.registerEmployeeAttendancePunch(formData).subscribe({
      next: (res: any) => {
        
        alert(res.message || "Attendance recorded successfully.");
        if (res.next_action) {
          this.nextPunchAction = res.next_action;
        }
        this.isPunching = false;
        // Trigger standard cooldown sequence
        // this.startCooldownPeriod();
      },
      error: (err: any) => {
        console.error(this.getErrorMessage(err, 'attendance'));
        this.isPunching = false;
        alert(this.getErrorMessage(err, 'attendance'));

        this.retakePhoto();
      }
    });
  } catch (e) {
    this.isPunching = false;
    this.retakePhoto();
  }
}



/* Enforces a cooldown delay before taking the next face punch.
   * Prevents rapid duplicate punches while keeping camera feed continuous.
   */
  startCooldownPeriod() {
    this.isCooldown = true;
    this.cooldownCountdown = 5; // 5-second default break

    const countdownInterval = setInterval(() => {
      this.cooldownCountdown--;
      if (this.cooldownCountdown <= 0) {
        clearInterval(countdownInterval);
        this.resetScannerAfterCooldown();
      }
    }, 1000);
  }

  resetScannerAfterCooldown() {
    this.isCooldown = false;
    this.capturedImage = null;
    this.isPunching = false;
    
    if (this.cameraStream && this.cameraStream.active) {
      this.isScannerActive = true;
      this.startAutoCaptureCountdown();
    } else {
      this.initCamera();
    }
  }

  resetScannerImmediately() {
    this.clearAllTimers();
    this.resetScannerAfterCooldown();
  }

  retakePhoto() {
    this.clearAllTimers();
    this.capturedImage = null;
    this.isPunching = false;
    this.isCooldown = false;
    
    if (!this.cameraStream || !this.cameraStream.active) {
      this.initCamera();
    } else {
      this.isScannerActive = true;
      this.startAutoCaptureCountdown();
    }
  }

  private clearAllTimers() {
    if (this.autoCaptureTimer) {
      clearTimeout(this.autoCaptureTimer);
      this.autoCaptureTimer = null;
    }
    if (this.cooldownTimer) {
      clearTimeout(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  stopCamera() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
    this.clearAllTimers();
  }

capturePhoto() {
  const video = this.videoElement.nativeElement;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx?.drawImage(video, 0, 0);
  this.capturedImage = canvas.toDataURL('image/jpeg');
  this.stopCamera();
}


// 1. Helper to convert Base64 to a Blob (File)
private base64ToBlob(base64: string, type: string) {
  const byteString = atob(base64.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: type });
}

isPunching:boolean=false;

isPunchings:boolean=false;




resetWorkflowAfterDelay() {
  setTimeout(() => {
    this.capturedImage = null;
    this.isPunching = false;
    this.isPunchings = false;
    this.initCamera();
  }, 4000);
}


private getErrorMessage(err: any, type: string): string {
  if (err.error) {
    if (typeof err.error === 'string') return err.error;
    return err.error.message || err.error.error || err.error.detail || `Failed to ${type}`;
  }
  return `Failed to ${type}`;
}




// Stop camera when leaving page to prevent "Camera in use" errors
ngOnDestroy() {
  if (this.cameraStream) {
    this.cameraStream.getTracks().forEach(track => track.stop());
  }

  this.stopCamera();
  this.stopBarcodeScanner();
}

currentLocationName: string = "Fetching address...";
getLocationfacePunch() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      this.currentLat = pos.coords.latitude;
      this.currentLng = pos.coords.longitude;

      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${this.currentLat}&lon=${this.currentLng}`
        );
        const data = await response.json();
        this.currentLocationName = data.display_name;
      } catch (error) {
        this.currentLocationName = "Address not found";
      }
    }, () => {
      this.currentLocationName = "Location permission denied";
    });
  }
}

switchMode(mode: 'face' | 'barcode') {
  this.punchMode = mode;
  this.capturedImage = null;

  if (mode === 'face') {
    this.stopBarcodeScanner();
    setTimeout(() => this.initCamera(), 200);
  } else {
    this.stopCamera();

    setTimeout(() => {
      this.startBarcodeScanner();
    }, 300);
  }
}

codeReader = new BrowserMultiFormatReader();

scanTimeout: any;
isScanSuccess: boolean = false;
scanStatus: string = "Initializing scanner...";


startBarcodeScanner() {

  console.log("🚀 ZXing scanner starting...");

  this.scanStatus = "📡 Scanning...";
  this.isScanSuccess = false;

  // ⏳ Timeout (10 sec)
  this.scanTimeout = setTimeout(() => {
    if (!this.isScanSuccess) {
      this.scanStatus = "❌ No barcode detected. Try again.";

      this.stopBarcodeScanner();

      console.warn("No barcode detected within time");
    }
  }, 10000);

  this.codeReader.decodeFromVideoDevice(
    undefined,
    'barcode-reader',
    (result, err) => {

      if (result) {
        this.isScanSuccess = true;
        clearTimeout(this.scanTimeout);

        let barcode = result.getText();

        console.log("✅ SCANNED RAW:", barcode);

        // 🔥 Clean barcode
        barcode = barcode.trim().toUpperCase().replace(/\*/g, '');

        console.log("✅ CLEANED:", barcode);

        this.scanStatus = "✅ Barcode detected";

        this.stopBarcodeScanner();

        // 🎯 API CALL
        this.handleBarcodeCheckIn(barcode);
      }

      // Ignore normal scan noise
      if (err && err.name !== 'NotFoundException') {
        console.error("Scanner Error:", err);
      }
    }
  );
}


restartScanner() {
  this.stopBarcodeScanner();

  setTimeout(() => {
    this.startBarcodeScanner();
  }, 300);
}


stopBarcodeScanner() {
  // try {
  //   this.codeReader.reset();
  // } catch (e) {}

  // if (this.scanTimeout) {
  //   clearTimeout(this.scanTimeout);
  // }
}


handleBarcodeCheckIn(barcode: string) {

  if (!barcode) {
    alert("Invalid barcode");
    return;
  }

  const formData = new FormData();
  formData.append('barcode', barcode);

  // Optional location
  formData.append('check_in_lat', this.currentLat?.toString() || '');
  formData.append('check_in_lng', this.currentLng?.toString() || '');
  formData.append('check_in_location', this.currentLocationName || '');

  this.employeeService.registerEmployeeAttendenceCheckInNew(formData)
    .subscribe({
      next: () => {
        this.scanStatus = "✅ Check-in successful";

        alert("✅ Barcode Check-In Successful");

        // restart scanner after success
        setTimeout(() => this.startBarcodeScanner(), 1500);
      },
      error: (err) => {
        this.scanStatus = "❌ Invalid barcode";

        alert(err.error?.detail || "Invalid barcode");

        // restart scanner
        setTimeout(() => this.startBarcodeScanner(), 1500);
      }
    });
}
onBarcodeManual(event: any) {
  const barcode = event.target.value;
  this.handleBarcodeCheckIn(barcode);
}


// Punching Details

filterAttendance(): void {
  const selectedSchema = this.authService.getSelectedSchema();

  // ✅ AUTO EMPLOYEE (instead of this.employee)
  const employeeId = this.selectedEmployeeId;
  const branchId = this.selectedBranchId;

  // ✅ VALIDATIONS
  if (!this.startDate || !this.endDate) {
    alert('Please select both dates');
    return;
  }

  if (!employeeId || !branchId) {
    alert('Please ensure Employee is loaded.');
    return;
  }

  console.log('Employee:', employeeId);
  console.log('Branch:', branchId);

  this.http.get<any[]>(
    `${this.apiUrl}/employee/api/Employee/${employeeId}/attendance/?schema=${selectedSchema}`
  ).subscribe({
    next: (res: any[]) => {
      console.log('Full API data:', res);

      // ✅ FILTER BY DATE
      this.attendanceList = res.filter((item: any) =>
        item.date >= this.startDate && item.date <= this.endDate
      );

      console.log('Filtered:', this.attendanceList);
    },
    error: (err: any) => {
      console.error(err);
    }
  });
}

// The automated data loading query pipeline hook
filterAttendanceChart(): void {
  const selectedSchema = this.authService.getSelectedSchema();
  const employeeId = this.selectedEmployeeId;

  if (!employeeId) {
    console.log('Waiting for employee initialization profiles...');
    return;
  }

  // 🕒 Instantly fetch current live system date values 
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = ('0' + (now.getMonth() + 1)).slice(-2); // Formats cleanly to "MM" string

  // Calculate start and end date boundaries for the active real-time month context
  const startDate = `${currentYear}-${currentMonth}-01`;
  const lastDay = new Date(currentYear, now.getMonth() + 1, 0).getDate();
  const endDate = `${currentYear}-${currentMonth}-${('0' + lastDay).slice(-2)}`;

  const url = `${this.apiUrl}/calendars/api/attendance-calendar/calendar_view/?employee_id=${employeeId}&start_date=${startDate}&end_date=${endDate}&schema=${selectedSchema}`;

  this.http.get<any>(url).subscribe({
    next: (res) => {
      if (res && res.calendar) {
        this.processChartData(res.calendar);
      }
    },
    error: (err) => {
      console.error('Error fetching live monthly metric insights:', err);
    }
  });
}

processChartData(calendarData: any[]): void {
  const counts: { [key: string]: number } = {
    'Present': 0,
    'Absent': 0,
    'Leave': 0
  };

  calendarData.forEach(day => {
    const status = day.display_status || day.status;
    if (status.includes('Present')) counts['Present']++;
    else if (status.includes('Leave')) counts['Leave']++;
    else counts['Absent']++;
  });

  this.renderAttendancePieChart(counts['Present'], counts['Absent'], counts['Leave']);
}

renderAttendancePieChart(present: number, absent: number, leave: number): void {
  if (this.attendanceChart) {
    this.attendanceChart.destroy();
  }

  const ctx = this.attendanceChartCanvas.nativeElement.getContext('2d');
  this.attendanceChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Present', 'Absent', 'On Leave'],
      datasets: [{
        data: [present, absent, leave],
        // 🌟 Updated to elegant slate / muted corporate shades
        backgroundColor: [
          '#508D76', // Muted Slate Green (Present)
          '#B85C5C', // Soft Slate Terracotta/Red (Absent)
          '#D4A359'  // Muted Ochre / Slate Gold (Leave)
        ],
        borderColor: [
          '#3B6E5A', // Darker slate border contrast accents
          '#964343',
          '#B0823E'
        ],
        borderWidth: 1,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 15,
            padding: 20,
            font: {
              family: "'Segoe UI', 'Roboto', sans-serif",
              size: 13
            }
          }
        }
      }
    }
  });
}


getFinalStatus(leavereq: any): string {

  if (!leavereq.approvals?.length) {
    return 'Pending';
  }

  const rejected = leavereq.approvals.find(
    (a: any) => a.status === 'Rejected'
  );

  if (rejected) {
    return 'Rejected';
  }

  const pending = leavereq.approvals.find(
    (a: any) => a.status === 'Pending'
  );

  if (pending) {
    return 'Pending';
  }

  return 'Approved';
}


expandedApprovalIndex: number | null = null;

toggleApprovalExpand(index: number): void {

  if (this.expandedApprovalIndex === index) {

    this.expandedApprovalIndex = null;

  } else {

    this.expandedApprovalIndex = index;

  }

}


// change ess passwprd section 
isSettingsOpen = false;
isPasswordModalOpen = false;

oldPassword = '';
newPassword = '';
confirmPassword = '';

toggleSettingsMenu(): void {

  this.isSettingsOpen =
    !this.isSettingsOpen;

}

openPasswordModal(): void {

  this.isSettingsOpen = false;

  this.isPasswordModalOpen = true;

}

closePasswordModal(): void {

  this.isPasswordModalOpen = false;

  this.oldPassword = '';
  this.newPassword = '';
  this.confirmPassword = '';

}




changePassword(): void {

  if (
    !this.oldPassword ||
    !this.newPassword ||
    !this.confirmPassword
  ) {

    alert('Please fill all fields');
    return;

  }

  if (
    this.newPassword !==
    this.confirmPassword
  ) {

    alert(
      'New password and Confirm password must match'
    );

    return;

  }

  const payload = {

    old_password:
      this.oldPassword,

    new_password:
      this.newPassword

  };

  this.employeeService
    .changePassword(payload)
    .subscribe({

      next: (response) => {

        alert(
          'Password changed successfully'
        );

        this.closePasswordModal();

      },

      error: (error) => {

        let errorMessage =
          'Failed to change password';

        if (
          error.error &&
          typeof error.error === 'object'
        ) {

          errorMessage = Object.values(
            error.error
          )
            .flat()
            .join('\n');

        }

        alert(errorMessage);

      }

    });

}

isSidebarOpen = false;

toggleSidebar() {
  this.isSidebarOpen = !this.isSidebarOpen;
}

closeSidebar() {
  this.isSidebarOpen = false;
}


}
  


