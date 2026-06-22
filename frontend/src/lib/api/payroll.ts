import client from './client'
import type { PayrollBatch, BatchDetail, PaginatedResponse } from '../../types/api'

export const payrollApi = {
  listBatches(page = 1, pageSize = 20) {
    return client
      .get<PaginatedResponse<PayrollBatch>>('/payroll/batches', {
        params: { page, page_size: pageSize },
      })
      .then((r) => r.data)
  },

  getBatch(id: number, page = 1, pageSize = 100) {
    return client
      .get<BatchDetail>(`/payroll/batches/${id}`, {
        params: { page, page_size: pageSize },
      })
      .then((r) => r.data)
  },

  runPayroll(payPeriodStart: string, payPeriodEnd: string) {
    return client
      .post<PayrollBatch>('/payroll/batches', {
        pay_period_start: payPeriodStart,
        pay_period_end: payPeriodEnd,
      })
      .then((r) => r.data)
  },

  approveBatch(id: number) {
    return client.post<PayrollBatch>(`/payroll/batches/${id}/approve`).then((r) => r.data)
  },
}
