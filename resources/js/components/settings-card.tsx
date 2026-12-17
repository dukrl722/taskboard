import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export default function SettingsCard({ children, className }: Readonly<{ children: ReactNode; className?: string }>) {
    return (
        <section className={cn('space-y-4.5 rounded-lg border border-border bg-card px-6 py-5.5', className)}>
            {children}
        </section>
    )
}
