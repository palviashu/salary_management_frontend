export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface Employee {
  id: number
  employee_id: string
  first_name: string
  last_name: string
  email: string
  department: string
  country: string
  is_active: boolean
  created_at: string
}

export interface SalaryContract {
  id: number
  employee_id: number
  base_salary: string
  allowances: string
  deductions: string
  net_salary: string
  effective_from: string
  currency: string
  is_active: boolean
  created_at: string
}

export interface EmployeeWithContract extends Employee {
  contract: SalaryContract | null
}

export type BatchStatus = 'DRAFT' | 'PROCESSING' | 'PAID' | 'FAILED'
export type RecordStatus = 'PENDING' | 'SUCCESS' | 'FAILED'

export interface PayrollBatch {
  id: number
  pay_period_start: string
  pay_period_end: string
  status: BatchStatus
  processed_at: string | null
  created_at: string
  total_records: number
  total_net_payroll: string
}

export interface PayrollRecord {
  id: number
  employee_id: number
  base_salary_snapshot: string
  allowances_snapshot: string
  deductions_snapshot: string
  net_salary_snapshot: string
  status: RecordStatus
  paid_at: string | null
}

export interface BatchDetail extends PayrollBatch {
  records: PayrollRecord[]
}

export interface DepartmentSummary {
  department: string
  employee_count: number
  total_net_salary: string
  avg_net_salary: string
}

export interface CountrySummary {
  country: string
  employee_count: number
  total_net_salary: string
  avg_net_salary: string
}

export interface SalaryBucket {
  bucket_label: string
  count: number
  min_salary: string
  max_salary: string
}

export interface DashboardSummary {
  total_active_employees: number
  total_inactive_employees: number
  total_monthly_payroll: string
  avg_salary: string
  latest_batch_status: BatchStatus | null
  latest_batch_id: number | null
  department_breakdown: DepartmentSummary[]
  country_breakdown: CountrySummary[]
}

export interface EmployeeListParams {
  search?: string
  department?: string
  country?: string
  is_active?: boolean
  page?: number
  page_size?: number
  sort_by?: string
  sort_dir?: 'asc' | 'desc'
}
