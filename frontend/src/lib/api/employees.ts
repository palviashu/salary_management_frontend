import client from './client'
import type {
  Employee,
  EmployeeWithContract,
  EmployeeListParams,
  PaginatedResponse,
  SalaryContract,
} from '../../types/api'

export const employeesApi = {
  list(params: EmployeeListParams = {}) {
    return client
      .get<PaginatedResponse<Employee>>('/employees', { params })
      .then((r) => r.data)
  },

  get(id: number) {
    return client.get<EmployeeWithContract>(`/employees/${id}`).then((r) => r.data)
  },

  create(data: Omit<Employee, 'id' | 'is_active' | 'created_at'>) {
    return client.post<Employee>('/employees', data).then((r) => r.data)
  },

  update(id: number, data: Partial<Pick<Employee, 'first_name' | 'last_name' | 'email' | 'department' | 'country' | 'is_active'>>) {
    return client.patch<Employee>(`/employees/${id}`, data).then((r) => r.data)
  },

  deactivate(id: number) {
    return client.delete(`/employees/${id}`)
  },

  delete(id: number) {
    return client.delete(`/employees/${id}/permanent`)
  },

  departments() {
    return client.get<string[]>('/employees/meta/departments').then((r) => r.data)
  },

  countries() {
    return client.get<string[]>('/employees/meta/countries').then((r) => r.data)
  },

  contracts(employeeId: number) {
    return client
      .get<SalaryContract[]>(`/employees/${employeeId}/contracts`)
      .then((r) => r.data)
  },

  createContract(
    employeeId: number,
    data: {
      base_salary: number
      allowances: number
      deductions: number
      effective_from: string
      currency: string
    }
  ) {
    return client
      .post<SalaryContract>(`/employees/${employeeId}/contracts`, data)
      .then((r) => r.data)
  },
}
