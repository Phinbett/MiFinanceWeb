import { cn } from '@/utils/cn'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-black/8', className)}
    />
  )
}

export function StatCardSkeleton() {
  return (
    <div className="bg-white rounded-xl p-5 border border-[var(--border)] shadow-[0_1px_4px_var(--shadow)]">
      <Skeleton className="h-4 w-24 mb-3" />
      <Skeleton className="h-8 w-32 mb-2" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}
