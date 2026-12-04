import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders , HttpErrorResponse  } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DepartmentServiceService {



  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local


  private baseUrl = `${environment.apiBaseUrl}/organisation/api`;

  constructor(private http: HttpClient) {}

  getDepartment(): Observable<any> {
    const url = `${this.baseUrl}/Department/`;
    return this.http.get(url);
 
  }

  getDepartments(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/Department/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  
  }

  // getDepartmentsMasterNew(selectedSchema: string, branchIds: number[]): Observable<any> {
  //   // Converts [1,3,4] into the string "[1,3,4]" for the URL
  //   const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
  //   let url = `${this.apiUrl}/organisation/api/Department/?schema=${selectedSchema}`;
  //   if (branchParam) {
  //     url += `&branch_id=${branchParam}`;
  //   }
    
  //   return this.http.get(url);
  // }
    

  getDepartmentsMasterNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/Department/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }

  

  getDeptNames(): Observable<any> {
    const url = `${this.baseUrl}/Department/`;

    return this.http.get(url);
  }
  getDeptDescription(): Observable<any> {
    const url = `${this.baseUrl}/Department/`;

    return this.http.get(url);
  }

  getDeptBranch(): Observable<any> {
    const url = `${this.baseUrl}/Branch/`;

    return this.http.get(url);

    
  }

    getDeptBranchList(selectedSchema: string): Observable<any> {
      const Url = `${this.apiUrl}/organisation/api/Branch/?schema=${selectedSchema}`;
    
      // Fetch employees from the API
      return this.http.get(Url);

      
    }

    getBranchPolicies(branchId: string,selectedSchema: string): Observable<any> {
      const apiUrl = `${this.apiUrl}/organisation/api/Branch/${branchId}/companypolicies/?schema=${selectedSchema}`;
      return this.http.get(apiUrl);
    }


    getBranchAnnouncement(branchId: string,selectedSchema: string): Observable<any> {
      const apiUrl = `${this.apiUrl}/organisation/api/Branch/${branchId}/branch_announcements/?schema=${selectedSchema}`;
      return this.http.get(apiUrl);
    }

  

  getReqType(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/request-type/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEscalationLevels(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/employee/api/escalation-rules/?request_type=${requestTypeId}&schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}


  getEscalationLevelsAdvSalary(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/adv-salary-escalation/?schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}

  getEscalationLevelsLoan(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/loan-approval-escalation/?schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}

  getEscalationLevelsAirticket(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/airticket-approval-escalation/?schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}

  getEscalationLevelsAsset(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/organisation/api/asset-escalation-rules/?schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}

  getEscalationLevelsLeave(selectedSchema: string, requestTypeId: number): Observable<any> {
  const apiUrl = `${this.apiUrl}/calendars/api/escalation-rules/?schema=${selectedSchema}`;
  return this.http.get(apiUrl);
}



updateEscalationLevel(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/employee/api/escalation-rules/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

updateEscalationLevelAdv(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/adv-salary-escalation/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

updateEscalationLevelLoan(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/loan-approval-escalation/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

updateEscalationLevelAir(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/payroll/api/airticket-approval-escalation/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

updateEscalationLevelAsset(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/organisation/api/asset-escalation-rules/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

updateEscalationLevelLeave(selectedSchema: string, levelId: number, data: any): Observable<any> {
  const apiUrl = `${this.apiUrl}/calendars/api/escalation-rules/${levelId}/?schema=${selectedSchema}`;
  return this.http.put(apiUrl, data);
}

  getApprovalLEvelGen(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/request-approvals-levels/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }


  getUserforPermission(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/users/tenant-users/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  }


  getApprover(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/tenant-users/?schema=${selectedSchema}`;

    // Fetch employees from the API
    return this.http.get(Url);
  }

  getUsersForAssigning(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/group-perm-tenant-users/?schema=${selectedSchema}`;

    // Fetch employees from the API
    return this.http.get(Url);
  }

  getUserforPermissionGroupSelection(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/Group/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  }

  getUserforPermissionGroupSelectionNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/Group/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
    

  getassignedPermissionsForUser(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  }

  getassignedPermissionsForUserNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  
    getBranchPermissionsForUser(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/user-branch-access/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  }


  deleteAssignedPermission(permissionId: number,selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/permissions/${permissionId}/?schema=${selectedSchema}`;
    return this.http.delete(apiUrl);
  }

  deleteBranchPermission(permissionId: number,selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/user-branch-access/${permissionId}/?schema=${selectedSchema}`;
    return this.http.delete(apiUrl);
  }

  updateUserPermission(selectedSchema: string, permissionId: number, updatedData: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/permissions/${permissionId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, updatedData);
  }

  updateBranchPermission(selectedSchema: string, permissionId: number, updatedData: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/user-branch-access/${permissionId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, updatedData);
  }
  

  getCategoryById(departmentId: number): Observable<any> {
    // const url = `${this.baseUrl}/Department/${departmentId}/`;
    // return this.http.get(url);

    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   
    const Url = `${this.apiUrl}/organisation/api/Department/${departmentId}/?schema=${selectedSchema}`;
   
    return this.http.get(Url);

  }

  openEditPopuss(departmentId: number): Observable<any> {
    const url = `${this.baseUrl}/Department/${departmentId}/`;
    return this.http.get(url);
  }


  updateCategory(departmentId: number, categoryData: any): Observable<any> {
    // const url = `${this.baseUrl}/Department/${departmentId}/`;
    // return this.http.put(url, categoryData);


    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   

    
    const apiUrl = `${this.apiUrl}/organisation/api/Department/${departmentId}/?schema=${selectedSchema}`;
   
    return this.http.put(apiUrl, categoryData);
  }







  registerDepartment(companyData: any): Observable<any> {
    // const url = `${this.baseUrl}/Department/`; // Adjust the URL if needed

    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   

    
    const apiUrl = `${this.apiUrl}/organisation/api/Department/?schema=${selectedSchema}`;

    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post(apiUrl, companyData, { headers }).pipe(
      catchError((error) => {
        // Handle errors here (you can log, show a user-friendly message, etc.)
        console.error('Error during company registration:', error);
        return throwError(error);

      })
    );
    }


    registerUserAssgnedPer(companyData: any): Observable<any> {
      // const url = `${this.baseUrl}/Department/`; // Adjust the URL if needed
  
      const selectedSchema = localStorage.getItem('selectedSchema');
      if (!selectedSchema) {
        console.error('No schema selected.');
        return throwError('No schema selected.'); // Return an error observable if no schema is selected
      }
     
  
      
      const apiUrl = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}`;
  
      const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
  
      return this.http.post(apiUrl, companyData, { headers }).pipe(
        catchError((error) => {
          // Handle errors here (you can log, show a user-friendly message, etc.)
          console.error('Error during company registration:', error);
          return throwError(error);
  
        })
      );
      }


     registerUserBranchPer(companyData: any): Observable<any> {
      // const url = `${this.baseUrl}/Department/`; // Adjust the URL if needed
  
      const selectedSchema = localStorage.getItem('selectedSchema');
      if (!selectedSchema) {
        console.error('No schema selected.');
        return throwError('No schema selected.'); // Return an error observable if no schema is selected
      }
     
  
      
      const apiUrl = `${this.apiUrl}/organisation/api/user-branch-access/?schema=${selectedSchema}`;
  
      const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
  
      return this.http.post(apiUrl, companyData, { headers }).pipe(
        catchError((error) => {
          // Handle errors here (you can log, show a user-friendly message, etc.)
          console.error('Error during company registration:', error);
          return throwError(error);
  
        })
      );
      }


    deleteDept(DeptId: number): Observable<any> {
      // const url = `${this.baseUrl}/Department/${DeptId}`;
      // return this.http.delete(url);



      const selectedSchema = localStorage.getItem('selectedSchema');
      if (!selectedSchema) {
        console.error('No schema selected.');
        return throwError('No schema selected.'); // Return an error observable if no schema is selected
      }
     
      const apiUrl = `${this.apiUrl}/organisation/api/Department/${DeptId}/?schema=${selectedSchema}`;
     
      return this.http.delete(apiUrl);
  }
   

  getDesignationsPermission(selectedSchema: string): Observable<any> {
        const apiUrl = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}&own=1`;

    // const apiUrl = `http://${selectedSchema}.localhost:8000/organisation/api/permissions/`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  
  }


  getEmailTemplates(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEmailTemplatesNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/employee/api/email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

  
  updateEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

    updateLeaveEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/calendars/api/leave-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }


    updateLoanEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/loan-email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

      updateAssetEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/asset-email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

   updateAirticketEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/airticket-email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

   updateResignationEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/resignation-email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }


    updateDocExpEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/doc-exp-emailtemplate/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

   updateDocReqEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/Doc-request-emailtemplate/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

  updateAdvSalEmailTemplate(selectedSchema: string, templateId: number, data: any): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/advance-salary-email-template/${templateId}/?schema=${selectedSchema}`;
    return this.http.put(apiUrl, data);
  }

  getEmailTemplatesDoc(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/doc-exp-emailtemplate/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEmailTemplatesDocNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/employee/api/doc-exp-emailtemplate/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

  getEmailTemplatesDocReq(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/Doc-request-emailtemplate/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEmailTemplatesDocReqNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/employee/api/Doc-request-emailtemplate/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  
  getEmailTemplatesAdvanceSalary(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/advance-salary-email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }
  getEmailTemplatesAdvanceSalaryNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/payroll/api/advance-salary-email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

    getEmailTemplatesLoan(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/loan-email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }
  getEmailTemplatesLoanNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/payroll/api/loan-email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }

   getEmailTemplatesAsset(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/asset-email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEmailTemplatesAssetNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/asset-email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

   getEmailTemplatesAirticket(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/payroll/api/airticket-email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }

  getEmailTemplatesAirticketNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/payroll/api/airticket-email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

   getEmailTemplatesResignation(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/employee/api/resignation-email-template/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

    
  }


  getEmailTemplatesResignationNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/employee/api/resignation-email-template/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  


  
}
