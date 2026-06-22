import { classNames } from '../../lib/utils'

type BadgeVariant = 'green' | 'blue' | 'yellow' | 'red' | 'gray' | 'purple'

const variants: Record<BadgeVariant, string> = {
  green:  'bg-green-100 text-green-800',
  blue:   'bg-blue-100 text-blue-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  red:    'bg-red-100 text-red-800',
  gray:   'bg-gray-100 text-gray-600',
  purple: 'bg-purple-100 text-purple-800',
}

interface BadgeProps {
  children: React.ReactNode
  variant?: BadgeVariant
  className?: string
}

export default function Badge({ children, variant = 'gray', className }: BadgeProps) {
  return (
    <span
      className={classNames(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

export function BatchStatusBadge({ status }: { status: string }) {
  const map: Record<string, BadgeVariant> = {
    PAID: 'green',
    DRAFT: 'blue',
    PROCESSING: 'yellow',
    FAILED: 'red',
  }
  return <Badge variant={map[status] ?? 'gray'}>{status}</Badge>
}

export function RecordStatusBadge({ status }: { status: string }) {
  const map: Record<string, BadgeVariant> = {
    SUCCESS: 'green',
    PENDING: 'yellow',
    FAILED: 'red',
  }
  return <Badge variant={map[status] ?? 'gray'}>{status}</Badge>
}
