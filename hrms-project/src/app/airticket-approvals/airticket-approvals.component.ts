import { inject as atInject } from '@angular/core';   // v1.62.0 air ticket
import { Router as AtRouter, ActivatedRoute as AtRoute } from '@angular/router';
import { AtUiService } from '../air-ticket-ui/at-ui.service';
import { Component, ViewChild, ElementRef } from '@angular/core';
import { AuthenticationService } from '../login/authentication.service';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { EmployeeService } from '../employee-master/employee.service';
import { SessionService } from '../login/session.service';
import { LeaveService } from '../leave-master/leave.service';
import { environment } from '../../environments/environment';
import { DesignationService } from '../designation-master/designation.service';
import {combineLatest, Subscription } from 'rxjs';
import { UserMasterService } from '../user-master/user-master.service';
import { openZReview } from '../shared-ui/z-review.component';   // v1.62.10 (item 167)

@Component({
  selector: 'app-airticket-approvals',
  templateUrl: './airticket-approvals.component.html',
  styleUrls: ['./airticket-approvals.component.css', '../air-ticket-ui/at.css']   // v1.62.0 air ticket
})

export class AirticketApprovalsComponent {
  // v1.62.0 air ticket: what waits for me (or what I decided) from /payroll-plus/api/air-tickets/approvals/; Review opens this screen's own window
  at = atInject(AtUiService);
  atRows: any[] = [];
  atBox: 'waiting' | 'decided' = 'waiting';
  atWaiting = 0;
  atLoading = true;
  atMsg = '';
  /** an approver without the view right still sees what waits for them (the server returns only their own steps) */
  atCanSee = false;
  async atLoad(): Promise<void> {
    try { const r: any = await this.at.get('approvals', { box: this.atBox }); this.atRows = r.rows || []; this.atWaiting = r.waiting || 0; this.atMsg = ''; this.atCanSee = true; }
    catch (e) { this.atMsg = this.at.err(e, this.at.t('The approvals could not be loaded.')); }
    this.atLoading = false;
  }
  atSwitch(box: 'waiting' | 'decided'): void { this.atBox = box; this.atLoading = true; this.atRows = []; this.atLoad(); }
  atToggleDelegation(id: number): void {
    const apr = (this.filteredApprovals || []).find((x: any) => x.id === id);
    if (apr) { apr.showDelegation = !apr.showDelegation; }
  }

  
  
  private dataSubscription?: Subscription;
    
      @ViewChild('bottomOfPage') bottomOfPage!: ElementRef;
    
    
      private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local
    
      
      schemas: string[] = []; // Array to store schema names
    
      userId: number | null | undefined;
      userDetails: any;
      userDetailss: any;
      username: any;
      selectedSchema: string | null = null;
      isLoading: boolean = false;
    
    
      Approvals: any[] = []; // Assuming this array holds the list of expired documents
    
      RejectionResons: any[] = []; // Assuming this array holds the list of expired documents
    
    
      hasAddPermission: boolean = false;
      // hasDeletePermission: boolean = false;
      hasViewPermission: boolean =false;
      // hasEditPermission: boolean = false;
    
