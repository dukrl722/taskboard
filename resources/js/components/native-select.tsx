import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
    variant?: 'field' | 'ghost'
    compact?: boolean
}

const variants = {
    field: 'border-border bg-background hover:bg-column aria-invalid:border-destructive disabled:cursor-default disabled:opacity-60 disabled:hover:bg-background',
    ghost: 'border-transparent bg-transparent hover:border-border hover:bg-column disabled:cursor-default disabled:pr-2.5 disabled:text-muted-foreground disabled:hover:border-transparent disabled:hover:bg-transparent',
}

export default function NativeSelect({
    variant = 'field',
    compact = false,
    className,
    disabled,
    children,
    ...props
}: Readonly<Props>) {
    return (
        <span
            className={cn(
                'relative inline-flex max-w-full text-foreground',
                variant === 'field' && 'w-full',
                className,
            )}
        >
            <select
                {...props}
                disabled={disabled}
                className={cn(
                    'peer w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border py-0 pr-7 pl-2.5 text-sm font-medium text-inherit focus-visible:border-link focus-visible:shadow-[0_0_0_1px_var(--link)] focus-visible:outline-0 [&>option]:bg-card [&>option]:font-normal',
                    variant === 'ghost' ? 'h-8' : compact ? 'h-8.5' : 'h-10',
                    variants[variant],
                )}
            >
                {children}
            </select>
            <ChevronDown
                aria-hidden="true"
                className={cn(
                    'pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground',
                    variant === 'ghost' && 'peer-disabled:hidden',
                )}
            />
        </span>
    )
}
