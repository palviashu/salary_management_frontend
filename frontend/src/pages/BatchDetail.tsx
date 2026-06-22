import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { payrollApi } from '../lib/api/payroll'
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../lib/utils'
import { BatchStatusBadge, RecordStatusBadge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import Button from '../components/ui/Button'

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-gray-800">{value}</p>
    </div>
  )
}

export default function BatchDetail() {
  const { batchId } = useParams<{ batchId: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const id = Number(batchId)

  const { data: batch, isLoading, error } = useQuery({
    queryKey: ['payroll-batch', id],
    queryFn: () => payrollApi.getBatch(id),
    enabled: !isNaN(id),
    refetchInterval: (query) =>
      query.state.data?.status === 'PROCESSING' ? 2000 : false,
  })

  const approve = useMutation({
    mutationFn: () => payrollApi.approveBatch(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll-batch', id] })
      qc.invalidateQueries({ queryKey: ['payroll-batches'] })
    },
  })

  if (isLoading) return <PageLoader />
  if (error || !batch) return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">
      Batch not found.
    </div>
  )

  return (
    <div className="space-y-6 max-w-6xl">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
        ← Back to payroll
      </button>

      {/* Header card */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">Batch #{batch.id}</h2>
              <BatchStatusBadge status={batch.status} />
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {formatDate(batch.pay_period_start)} – {formatDate(batch.pay_period_end)}
            </p>
          </div>
          {batch.status === 'DRAFT' && (
            <Button
              loading={approve.isPending}
              onClick={() => {
                if (confirm(`Approve payroll for ${formatNumber(batch.total_records)} employees? This cannot be undone.`))
                  approve.mutate()
              }}
            >
              ✓ Approve Batch
            </Button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
          <InfoRow label="Total Records" value={formatNumber(batch.total_records)} />
          <InfoRow label="Total Net Payroll" value={
            <span className="text-base font-bold text-green-700">{formatCurrency(batch.total_net_payroll)}</span>
          } />
          <InfoRow label="Created" value={formatDateTime(batch.created_at)} />
          <InfoRow label="Processed" value={batch.processed_at ? formatDateTime(batch.processed_at) : '—'} />
        </div>
      </div>

      {approve.isError && (
        <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {(approve.error as Error).message}
        </div>
      )}

      {/* Records table */}
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-800">Payroll Records</h3>
          <span className="text-xs text-gray-400">{formatNumber(batch.total_records)} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                <th className="table-header">Employee ID</th>
                <th className="table-header text-right">Base Salary</th>
                <th className="table-header text-right">Allowances</th>
                <th className="table-header text-right">Deductions</th>
                <th className="table-header text-right">Net Salary</th>
                <th className="table-header">Status</th>
                <th className="table-header">Paid At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {batch.records?.map((r) => (
                <tr
                  key={r.id}
                  className="cursor-pointer hover:bg-blue-50 transition-colors"
                  onClick={() => navigate(`/employees/${r.employee_id}`)}
                >
                  <td className="table-cell font-mono text-xs text-gray-500">emp-{r.employee_id}</td>
                  <td className="table-cell text-right">{formatCurrency(r.base_salary_snapshot)}</td>
                  <td className="table-cell text-right text-green-600">+{formatCurrency(r.allowances_snapshot)}</td>
                  <td className="table-cell text-right text-red-500">-{formatCurrency(r.deductions_snapshot)}</td>
                  <td className="table-cell text-right font-semibold">{formatCurrency(r.net_salary_snapshot)}</td>
                  <td className="table-cell"><RecordStatusBadge status={r.status} /></td>
                  <td className="table-cell text-gray-500 text-xs">
                    {r.paid_at ? formatDateTime(r.paid_at) : '—'}
                  </td>
                </tr>
              ))}
              {(!batch.records || batch.records.length === 0) && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400 text-sm">No records.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
