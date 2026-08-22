import React from 'react'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse bg-white/[0.04] rounded ${className}`} />
  )
}

export function CardSkeleton() {
  return (
    <div className="p-6 rounded-2xl border border-white/[0.06] bg-brand-surface/40 space-y-4">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-1/2" />
      <div className="space-y-2 pt-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
    </div>
  )
}

export function ChartSkeleton() {
  return (
    <div className="p-6 rounded-2xl border border-white/[0.06] bg-brand-surface/40 space-y-4">
      <Skeleton className="h-4 w-1/4" />
      <div className="h-64 flex items-end gap-3 pt-4">
        <Skeleton className="h-[20%] w-full" />
        <Skeleton className="h-[45%] w-full" />
        <Skeleton className="h-[75%] w-full" />
        <Skeleton className="h-[30%] w-full" />
        <Skeleton className="h-[90%] w-full" />
        <Skeleton className="h-[60%] w-full" />
      </div>
    </div>
  )
}

export function ListSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="p-4 rounded-xl border border-white/[0.04] bg-[#1B2430]/40 flex items-center justify-between"
        >
          <div className="space-y-2 w-1/3">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-2 w-1/2" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}




