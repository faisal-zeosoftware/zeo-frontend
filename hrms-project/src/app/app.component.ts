import { Capacitor } from '@capacitor/core';   // v1.25.0
import { Component, NgZone } from '@angular/core';
import { installNativeMultiAll } from './shared-ui/z-multi-all.directive';   // v1.73.20
import { ActivatedRoute, NavigationEnd, NavigationExtras, Router } from '@angular/router';

/** v1.106.9 a page that changes its own address (router.navigate([], { relativeTo: route })) after a slow load – Dashboards (?d=),
 *  Leave types (?type=), Home (?tab=) – did so after the user had already opened another option, and took them back. An in-place
 *  address change of a page that is no longer on screen is now ignored. */
function routeOnScreen(node: ActivatedRoute | null, r: ActivatedRoute): boolean {
  if (!node) { return false; }
  if (node === r) { return true; }
  return node.children.some(c => routeOnScreen(c, r));
}
const _navigate = Router.prototype.navigate;
Router.prototype.navigate = function (this: Router, commands: any[], extras?: NavigationExtras): Promise<boolean> {
  const rt = extras?.relativeTo;
  if (rt && Array.isArray(commands) && commands.length === 0 && !routeOnScreen(this.routerState.root, rt)) { return Promise.resolve(false); }
  return _navigate.call(this, commands, extras);
};
import { filter } from 'rxjs/operators';
import { AuthenticationService } from './login/authentication.service';
import { FormSettingsService } from './shared-ui/form-settings.service';
import { ZRecordInjector } from './shared-ui/z-record-injector.service';
import { ZRecordService } from './shared-ui/z-record.service';
import { FieldHelpService } from './shared-ui/field-help.service';   // v1.16.0

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'hrms-project';


  constructor(private auth: AuthenticationService, router: Router, formSettings: FormSettingsService, injector: ZRecordInjector, rec: ZRecordService,
              fieldHelp: FieldHelpService, zone: NgZone) {
    installNativeMultiAll(zone);   // v1.73.20 Select all / Unselect all under every <select multiple>
    // v1.16.0: help next to every field the user puts the cursor in (one document listener, lazy catalogue)
    fieldHelp.start();
    // the company's form designer settings (labels, mandatory, hidden fields) for every user and browser
    router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => formSettings.pull());
    // v1.7.0: notes, activities, files, history and extra fields inside every form; To-do count in the top bar
    injector.start();
    let last = 0;
    router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => { if (Date.now() - last > 60000) { last = Date.now(); rec.refreshTodo(); rec.refreshInbox(); rec.refreshStars(); } });   // v1.45.0 inbox count, starred / recent
    // v1.25.0 mobile app: the phone app starts with its own screens (/m); the web sign-in page is never shown there
    if (Capacitor.isNativePlatform()) {
      router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
        const u = String(e.urlAfterRedirects || '');
        if (u === '/' || u.startsWith('/login') || u.startsWith('/schema-selection')) { router.navigateByUrl(u.startsWith('/schema-selection') ? '/m/companies' : '/m'); }
      });
    }
  }

ngOnInit() {
  // if (this.auth.isTokenExpired()) {
  //   this.auth.logout(); // auto remove expired tokens on page refresh
  // }
}






  onsubmit() {
    // Add the logic you want to execute when the form is submitted
  }
  data: any = {}; // Assuming data is an object with a userName property

  // Other properties and methods may be present
}
