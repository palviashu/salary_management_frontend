import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { payrollApi } from '../lib/api/payroll'
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../lib/utils'
import { BatchStatusBadge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'

export default function Payroll() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const page = Number(params.get('page') ?? '1')

  const [showRun, setShowRun] = useState(false)
  const [runForm, setRunForm] = useState({ start: '', end: '' })
  const [runError, setRunError] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['payroll-batches', page],
    queryFn: () => payrollApi.listBatches(page, 15),
    placeholderData: (prev) => prev,
  })

  const runPayroll = useMutation({
    mutationFn: () => payrollApi.runPayroll(runForm.start, runForm.end),
    onSuccess: (batch) => {
      qc.invalidateQueries({ queryKey: ['payroll-batches'] })
      setShowRun(false)
      setRunError('')
      navigate(`/payroll/${batch.id}`)
    },
    onError: (e: Error) => setRunError(e.message),
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {data ? `${data.total} batch${data.total !== 1 ? 'es' : ''} total` : ''}
        </p>
        <Button onClick={() => { setShowRun(true); setRunError('') }}>
          Run Payroll
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        {isLoading && !data ? (
          <PageLoader />
        ) : error ? (
          <div className="p-8 text-center text-red-600">{(error as Error).message}</div>
        ) : (
          <>
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="table-header">Batch ID</th>
                  <th className="table-header">Pay Period</th>
                  <th className="table-header">Status</th>
                  <th className="table-header text-right">Records</th>
                  <th className="table-header text-right">Total Net Payroll</th>
                  <th className="table-header">Created</th>
                  <th className="table-header">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data?.items.map((batch) => (
                  <tr
                    key={batch.id}
                    onClick={() => navigate(`/payroll/${batch.id}`)}
                    className="cursor-pointer hover:bg-blue-50 transition-colors"
                  >
                    <td className="table-cell font-mono text-xs text-gray-500">#{batch.id}</td>
                    <td className="table-cell font-medium text-gray-800">
                      {formatDate(batch.pay_period_start)} – {formatDate(batch.pay_period_end)}
                    </td>
                    <td className="table-cell"><BatchStatusBadge status={batch.status} /></td>
                    <td className="table-cell text-right">{formatNumber(batch.total_records)}</td>
                    <td className="table-cell text-right font-semibold">
                      {formatCurrency(batch.total_net_payroll)}
                    </td>
                    <td className="table-cell text-gray-500 text-xs">{formatDateTime(batch.created_at)}</td>
                    <td className="table-cell text-gray-500 text-xs">
                      {batch.processed_at ? formatDateTime(batch.processed_at) : '—'}
                    </td>
                  </tr>
                ))}
                {data?.items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-gray-400">
                      No payroll batches yet.{' '}
                      <button className="text-blue-500 hover:underline" onClick={() => setShowRun(true)}>
                        Run the first payroll
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {data && data.total_pages > 1 && (
              <Pagination
                page={data.page}
                totalPages={data.total_pages}
                total={data.total}
                pageSize={data.page_size}
                onPageChange={(p) => setParams({ page: String(p) })}
              />
            )}
          </>
        )}
      </div>

      {/* Run Payroll Modal */}
      <Modal
        open={showRun}
        onClose={() => setShowRun(false)}
        title="Run Payroll"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowRun(false)}>Cancel</Button>
            <Button
              loading={runPayroll.isPending}
              disabled={!runForm.start || !runForm.end}
              onClick={() => runPayroll.mutate()}
            >
              Run Payroll
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            This will create payroll records for all active employees with active contracts.
          </p>
          {runError && (
            <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{runError}</div>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pay Period Start</label>
            <input
              type="date"
              value={runForm.start}
              onChange={(e) => setRunForm((f) => ({ ...f, start: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Pay Period End</label>
            <input
              type="date"
              value={runForm.end}
              onChange={(e) => setRunForm((f) => ({ ...f, end: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