      Employees: any[] = [];
    
      
      constructor(private authService: AuthenticationService,
        private router: Router,
       private EmployeeService: EmployeeService,
       private route: ActivatedRoute,
       private sessionService: SessionService,
       private leaveService: LeaveService,
       private userService: UserMasterService,
       private DesignationService: DesignationService,
    
       ) { }
    
    
       ngOnInit(): void {
    
       
    
  
 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.EmployeeService.selectedSchema$,
  this.EmployeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchEmployees(schema, branchIds);  
    

  }
});

    // Listen for sidebar changes so the dropdown updates instantly
    this.EmployeeService.selectedBranches$.subscribe(ids => {
      this.loadApprovalLevelAir();
    });
            this.selectedSchema = this.sessionService.getSelectedSchema();
    
        // this.hideButton = this.EmployeeService.getHideButton();
    
        this.router.events.subscribe(event => {
          if (event instanceof NavigationEnd) {
            // Perform any actions on navigation end if needed
          }
        });

        this.loadUsers();
    
        const selectedSchema = this.authService.getSelectedSchema();
        const selectedSchemaId = this.authService.getSelectedSchemaId();
    
        if (selectedSchema) {
    
    
          this.LoadLeaveRejectionReasons(selectedSchema);
    
    
          this.LoadEmployee(selectedSchema);
    
    
    
        
        
        }
        
    
        if (selectedSchema && selectedSchemaId) {
            this.selectedSchema = selectedSchema;
            console.log('Selected schema from localStorage:', selectedSchema);
            console.log('Selected schema ID from localStorage:', selectedSchemaId);
          
        } else {
            console.error("No schema selected.");
        }
    
        this.userId = this.sessionService.getUserId();
        if (this.userId !== null) {
          this.authService.getUserData(this.userId).subscribe(
            async (userData: any) => {
              this.userDetails = userData; // Store user details in userDetails property
              this.username = this.userDetails.username;
        
        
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
                // this.hasDeletePermission = true;
                // this.hasEditPermission = true;
            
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
                        // this.hasDeletePermission = true;
                        // this.hasEditPermission = true;
                        
                      } else if (firstItem.groups && Array.isArray(firstItem.groups) && firstItem.groups.length > 0) {
                        const groupPermissions = firstItem.groups.flatMap((group: any) => group.permissions);
                        console.log('Group Permissions:', groupPermissions);
        
                       
                        this.hasAddPermission = this.checkGroupPermission('add_airticketapproval', groupPermissions);
                        console.log('Has add permission:', this.hasAddPermission);
                        
                      //   this.hasEditPermission = this.checkGroupPermission('change_loanapproval', groupPermissions);
                      //   console.log('Has edit permission:', this.hasEditPermission);
          
                      //  this.hasDeletePermission = this.checkGroupPermission('delete_loanapproval', groupPermissions);
                      //  console.log('Has delete permission:', this.hasDeletePermission);
          
        
                        this.hasViewPermission = this.checkGroupPermission('view_airticketapproval', groupPermissions);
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

 // combineLatest waits for both Schema and Branches to have a value
 this.dataSubscription = combineLatest([
  this.EmployeeService.selectedSchema$,
  this.EmployeeService.selectedBranches$
]).subscribe(([schema, branchIds]) => {
  if (schema) {
    this.fetchEmployees(schema, branchIds);  
    

  }
});    
    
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
    
  
      
      checkGroupPermission(codeName: string, groupPermissions: any[]): boolean {
      return groupPermissions.some(permission => permission.codename === codeName);
      }
      
    
    
    // Modified fetchingApprovals to accept userId
    
    // fetchingApprovals(): void {
    //   const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema
    
    //   console.log('schemastore', selectedSchema);
      
    //   // Check if selectedSchema and userId are available
    //   if (selectedSchema && this.userId) {
    //       this.EmployeeService.getApprovalslistAirticket(selectedSchema, this.userId).subscribe(
    //           (result: any) => {
    //               this.Approvals = result;
    //               console.log('approvals', this.Approvals)
    //           },
    //           (error) => {
    //               console.error('Error fetching approvals:', error);
    //           }
    //       );
    //   }
    
      
    // }



  fetchEmployees(schema: string, branchIds: number[]): void {
    this.atLoad();   // v1.62.0 air ticket (also after approve / reject)
    this.isLoading = true;
    this.EmployeeService.getApprovalslistAirticketNew(schema, branchIds).subscribe({
      next: (data: any) => {
        // Assign the original data to allApprovals
        this.allApprovals = data;
        // Initialize filteredApprovals by applying current filters
        this.applyFilters();
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Fetch error:', err);
        this.isLoading = false;
      }
    });
  }

    
    
    LoadEmployee(selectedSchema: string) {
      this.leaveService.getEmployee(selectedSchema, true).subscribe(
        (data: any) => {
          this.Employees = data;
    
          console.log('employee:', this.Employees);
        },
        (error: any) => {
          console.error('Error fetching categories:', error);
        }
      );
    }

  loadUsers(): void {
    const selectedSchema = this.authService.getSelectedSchema();

    if (selectedSchema) {
      this.userService.getApprover(selectedSchema).subscribe(
        (result: any) => {
          this.Users = result;
        }
      );
    }
  }

    loadApprovalLevelAir(): void {

    const selectedSchema = this.authService.getSelectedSchema(); // Assuming you have a method to get the selected schema

    console.log('schemastore', selectedSchema)
    // Check if selectedSchema is available
    if (selectedSchema) {
      this.leaveService.getAllairRequest(selectedSchema).subscribe(
        (result: any) => {
          this.Airreq = result;
          console.log(' fetching Companies:');

        },
        (error) => {
          console.error('Error fetching Companies:', error);
        }
      );
    }
  }
    
    
    
    selectedApproval: any = null;
    isAddFieldsModalOpen: boolean = false;
    note: string = '';  // To hold the note entered by the user
    
    
     // Fetching approval details when an item is clicked
  // v1.62.10 (item 167): one shared review window (approve / reject with reason / delegate) instead of the old review and delegation pop-ups
  async zReview(approvalId: number): Promise<void> {
    const r = this.atRows.find((x: any) => x.approval_id === approvalId);
    const T = (x: string, a?: any[]) => this.at.t(x, a);
    const res = await openZReview({
      title: T('Air ticket request {0}', [r?.number || '']), base: '/payroll/api/airticket-approval/', approvalId, kind: 'airticket',   // v1.62.11 (item 95)
      facts: r ? [
        { label: 'Employee', value: r.code ? `${r.employee} (${r.code})` : r.employee }, { label: 'Branch', value: r.branch },
        { label: 'Ticket or cash', value: this.at.requestType(r.type) }, { label: 'Route', value: this.at.route(r) },
        { label: 'Travel dates', value: r.departure ? (r.return ? `${this.at.dmy(r.departure)} – ${this.at.dmy(r.return)}` : this.at.dmy(r.departure)) : '' },
        { label: 'Amount', value: this.at.money(r.amount) }, { label: 'Requested on', value: this.at.dmy(r.request_date) },
        { label: 'Level', value: T('Level {0} of {1}', [r.level, r.progress?.total || r.level]) }] : [],
    });
    if (!res) { return; }
    await this.atLoad();
    const sch = this.authService.getSelectedSchema();
    if (sch) { this.fetchEmployees(sch, JSON.parse(localStorage.getItem('selectedBranchIds') || '[]')); }
  }
     selectedaprovaldetalis(approvalId: number): void {
      this.zReview(approvalId); return;   // v1.62.10 (item 167)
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
      
    
    
    scrollToBottom(): void {
      this.bottomOfPage.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
      
    
    
    
     
     // Function for handling approval status change to "Approved"
     approveApproval(approvalId: number): void {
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
    
    rejection_reason: string = ''; // New property for rejection reason
    showRejectionReason: boolean = false; // Controls whether the rejection reason input is shown
    
    // Function for handling approval rejection
    rejectApproval(approvalId: number): void {
      this.showRejectionReason = true; // Show the rejection reason input when "Reject" is clicked
    }
    
    confirmRejection(approvalId: number): void {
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
            const approvalIndex = this.Approvals.findIndex(approval => approval.id === approvalId);
            if (approvalIndex !== -1) {
              this.Approvals[approvalIndex].status = 'Rejected';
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
    
    
    
    
    
    
    selectedEmployeeId: string = '';
    leaveHistory: any[] = [];
    
    
    getLeaveHistory(): void {
      if (!this.selectedEmployeeId || !this.selectedSchema) {
        console.warn('Employee or schema not selected.');
        return;
      }
    
      this.leaveService.getLeaveRequestHistory(this.selectedEmployeeId, this.selectedSchema).subscribe(
        (data: any) => {
          this.leaveHistory = data;
          console.log('Leave History:', this.leaveHistory);
        },
        (error: any) => {
          console.error('Error fetching leave history:', error);
        }
      );
    }
    
    
    

  /////////////////////////////////// Deligation Model //////////////////////////////////
  
  delegationData: any = null;
  isDelegationModalOpen: boolean = false;

  deligators: any[] = [];
  delegateTos: any[] = [];
  requests: any[] = [];
  Airreq: any[] = [];

  Users: any[] = [];

    delegationForm: any = {

    reason: '',
    deligator: null,
    deligate_to: null,
    request: null,
    created_by: null
  };

  isResponseModalOpen = false;

delegationResponse = '';

selectedDelegationId: number | null = null;
  
    openResponseModal(delegation: any): void {
  
    console.log('Delegation', delegation);
  
    this.selectedDelegationId = delegation.id;
    this.delegationResponse = '';
  
    this.isResponseModalOpen = true;
  }
  
  closeResponseModal(): void {
    this.isResponseModalOpen = false;
  }
  
  // sendDelegationResponse(): void {
  
  //   if (!this.selectedDelegationId) {
  //     return;
  //   }
  
  //   const selectedSchema = this.authService.getSelectedSchema();
  
  //   if (!selectedSchema) {
  //     return;
  //   }
  
  //   const apiUrl =
  //     `${this.apiUrl}/employee/api/delegations/${this.selectedDelegationId}/send_response/?schema=${selectedSchema}`;
  
  //   const payload = {
  //     response: this.delegationResponse
  //   };
  
  //       this.isLoading = true;
  
  //   this.EmployeeService.sendDelegationResponse(apiUrl, payload)
  //     .subscribe({
  //       next: (res: any) => {
  //               this.isLoading = false;
  
  //         console.log('Response Sent', res);
  
  //         alert('Response sent successfully');
  
  //         this.closeResponseModal();
  
  //         window.location.reload();
  //       },
  //       error: (err) => {
  //           this.isLoading = false;
  //         console.error(err);
  //       }
  //     });
  // }
  
  sendDelegationResponseInline(apr: any): void {
  
    const selectedSchema = this.authService.getSelectedSchema();
  
    if (!selectedSchema) {
      return;
    }
  
    if (!apr.responseText || !apr.responseText.trim()) {
      alert("Please enter a response");
      return;
    }
  
    const apiUrl =
      `${this.apiUrl}/payroll/api/airticket-approval/${apr.id}/send_response/?schema=${selectedSchema}`;
  
    const payload = {
      deligate_response: apr.responseText.trim()
    };
  
    console.log("Sending:", payload);
  
    this.isLoading = true;
  
    this.EmployeeService.sendDelegationResponse(apiUrl, payload)
      .subscribe({
  
        next: (res: any) => {
  
          this.isLoading = false;
  
          apr.delegation_details.response = apr.responseText;
          apr.responseText = "";
  
          alert("Response sent successfully");
  
          this.fetchEmployees(
            selectedSchema,
            JSON.parse(localStorage.getItem('selectedBranchIds') || '[]')
          );
  
        },
  
        error: err => {
  
          this.isLoading = false;
          console.log(err);
  
        }
  
      });
  
  }
  
  canShowResponse(apr: any): boolean {
  
    return !!(
        apr.delegation_details &&
        apr.delegation_details.is_deligate &&
        Number(apr.delegation_details.delegate_to_id) === Number(this.userId)
    );
  
  }
  
  
    // Delegate Model
  
    openDelegationModal() {
      this.isDelegationModalOpen = true;
    }
  
    closeDelegationModal() {
      this.isDelegationModalOpen = false;
    }
  
   createDelegation(): void {
  
    const selectedSchema = this.authService.getSelectedSchema();
  
    if (!selectedSchema || !this.selectedApproval) {
      return;
    }
    if (!this.delegationForm.deligate_to) {   // v1.40.1
      alert('Select the user to delegate to.');
      return;
    }
  
    const apiUrl =
      `${this.apiUrl}/payroll/api/airticket-approval/${this.selectedApproval.id}/delegate/?schema=${selectedSchema}`;
  
    const payload = {
  
      approver: this.userId,
      deligate_to: this.delegationForm.deligate_to
  
    };
  
    this.isLoading = true;
  
    this.EmployeeService.createDelegation(apiUrl, payload)
      .subscribe({
  
        next: () => {
  
          this.isLoading = false;
  
          alert("Delegated Successfully");
  
          // v1.40.1: no full page reload – it wiped the "Delegated Successfully" message before anyone could read it;
  
          // the pop-ups close and the list is loaded again instead
  
          this.isAddFieldsModalOpen = false;
  
          this.closeDelegationModal();
  
          this.fetchEmployees(
            selectedSchema,
            JSON.parse(localStorage.getItem('selectedBranchIds') || '[]')
          );
  
        },
  
        error: err => {
  
          this.isLoading = false;
          console.error(err);
  
          // v1.40.1: tell the user why (already delegated, same user, no rights…) instead of failing silently
  
          alert(err?.error?.error || err?.error?.detail || 'The delegation could not be sent.');
  
        }
  
      });
  
  }
  
  openDelegationModalFromApproval(approval: any) {
  
    this.selectedApproval = approval;
  
    const airRequest = this.Airreq.find(
      (req: any) => req.document_number === approval.request
    );
  
      this.selectedApproval = approval;
  
    const approver = this.Users.find(
      (user: any) => user.id === approval.approver
    );
  

  this.delegationForm = {
    request: airRequest ? airRequest.id : null,
    deligator: approval.approver,   // directly use username
    deligate_to: null
  };
  
    this.isDelegationModalOpen = true;
  }
  
    showDelegationDetails = false;
  
    toggleDelegationDetails() {
      this.showDelegationDetails = !this.showDelegationDetails;
    }
   allApprovals: any[] = [];      // Master data from API (never modified directly)
  filteredApprovals: any[] = []; // Display data after search/filter   
  
   // ─── Search & Filter ───
  searchText: string = '';
  selectedStatus: string = '';
  showFilterMenu = false;

  applyFilters(): void {
    const search = this.searchText.trim().toLowerCase();

    this.filteredApprovals = this.allApprovals.filter(apr => {
      const matchesSearch =
        !search ||
        (apr.request ?? '').toLowerCase().includes(search) ||
        (apr.status ?? '').toLowerCase().includes(search) ||
        (apr.note ?? '').toLowerCase().includes(search) ||
        (apr.level ?? '').toString().toLowerCase().includes(search) ||
        (apr.approver ?? '').toString().toLowerCase().includes(search) ||
        (apr.employee ?? '').toString().toLowerCase().includes(search); // <-- Added this line for employee

      const matchesStatus =
        !this.selectedStatus ||
        apr.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  getEmptyMessage(): string {
    if (this.allApprovals.length === 0) {
      return 'No Airticket requests found.';
    }
    if (this.searchText && this.selectedStatus) {
      return `No ${this.selectedStatus.toLowerCase()} Airticket requests matching "${this.searchText}".`;
    }
    if (this.searchText) {
      return `No Airticket requests matching "${this.searchText}".`;
    }
    if (this.selectedStatus) {
      return `No ${this.selectedStatus.toLowerCase()} Airtickt requests found.`;
    }
    return 'No Airticket requests found.';
  }

  toggleFilterMenu(): void {
    this.showFilterMenu = !this.showFilterMenu;
  }

  filterByStatus(status: string): void {
    this.selectedStatus = status;
    this.applyFilters();
    this.showFilterMenu = false;
  }
  

}
