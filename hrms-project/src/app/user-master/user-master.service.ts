import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders , HttpErrorResponse  } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Permissions } from '../catogary-master/permission';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UserMasterService {
 
  // private baseUrl = 'http://127.0.0.1:8000/users/api';

  private baseUrl = `${environment.apiBaseUrl}/users/api`;
  
  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local



  private user_permissions: Permissions[] = [];


  constructor(private http: HttpClient) {}


  setUserPermissions(permissions: Permissions[]): void {
    this.user_permissions = permissions;
  }


  
  hasPermission(permission: Permissions): boolean {
    return this.user_permissions.includes(permission);
    // return true;
  }

  getUsers(): Observable<any> {
    
    const url = `${this.apiUrl}/users/api/user/`;
    return this.http.get(url);
 
  }

  

  getSChemaUsers(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/tenant-users/?schema=${selectedSchema}`;

    // Fetch employees from the API
    return this.http.get(Url);
  }

  getApprover(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/tenant-users/?schema=${selectedSchema}`;
  

    // Fetch employees from the API
    return this.http.get(Url);
  }

  getessApprover(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/tenant-non-ess-users/?schema=${selectedSchema}`;
  

    // Fetch employees from the API
    return this.http.get(Url);
  }

  getUsersForAssigning(selectedSchema: string): Observable<any> {
    // Construct the API URL with the selected schema
    const Url = `${this.apiUrl}/users/group-perm-tenant-users/?schema=${selectedSchema}`;

    // Fetch employees from the API
    return this.http.get(Url);
  }


  getUsername(): Observable<any> {
    const url = `${this.baseUrl}/user/`;
    return this.http.get(url);
 
  }

  // getSchema(companyData:any): Observable<any> {
  //   const url = `${this.baseUrl}/company/`;
  //   const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

  //   return this.http.post(url, companyData, { headers }).pipe(
  //     catchError((error) => {
  //       // Handle errors here (you can log, show a user-friendly message, etc.)
  //       console.error('Error during company registration:', error);
  //       return throwError(error);

  //     })
  //   );
 
  // }
  // v1.26.0: company creation runs in the background – progress of the job
  getCompanyJob(job: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/users/api/company-jobs/${job}/`);
  }

  getSchema(companyData: FormData): Observable<any> {
    const url = `${this.apiUrl}/users/api/company/`;

    return this.http.post(url, companyData).pipe(
      catchError((error) => {
        // Handle errors here (you can log, show a user-friendly message, etc.)
        console.error('Error during company registration:', error);
        return throwError(error);
      })
    );
  }

  getEmail(): Observable<any> {
    const url = `${this.baseUrl}/user/`;

    return this.http.get(url);
  }

  getCompanyroll(): Observable<any> {
    const url = `${this.baseUrl}/user/`;

    return this.http.get(url);
  }

  getContact(): Observable<any> {
    const url = `${this.baseUrl}/user/`;

    return this.http.get(url);
  }

  // getDeptBranch(): Observable<any> {
  //   const url = `${this.baseUrl}/Branch/`;

  //   return this.http.get(url);
  // }

  // getcompanies(): Observable<any> {
  //   const url = `${this.baseUrl}/Company/`;

  //   return this.http.get(url);
  // }

  getGrouping(): Observable<any> {
    const url = `${this.baseUrl}/Role-Grouping/`;

    return this.http.get(url);
  }

  getPermission(): Observable<any> {
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
    const url = `${this.apiUrl}/users/api/permissions/?schema=${selectedSchema}`;

    return this.http.get(url);
  }

  
 saveGroup(groupData: any): Observable<any> {
    const url = `${this.baseUrl}/Role-Grouping/`;
    return this.http.post(url, groupData);
  }




  

  // getPermissionByRoleGrouping(): Observable<any> {
  //   const url = `${this.baseUrl}/permissions/`;

  //   return this.http.get(url);
  // }

  getPermissionByRoleGrouping(selectedSchema: string): Observable<any> {
    // const url = `${this.baseUrl}/permissions/`;
    // return this.http.get(url);
    const apiUrl = `${this.apiUrl}/organisation/api/perm/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);

  }

  getDesignations(selectedSchema: string): Observable<any> {
    const apiUrl = `${environment.apiBaseUrl}/organisation/api/Designation/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  
  }


  // getUsers(): Observable<any>{

  //   const url = `${this.baseUrl}/user/`;

  //   return this.http.get(url);
    
  // }

  getRoleGrouping(selectedSchema:string): Observable<any> {
    // const url = `${this.baseUrl}/Group/`;
    // return this.http.get(url);

    const apiUrl = `${this.apiUrl}/organisation/api/Group/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);


  }


  getRoleGroupingNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/Group/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }
  

  getDesignationsPermission(selectedSchema: string): Observable<any> {
    const apiUrl = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}`;
  
    // Fetch employees from the API
    return this.http.get(apiUrl);
  
  }

  getCategoryById(departmentId: number): Observable<any> {

    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   
    const apiUrl = `${this.apiUrl}/organisation/api/Group/${departmentId}/?schema=${selectedSchema}`;
   
    return this.http.get(apiUrl);
  }

  // const apiUrl = `${this.apiUrl}/organisation/api/perm/?schema=${selectedSchema}`;


  openEditPopuss(departmentId: number): Observable<any> {
    const url = `${this.baseUrl}/Role-Grouping/${departmentId}/`;
    return this.http.get(url);
  }


  updateCategory(departmentId: number, categoryData: any): Observable<any> {

    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }

    const url = `${this.apiUrl}/organisation/api/Group/${departmentId}/?schema=${selectedSchema}`;
    return this.http.put(url, categoryData);
  }

  deleteDept(DeptId: number): Observable<any> {

    const selectedSchema = localStorage.getItem('selectedSchema');
if (!selectedSchema) {
  console.error('No schema selected.');
  return throwError('No schema selected.'); // Return an error observable if no schema is selected
}


const apiUrl = `${this.apiUrl}/organisation/api/Group/${DeptId}/?schema=${selectedSchema}`;

return this.http.delete(apiUrl);
}





  getCompany(): Observable<any> {
    const url = `${this.baseUrl}/Company/`;
    return this.http.get(url);
  }

  getBranches(): Observable<any> {
    const url = `${this.baseUrl}/Branch/`;
    return this.http.get(url);
  }



  
  getEmpById(employeeId: number): Observable<any> {
    const url = `${this.apiUrl}/users/api/user/${employeeId}/`;
    return this.http.get(url);
  }

  openEditEmpPopuss(employeeId: number): Observable<any> {
    const url = `${this.apiUrl}/users/api/user/${employeeId}/`;
    return this.http.get(url);
  }


  updateEmp(employeeId: number, empData: any): Observable<any> {
    // const url = `${this.baseUrl}/user/${employeeId}/`;
    // return this.http.put(url, empData);


    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   
    const apiUrl = `${this.apiUrl}/users/api/user/${employeeId}/`;
   
    return this.http.put(apiUrl, empData );
  }
  
  getEmployeeDetails(employeeId: number): Observable<any> {
    const url = `${this.apiUrl}/users/api/user/${employeeId}/`;
    return this.http.get(url);
  }





  registeruser(companyData: any): Observable<any> {
    const url = `${this.apiUrl}/users/api/user/`; // Adjust the URL if needed
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post(url, companyData, { headers }).pipe(
      catchError((error) => {
        // Handle errors here (you can log, show a user-friendly message, etc.)
        console.error('Error during company registration:', error);
        return throwError(error);

      })
    );
    }

    deleteUser(DeptId: number): Observable<any> {


      // const url = `${this.baseUrl}/user/${DeptId}`;
      // return this.http.delete(url);

      const selectedSchema = localStorage.getItem('selectedSchema');
      if (!selectedSchema) {
        console.error('No schema selected.');
        return throwError('No schema selected.'); // Return an error observable if no schema is selected
      }
     
      const apiUrl = `${this.apiUrl}/users/api/user/${DeptId}/`;
     
      return this.http.delete(apiUrl);


  }

  markUserAsDeleted(userId: number): Observable<any> {
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   
   
    const url = `${this.apiUrl}/users/api/user/${userId}/deactivate_user/?schema=${encodeURIComponent(selectedSchema)}`;   // v1.67.17 (checklist F11): the company was missing – every deactivate answered 404
    return this.http.post(url, {});
  }

 

  registerGroupingRole(companyData: any): Observable<any> {
    const url = `${this.apiUrl}users/api/Role-Grouping/`; // Adjust the URL if needed
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post(url, companyData, { headers }).pipe(
      catchError((error) => {
        // Handle errors here (you can log, show a user-friendly message, etc.)
        console.error('Error during company registration:', error);
        return throwError(error);

      })
    );
    }






    // password reset code
// STEP 1 — SEND OTP
sendResetOtp(email: string): Observable<any> {
  const url = `${this.apiUrl}/users/send-reset-otp/`;
  const body = { email: email };

  return this.http.post(url, body).pipe(
    catchError(error => throwError(() => error))
  );
}

// STEP 2 — VERIFY OTP
verifyResetOtp(email: string, otp: string): Observable<any> {
  const url = `${this.apiUrl}/users/verify-reset-otp/`;
  const body = { email: email, otp: otp };

  return this.http.post(url, body).pipe(
    catchError(error => throwError(() => error))
  );
}

// STEP 3 — RESET PASSWORD
resetPassword(email: string, newPassword: string, otp = ''): Observable<any> {
  const url = `${this.apiUrl}/users/reset-password/`;
  const body = { email: email, new_password: newPassword, otp };   // v1.28.1: the e-mailed code is required

  return this.http.post(url, body).pipe(
    catchError(error => throwError(() => error))
  );
}



  
}
