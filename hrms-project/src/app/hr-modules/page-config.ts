/**
 * Config-driven pages for Performance, Recruitment and Learning.
 * v1.14.0: captions are shown in the company's country terms ("Amount (AED)" → "Amount (SAR)", "Emirates ID" → the pack's
 * caption) and every field / column / action / child / tile / filter may carry `country` (see CountryPackService.allows).
 * One CrudPageComponent renders list + filters + create/edit form + row actions
 * + detail panel with child tables, from a PageConfig.
 */

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'time' | 'email' | 'url'
  | 'select' | 'multiselect' | 'checkbox' | 'file' | 'chips' | 'json'
  | 'tags'        // v1.57.0 free words (type and press Enter / comma)
  | 'questions';  // v1.57.0 apply-form questions of a job opening

export interface Lookup {
  /** API path, e.g. '/organisation/api/Department/' */
  endpoint: string;
  /** property to show; may be a function */
  label: string | ((row: any) => string);
  value?: string; // defaults to 'id'
  params?: Record<string, string>;
}

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: any; label: string }[];
  lookup?: Lookup;
  placeholder?: string;
  help?: string;
  default?: any;
  /** grid width out of 12 (default 6) */
  width?: number;
  /** only show on create / edit */
  createOnly?: boolean;
  editOnly?: boolean;
  /** hide when this returns false (receives current form model) */
  showIf?: (model: any) => boolean;
  /** value list for 'chips' fields */
  chipOptions?: string[];
  /** v1.14.0: country condition (CountryPackService.allows), e.g. 'national_id' or '!wps_sif' – the field is left out when it does not hold */
  country?: string;
  /** v1.67.5 (bugs) L3: a 'select' shown as a search box over a list that stays open – after a pick the list is still there
   *  (the chosen one highlighted), so the user can change the pick or search again */
  search?: boolean;
  /** v1.67.16: shown only to users with the add right of the page's model (e.g. the employee picker of a self-service request) */
  hrOnly?: boolean;
}

export type ColumnType = 'text' | 'date' | 'datetime' | 'money' | 'number' | 'tag' | 'stars' | 'progress' | 'bool' | 'list' | 'percent';

export interface ColumnConfig {
  key: string; // supports dotted paths and *_display / *_label companions
  label: string;
  type?: ColumnType;
  /** for type 'tag': value -> css class (green, blue, orange, red, grey, cyan) */
  tagColors?: Record<string, string>;
  /** read a different key for the tag colour than the label shown */
  colorKey?: string;
  value?: (row: any) => any;
  /** v1.14.0: country condition – the column is left out when it does not hold */
  country?: string;
}

export interface ActionConfig {
  label: string;
  icon?: string;
  /** POST <endpoint><id>/<action>/  (row) or <endpoint><action>/ (toolbar) */
  action?: string;
  method?: 'post' | 'get';
  color?: 'green' | 'blue' | 'red' | 'grey' | 'cyan' | 'orange';
  showIf?: (row: any) => boolean;
  /** v1.67.19 (access rights field check): shown only with this right of the page's model ('add' | 'change' | 'delete') */
  needs?: 'add' | 'change' | 'delete';
  confirm?: string;
  /** ask the user for these fields before calling (e.g. reason) */
  prompt?: FieldConfig[];
  /** extra body sent with the request (toolbar actions get current filters merged) */
  body?: (row: any, filters: any) => any;
  /** 'document' opens a printable view using the GET response */
  document?: (data: any) => string;
  panel?: boolean;   // v1.62.1 the result is shown as an in-app panel (no print preview)
  /** navigate instead of calling the API */
  route?: (row: any) => string;
  /** v1.62.10 (item 172): open a form in the page (e.g. the shared form); resolves true when something was saved → the list reloads */
  open?: (row: any) => Promise<boolean>;
  /** v1.14.0: country condition – the button is left out when it does not hold */
  country?: string;
}

export interface ChildConfig {
  title: string;
  endpoint: string;
  /** read the rows from this array on the parent row instead of calling the API */
  rowsFrom?: string;
  /** query param + FK field that links the child to the parent row */
  parentKey: string;
  columns: ColumnConfig[];
  fields?: FieldConfig[];
  canAdd?: (parent: any) => boolean;
  canEdit?: (parent: any, row: any) => boolean;
  canDelete?: (parent: any, row: any) => boolean;
  rowActions?: ActionConfig[];
  /** v1.14.0: country condition – the child table is left out when it does not hold */
  country?: string;
}

export interface StatTile {
  key: string;
  label: string;
  color?: string;
  format?: 'number' | 'percent' | 'money' | 'days';
  country?: string;   // v1.14.0
}

export interface FilterConfig {
  key: string; // query param
  label: string;
  options?: { value: any; label: string }[];
  lookup?: Lookup;
  country?: string;   // v1.14.0
}

export interface PageConfig {
  title: string;
  /** v1.106.7 live check of a new record: POST payload(model) to endpoint while `keys` are filled; the answer is shown under `field` */
  check?: { endpoint: string; field: string; keys: string[]; payload: (m: any) => any };
  /** singular name used in form titles, e.g. 'KPI' -> "Create KPI" */
  itemName?: string;
  /** heading of the detail panel; defaults to the first column */
  detailTitle?: (row: any) => string;
  endpoint: string; // e.g. '/performance/api/kpis/'
  /** v1.67.17: the list API the Import menu of this page imports into (when it is not `endpoint`, or the list is often empty) */
  importEndpoint?: string;
  /** v1.73.4: lists of the records' children imported from this page too (e.g. the category limits of the expense policies,
   *  the increment bands of the appraisal cycles) – the child tables of the detail panel have + Add only */
  importMore?: { endpoint: string; title: string }[];
  /** model name for permission checks, e.g. 'kpi' -> add_kpi / change_kpi */
  model?: string;
  intro?: string;
  /** v1.62.0 talent-ops: order of the rows as loaded (e.g. open training needs first) */
  sortRows?: (a: any, b: any) => number;
  columns: ColumnConfig[];
  fields?: FieldConfig[];
  filters?: FilterConfig[];
  defaultParams?: Record<string, string>;
  searchKeys?: string[];
  canCreate?: boolean;
  /** v1.67.16: every login may add (its own records – the server decides whose); fields marked hrOnly show only with the add right */
  ownCreate?: boolean;
  canEdit?: boolean | ((row: any) => boolean);
  canDelete?: boolean | ((row: any) => boolean);
  rowActions?: ActionConfig[];
  toolbarActions?: ActionConfig[];
  children?: ChildConfig[];
  /** extra read-only facts shown at the top of the detail panel */
  detailFields?: ColumnConfig[];
  stats?: { endpoint: string; tiles: StatTile[] };
  /** use multipart/form-data (file fields) */
  multipart?: boolean;
  emptyText?: string;
  /** v1.14.0: the server works in this currency for the page (e.g. Expenses: 'AED') – its "AED" captions are kept */
  fixedCurrency?: string;
  /** v1.67.12 (effective, item 64): a setup record with dated versions – the edit form asks "Effective from" (sent as ?effective_from=) */
  effective?: string;
}
