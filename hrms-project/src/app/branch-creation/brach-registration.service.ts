import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class BrachRegistrationService {
  getBranchCity() {
    throw new Error('Method not implemented.');
  }


  private apiUrl = `${environment.apiBaseUrl}`; // Use the correct `apiBaseUrl` for live and local

  private baseUrl = `${environment.apiBaseUrl}/organisation/api`; // Update this URL according to your backend API

  constructor(private http: HttpClient) {}

  // Function to register a new company
  registerBranch(companyData: any): Observable<any> {
    // const url = `${this.baseUrl}/Branch/`; // Adjust the URL if needed
    const selectedSchema = localStorage.getItem('selectedSchema');
    if (!selectedSchema) {
      console.error('No schema selected.');
      return throwError('No schema selected.'); // Return an error observable if no schema is selected
    }
   

    
    const apiUrl = `${environment.apiBaseUrl}/organisation/api/Branch/?schema=${selectedSchema}`;

    
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post(apiUrl, companyData, { headers }).pipe(
      catchError((error) => {
        // Handle errors here (you can log, show a user-friendly message, etc.)
        console.error('Error during company registration:', error);
        return throwError(error);
        
      })
    );
}

getBranches(): Observable<any> {
  const url = `${this.baseUrl}/Branch/`;
  return this.http.get(url);

}

getBranchess(selectedSchema: string): Observable<any> {
  const Url = `${this.apiUrl}/organisation/api/Branch/?schema=${selectedSchema}
`;

  // Fetch employees from the API
  return this.http.get(Url);

}

  getbranchNew(selectedSchema: string, branchIds: number[]): Observable<any> {
    // Converts [1,3,4] into the string "[1,3,4]" for the URL
    const branchParam = branchIds.length > 0 ? `[${branchIds.join(',')}]` : '';
    
    let url = `${this.apiUrl}/organisation/api/Branch/?schema=${selectedSchema}`;
    if (branchParam) {
      url += `&branch_id=${branchParam}`;
    }
    
    return this.http.get(url);
  }

getDesignationsPermission(selectedSchema: string): Observable<any> {
  const apiUrl = `${this.apiUrl}/organisation/api/permissions/?schema=${selectedSchema}&own=1`;

  // Fetch employees from the API
  return this.http.get(apiUrl);

}


//  getEmployees(selectedSchema: string): Observable<any> {
//     // Construct the API URL with the selected schema
//     const apiUrl = `http://${selectedSchema}.localhost:8000/employee/api/Employee/`;

//     // Fetch employees from the API
//     return this.http.get(apiUrl);
//   }


getBranchNames(): Observable<any> {
  const url = `${this.baseUrl}/Branch/`;

  return this.http.get(url);
}

// getBranchCity(): Observable<any> {
//   const url = `${this.baseUrl}/`;

//   return this.http.get(url);
// }

getBranchEmail(): Observable<any> {
  const url = `${this.baseUrl}/Branch/`;

  return this.http.get(url);
}

getBranchNumber(): Observable<any> {
  const url = `${this.baseUrl}/Branch/`;

  return this.http.get(url);
}


deleteBranch(categoryId: number): Observable<any> {


  // const url = `${this.baseUrl}/Branch/${categoryId}`;
  // return this.http.delete(url);

  const selectedSchema = localStorage.getItem('selectedSchema');
  if (!selectedSchema) {
    console.error('No schema selected.');
    return throwError('No schema selected.'); // Return an error observable if no schema is selected
  }
 
  const apiUrl = `${this.apiUrl}/organisation/api/Branch/${categoryId}/?schema=${selectedSchema}`;
 
  return this.http.delete(apiUrl);
}



}
