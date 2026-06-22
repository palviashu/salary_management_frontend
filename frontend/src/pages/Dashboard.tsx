import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { analyticsApi } from '../lib/api/analytics'
import { formatCurrency, formatNumber } from '../lib/utils'
import { BatchStatusBadge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'

const PIE_COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316']

function StatCard({
  label, value, sub, color = 'blue',
}: { label: string; value: string | number; sub?: string; color?: string }) {
  const accent: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
    orange: 'bg-orange-50 text-orange-700',
  }
  return (
    <div className="stat-card">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent[color].split(' ')[1]}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: analyticsApi.dashboard,
    staleTime: 60_000,
  })

  if (isLoading) return <PageLoader />
  if (error) return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">
      Failed to load dashboard: {(error as Error).message}
    </div>
  )
  if (!data) return null

  const deptData = data.department_breakdown
    .slice(0, 10)
    .map((d) => ({ name: d.department, payroll: parseFloat(d.total_net_salary) / 1_000 }))

  const countryData = data.country_breakdown.map((c) => ({
    name: c.country,
    value: c.employee_count,
  }))

  return (
    <div className="space-y-8">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <StatCard
          label="Active Employees"
          value={formatNumber(data.total_active_employees)}
          sub={`${data.total_inactive_employees} inactive`}
          color="blue"
        />
        <StatCard
          label="Monthly Payroll"
          value={formatCurrency(data.total_monthly_payroll)}
          sub="total net across all employees"
          color="green"
        />
        <StatCard
          label="Average Salary"
          value={formatCurrency(data.avg_salary)}
          sub="per active employee"
          color="purple"
        />
        <div className="stat-card">
          <p className="text-sm font-medium text-gray-500">Latest Batch</p>
          <div className="mt-2 flex items-center gap-2">
            {data.latest_batch_status ? (
              <>
                <BatchStatusBadge status={data.latest_batch_status} />
                {data.latest_batch_id && (
                  <Link
                    to={`/payroll/${data.latest_batch_id}`}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View →
                  </Link>
                )}
              </>
            ) : (
              <span className="text-sm text-gray-400">No batches yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Department bar chart (3/5 width) */}
        <div className="lg:col-span-3 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-gray-800">
            Payroll by Department (USD thousands)
          </h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={deptData} margin={{ left: 0, right: 8, top: 4, bottom: 24 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}k`} />
              <Tooltip formatter={(v: number) => [`$${v.toFixed(0)}k`, 'Payroll']} />
              <Bar dataKey="payroll" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Country pie chart (2/5 width) */}
        <div className="lg:col-span-2 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-gray-800">Employees by Country</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={countryData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                outerRadius={90}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
                fontSize={11}
              >
                {countryData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v: number) => [formatNumber(v), 'Employees']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
