import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie, CartesianGrid, Legend,
} from 'recharts'
import { analyticsApi } from '../lib/api/analytics'
import { formatCurrency, formatNumber } from '../lib/utils'
import { PageLoader } from '../components/ui/Spinner'

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316']

export default function Analytics() {
  const { data: dashboard, isLoading: l1 } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: analyticsApi.dashboard,
    staleTime: 60_000,
  })
  const { data: depts, isLoading: l2 } = useQuery({
    queryKey: ['analytics', 'departments'],
    queryFn: analyticsApi.byDepartment,
    staleTime: 60_000,
  })
  const { data: countries, isLoading: l3 } = useQuery({
    queryKey: ['analytics', 'countries'],
    queryFn: analyticsApi.byCountry,
    staleTime: 60_000,
  })
  const { data: distribution, isLoading: l4 } = useQuery({
    queryKey: ['analytics', 'salary-distribution'],
    queryFn: analyticsApi.salaryDistribution,
    staleTime: 60_000,
  })

  if (l1 || l2 || l3 || l4) return <PageLoader />

  const deptChartData = (depts ?? []).map((d) => ({
    name: d.department,
    total: parseFloat(d.total_net_salary) / 1_000_000,
    avg: parseFloat(d.avg_net_salary) / 1_000,
    count: d.employee_count,
  }))

  const countryChartData = (countries ?? []).map((c) => ({
    name: c.country,
    value: c.employee_count,
    avg: parseFloat(c.avg_net_salary),
  }))

  const distData = (distribution ?? []).map((b) => ({
    name: b.bucket_label,
    count: b.count,
  }))

  return (
    <div className="space-y-8">
      {/* KPI row */}
      {dashboard && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: 'Active Employees', value: formatNumber(dashboard.total_active_employees) },
            { label: 'Total Monthly Payroll', value: formatCurrency(dashboard.total_monthly_payroll) },
            { label: 'Average Salary', value: formatCurrency(dashboard.avg_salary) },
            { label: 'Departments', value: (depts ?? []).length },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl border bg-white p-5 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Salary distribution histogram */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-base font-semibold text-gray-800">Salary Distribution</h2>
        <p className="mb-4 text-xs text-gray-400">Number of employees by annual salary bracket</p>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={distData} margin={{ left: 0, right: 8, top: 4, bottom: 24 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" interval={0} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v.toLocaleString()}`} />
            <Tooltip formatter={(v: number) => [formatNumber(v), 'Employees']} />
            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]}>
              {distData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Department breakdown */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-semibold text-gray-800">Payroll by Department</h2>
          <p className="mb-4 text-xs text-gray-400">Total net payroll in USD millions</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={deptChartData}
              layout="vertical"
              margin={{ left: 70, right: 20, top: 4, bottom: 4 }}
            >
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v.toFixed(1)}M`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
              <Tooltip
                formatter={(v: number) => [`$${v.toFixed(2)}M`, 'Total Payroll']}
                labelFormatter={(l) => `Department: ${l}`}
              />
              <Bar dataKey="total" radius={[0, 4, 4, 0]}>
                {deptChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Country pie chart */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-1 text-base font-semibold text-gray-800">Employees by Country</h2>
          <p className="mb-4 text-xs text-gray-400">Distribution of headcount across countries</p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={countryChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="48%"
                outerRadius={110}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
                fontSize={11}
              >
                {countryChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [formatNumber(v), 'Employees']} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department table */}
      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="font-semibold text-gray-800">Department Breakdown</h2>
        </div>
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr>
              <th className="table-header">Department</th>
              <th className="table-header text-right">Headcount</th>
              <th className="table-header text-right">Avg Salary</th>
              <th className="table-header text-right">Total Payroll</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(depts ?? []).map((d) => (
              <tr key={d.department}>
                <td className="table-cell font-medium text-gray-800">{d.department}</td>
                <td className="table-cell text-right">{formatNumber(d.employee_count)}</td>
                <td className="table-cell text-right">{formatCurrency(d.avg_net_salary)}</td>
                <td className="table-cell text-right font-semibold text-green-700">
                  {formatCurrency(d.total_net_salary)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
