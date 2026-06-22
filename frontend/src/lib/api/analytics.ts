import client from './client'
import type { DashboardSummary, DepartmentSummary, CountrySummary, SalaryBucket } from '../../types/api'

export const analyticsApi = {
  dashboard() {
    return client.get<DashboardSummary>('/analytics/dashboard').then((r) => r.data)
  },

  byDepartment() {
    return client.get<DepartmentSummary[]>('/analytics/by-department').then((r) => r.data)
  },

  byCountry() {
    return client.get<CountrySummary[]>('/analytics/by-country').then((r) => r.data)
  },

  salaryDistribution() {
    return client.get<SalaryBucket[]>('/analytics/salary-distribution').then((r) => r.data)
  },
}
