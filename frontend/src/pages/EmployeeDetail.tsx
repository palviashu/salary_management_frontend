import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeesApi } from '../lib/api/employees'
import { formatCurrency, formatDate } from '../lib/utils'
import { PageLoader } from '../components/ui/Spinner'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import type { EmployeeWithContract } from '../types/api'

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-gray-800">{value ?? '—'}</p>
    </div>
  )
}

export default function EmployeeDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [showContracts, setShowContracts] = useState(false)
  const [showNewContract, setShowNewContract] = useState(false)
  const [contractForm, setContractForm] = useState({
    base_salary: '', allowances: '0', deductions: '0',
    effective_from: new Date().toISOString().slice(0, 10),
    currency: 'USD',
  })
  const [formError, setFormError] = useState('')

  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({ first_name: '', last_name: '', email: '', department: '', country: '' })
  const [editError, setEditError] = useState('')

  function openEdit(emp: EmployeeWithContract) {
    setEditForm({ first_name: emp.first_name, last_name: emp.last_name, email: emp.email, department: emp.department, country: emp.country })
    setEditError('')
    setShowEdit(true)
  }

  const empId = Number(id)

  const { data: emp, isLoading, error } = useQuery({
    queryKey: ['employee', empId],
    queryFn: () => employeesApi.get(empId),
    enabled: !isNaN(empId),
  })

  const { data: contracts } = useQuery({
    queryKey: ['employee-contracts', empId],
    queryFn: () => employeesApi.contracts(empId),
    enabled: showContracts,
  })

  const { data: depts } = useQuery({ queryKey: ['departments'], queryFn: employeesApi.departments, staleTime: Infinity })
  const { data: countries } = useQuery({ queryKey: ['countries'], queryFn: employeesApi.countries, staleTime: Infinity })

  const updateEmployee = useMutation({
    mutationFn: () => employeesApi.update(empId, editForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee', empId] })
      qc.invalidateQueries({ queryKey: ['employees'] })
      setShowEdit(false)
    },
    onError: (e: Error) => setEditError(e.message),
  })

  const deactivate = useMutation({
    mutationFn: () => employeesApi.deactivate(empId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee', empId] })
      qc.invalidateQueries({ queryKey: ['employees'] })
    },
  })

  const addContract = useMutation({
    mutationFn: () =>
      employeesApi.createContract(empId, {
        base_salary: Number(contractForm.base_salary),
        allowances: Number(contractForm.allowances),
        deductions: Number(contractForm.deductions),
        effective_from: contractForm.effective_from,
        currency: contractForm.currency,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee', empId] })
      qc.invalidateQueries({ queryKey: ['employee-contracts', empId] })
      setShowNewContract(false)
      setFormError('')
    },
    onError: (e: Error) => setFormError(e.message),
  })

  if (isLoading) return <PageLoader />
  if (error || !emp) return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">
      Employee not found.
    </div>
  )

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800"
      >
        ← Back to employees
      </button>

      {/* Employee card */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
              {emp.first_name[0]}{emp.last_name[0]}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{emp.first_name} {emp.last_name}</h2>
              <p className="text-sm text-gray-500">{emp.employee_id} · {emp.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => openEdit(emp)}>
              Edit
            </Button>
            {emp.is_active && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowNewContract(true)}
                >
                  + New Contract
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  loading={deactivate.isPending}
                  onClick={() => {
                    if (confirm(`Deactivate ${emp.first_name} ${emp.last_name}?`)) deactivate.mutate()
                  }}
                >
                  Deactivate
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Field label="Department" value={emp.department} />
          <Field label="Country" value={emp.country} />
          <Field label="Status" value={
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${emp.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
              {emp.is_active ? 'Active' : 'Inactive'}
            </span>
          } />
          <Field label="Joined" value={formatDate(emp.created_at)} />
        </div>
      </div>

      {/* Active contract */}
      {emp.contract ? (
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Active Salary Contract</h3>
            <span className="text-xs text-gray-400">Effective {formatDate(emp.contract.effective_from)}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg bg-blue-50 p-4 text-center">
              <p className="text-xs text-blue-600 font-medium">Base Salary</p>
              <p className="mt-1 text-lg font-bold text-blue-800">{formatCurrency(emp.contract.base_salary, emp.contract.currency)}</p>
            </div>
            <div className="rounded-lg bg-green-50 p-4 text-center">
              <p className="text-xs text-green-600 font-medium">Allowances</p>
              <p className="mt-1 text-lg font-bold text-green-800">+{formatCurrency(emp.contract.allowances, emp.contract.currency)}</p>
            </div>
            <div className="rounded-lg bg-red-50 p-4 text-center">
              <p className="text-xs text-red-600 font-medium">Deductions</p>
              <p className="mt-1 text-lg font-bold text-red-800">-{formatCurrency(emp.contract.deductions, emp.contract.currency)}</p>
            </div>
            <div className="rounded-lg bg-gray-50 p-4 text-center border-2 border-gray-200">
              <p className="text-xs text-gray-600 font-medium">Net Salary</p>
              <p className="mt-1 text-lg font-bold text-gray-900">{formatCurrency(emp.contract.net_salary, emp.contract.currency)}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400">Currency: {emp.contract.currency}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-400">
          No active salary contract.{' '}
          {emp.is_active && (
            <button className="text-blue-500 hover:underline" onClick={() => setShowNewContract(true)}>
              Add one now
            </button>
          )}
        </div>
      )}

      {/* Contract history toggle */}
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <button
          className="flex w-full items-center justify-between px-6 py-4 hover:bg-gray-50"
          onClick={() => setShowContracts((v) => !v)}
        >
          <span className="font-semibold text-gray-800">Salary History</span>
          <span className="text-gray-400">{showContracts ? '▲' : '▼'}</span>
        </button>
        {showContracts && (
          <div className="border-t">
            {!contracts ? (
              <div className="p-4 text-center text-gray-400 text-sm">Loading…</div>
            ) : contracts.length === 0 ? (
              <div className="p-4 text-center text-gray-400 text-sm">No contracts on record.</div>
            ) : (
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-header">Effective From</th>
                    <th className="table-header">Base</th>
                    <th className="table-header">Allowances</th>
                    <th className="table-header">Deductions</th>
                    <th className="table-header">Net</th>
                    <th className="table-header">Currency</th>
                    <th className="table-header">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {contracts.map((c) => (
                    <tr key={c.id} className="text-sm">
                      <td className="table-cell">{formatDate(c.effective_from)}</td>
                      <td className="table-cell">{formatCurrency(c.base_salary, c.currency)}</td>
                      <td className="table-cell text-green-600">+{formatCurrency(c.allowances, c.currency)}</td>
                      <td className="table-cell text-red-500">-{formatCurrency(c.deductions, c.currency)}</td>
                      <td className="table-cell font-semibold">{formatCurrency(c.net_salary, c.currency)}</td>
                      <td className="table-cell">{c.currency}</td>
                      <td className="table-cell">
                        {c.is_active
                          ? <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">Active</span>
                          : <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">Past</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Edit employee modal */}
      <Modal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Employee"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowEdit(false)}>Cancel</Button>
            <Button
              loading={updateEmployee.isPending}
              disabled={!editForm.first_name || !editForm.last_name || !editForm.email}
              onClick={() => updateEmployee.mutate()}
            >
              Save Changes
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {editError && (
            <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{editError}</div>
          )}
          {([
            { key: 'first_name', label: 'First Name' },
            { key: 'last_name',  label: 'Last Name' },
            { key: 'email',      label: 'Email' },
          ] as const).map(({ key, label }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <input
                type={key === 'email' ? 'email' : 'text'}
                value={editForm[key]}
                onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
            <select
              value={editForm.department}
              onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select department…</option>
              {depts?.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Country</label>
            <select
              value={editForm.country}
              onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select country…</option>
              {countries?.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </Modal>

      {/* New contract modal */}
      <Modal
        open={showNewContract}
        onClose={() => { setShowNewContract(false); setFormError('') }}
        title="New Salary Contract"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowNewContract(false)}>Cancel</Button>
            <Button loading={addContract.isPending} onClick={() => addContract.mutate()}>
              Save Contract
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{formError}</div>
          )}
          {[
            { key: 'base_salary', label: 'Base Salary', type: 'number', placeholder: '75000' },
            { key: 'allowances', label: 'Allowances', type: 'number', placeholder: '5000' },
            { key: 'deductions', label: 'Deductions', type: 'number', placeholder: '2000' },
            { key: 'effective_from', label: 'Effective From', type: 'date' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                value={contractForm[key as keyof typeof contractForm]}
                onChange={(e) => setContractForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Currency</label>
            <select
              value={contractForm.currency}
              onChange={(e) => setContractForm((f) => ({ ...f, currency: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'SGD'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
