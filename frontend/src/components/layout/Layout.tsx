import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'

const titles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/employees': 'Employees',
  '/payroll': 'Payroll Batches',
  '/analytics': 'Analytics',
}

function getTitle(pathname: string): string {
  if (pathname.startsWith('/employees/')) return 'Employee Detail'
  if (pathname.startsWith('/payroll/')) return 'Batch Detail'
  return titles[pathname] ?? 'Salary Management'
}

export default function Layout() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="ml-60 flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center border-b bg-white px-8 shadow-sm">
          <h1 className="text-lg font-semibold text-gray-800">{getTitle(pathname)}</h1>
        </header>
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
