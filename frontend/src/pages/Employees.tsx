import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeesApi } from '../lib/api/employees'
import { formatDate } from '../lib/utils'
import { PageLoader } from '../components/ui/Spinner'
import Pagination from '../components/ui/Pagination'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'

type SortDir = 'asc' | 'desc'

const EMPTY_FORM = {
  employee_id: '',
  first_name: '',
  last_name: '',
  email: '',
  department: '',
  country: '',
}

export default function Employees() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [showAdd, setShowAdd] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_FORM)
  const [addError, setAddError] = useState('')

  const createEmployee = useMutation({
    mutationFn: () => employeesApi.create(addForm),
    onSuccess: (emp) => {
      qc.invalidateQueries({ queryKey: ['employees'] })
      setShowAdd(false)
      setAddForm(EMPTY_FORM)
      setAddError('')
      navigate(`/employees/${emp.id}`)
    },
    onError: (e: Error) => setAddError(e.message),
  })

  const search     = params.get('search') ?? ''
  const department = params.get('department') ?? ''
  const country    = params.get('country') ?? ''
  const isActive   = params.get('is_active')
  const page       = Number(params.get('page') ?? '1')
  const sortBy     = params.get('sort_by') ?? 'last_name'
  const sortDir    = (params.get('sort_dir') ?? 'asc') as SortDir

  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => { setSearchInput(search) }, [search])

  // debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setParams((p) => {
        const next = new URLSearchParams(p)
        if (searchInput) next.set('search', searchInput)
        else next.delete('search')
        next.set('page', '1')
        return next
      })
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput, setParams])

  const { data: depts } = useQuery({ queryKey: ['departments'], queryFn: employeesApi.departments, staleTime: Infinity })
  const { data: countries } = useQuery({ queryKey: ['countries'], queryFn: employeesApi.countries, staleTime: Infinity })

  const queryParams = {
    search: search || undefined,
    department: department || undefined,
    country: country || undefined,
    is_active: isActive === null ? undefined : isActive === 'true',
    page,
    page_size: 20,
    sort_by: sortBy,
    sort_dir: sortDir,
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ['employees', queryParams],
    queryFn: () => employeesApi.list(queryParams),
    placeholderData: (prev) => prev,
  })

  function setParam(key: string, value: string | null) {
    setParams((p) => {
      const next = new URLSearchParams(p)
      if (value) next.set(key, value)
      else next.delete(key)
      next.set('page', '1')
      return next
    })
  }

  function toggleSort(col: string) {
    const newDir: SortDir = sortBy === col && sortDir === 'asc' ? 'desc' : 'asc'
    setParams((p) => {
      const next = new URLSearchParams(p)
      next.set('sort_by', col)
      next.set('sort_dir', newDir)
      next.set('page', '1')
      return next
    })
  }

  function SortIcon({ col }: { col: string }) {
    if (sortBy !== col) return <span className="ml-1 text-gray-300">↕</span>
    return <span className="ml-1 text-blue-600">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <div className="space-y-5">
      {/* Filters + Add button */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="h-9 rounded-lg border border-gray-300 px-3 text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 w-56"
          placeholder="Search name, email, ID…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <select
          className="h-9 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
          value={department}
          onChange={(e) => setParam('department', e.target.value || null)}
        >
          <option value="">All Departments</option>
          {depts?.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          className="h-9 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
          value={country}
          onChange={(e) => setParam('country', e.target.value || null)}
        >
          <option value="">All Countries</option>
          {countries?.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          className="h-9 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none"
          value={isActive ?? ''}
          onChange={(e) => setParam('is_active', e.target.value || null)}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        {(search || department || country || isActive) && (
          <Button variant="ghost" size="sm" onClick={() => setParams({})}>
            Clear filters
          </Button>
        )}

        <Button className="ml-auto" onClick={() => { setShowAdd(true); setAddError('') }}>
          + Add Employee
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {isLoading && !data ? (
          <PageLoader />
        ) : error ? (
          <div className="p-8 text-center text-red-600">{(error as Error).message}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      { key: 'employee_id', label: 'ID' },
                      { key: 'last_name',   label: 'Name' },
                      { key: 'email',       label: 'Email' },
                      { key: 'department',  label: 'Department' },
                      { key: 'country',     label: 'Country' },
                    ].map(({ key, label }) => (
                      <th
                        key={key}
                        className="table-header cursor-pointer select-none hover:text-gray-800"
                        onClick={() => toggleSort(key)}
                      >
                        {label}<SortIcon col={key} />
                      </th>
                    ))}
                    <th className="table-header">Status</th>
                    <th className="table-header">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data?.items.map((emp) => (
                    <tr
                      key={emp.id}
                      onClick={() => navigate(`/employees/${emp.id}`)}
                      className="cursor-pointer hover:bg-blue-50 transition-colors"
                    >
                      <td className="table-cell font-mono text-xs text-gray-500">{emp.employee_id}</td>
                      <td className="table-cell font-medium text-gray-900">
                        {emp.first_name} {emp.last_name}
                      </td>
                      <td className="table-cell text-gray-500">{emp.email}</td>
                      <td className="table-cell">{emp.department}</td>
                      <td className="table-cell">{emp.country}</td>
                      <td className="table-cell">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${emp.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {emp.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="table-cell text-gray-500">{formatDate(emp.created_at)}</td>
                    </tr>
                  ))}
                  {data?.items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-gray-400">
                        No employees match your filters
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {data && data.total_pages > 1 && (
              <Pagination
                page={data.page}
                totalPages={data.total_pages}
                total={data.total}
                pageSize={data.page_size}
                onPageChange={(p) => setParams((prev) => { const next = new URLSearchParams(prev); next.set('page', String(p)); return next })}
              />
            )}
          </>
        )}
      </div>

      {data && (
        <p className="text-xs text-gray-400">{data.total.toLocaleString()} employees total</p>
      )}

      <Modal
        open={showAdd}
        onClose={() => { setShowAdd(false); setAddError('') }}
        title="Add Employee"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button
              loading={createEmployee.isPending}
              disabled={!addForm.employee_id || !addForm.first_name || !addForm.last_name || !addForm.email || !addForm.department || !addForm.country}
              onClick={() => createEmployee.mutate()}
            >
              Add Employee
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {addError && (
            <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">{addError}</div>
          )}
          {([
            { key: 'employee_id', label: 'Employee ID', placeholder: 'EMP-001' },
            { key: 'first_name',  label: 'First Name',  placeholder: 'Jane' },
            { key: 'last_name',   label: 'Last Name',   placeholder: 'Doe' },
            { key: 'email',       label: 'Email',       placeholder: 'jane.doe@company.com' },
          ] as const).map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <input
                type={key === 'email' ? 'email' : 'text'}
                placeholder={placeholder}
                value={addForm[key]}
                onChange={(e) => setAddForm((f) => ({ ...f, [key]: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
            <select
              value={addForm.department}
              onChange={(e) => setAddForm((f) => ({ ...f, department: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select department…</option>
              {depts?.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Country</label>
            <select
              value={addForm.country}
              onChange={(e) => setAddForm((f) => ({ ...f, country: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Select country…</option>
              {countries?.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
