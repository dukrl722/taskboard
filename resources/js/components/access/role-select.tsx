import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & {
    options: { value: string; label: string }[]
    onChange: (value: string) => void
}

export default function RoleSelect({ options, onChange, disabled, className, ...props }: Readonly<Props>) {
    return (
        <span className={cn('relative inline-flex max-w-full', className)}>
            <select
                {...props}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
                className="h-8 max-w-full min-w-0 cursor-pointer appearance-none truncate rounded-md border border-transparent bg-transparent py-0 pr-7 pl-2.5 text-sm font-medium text-foreground hover:border-border hover:bg-column focus-visible:border-link focus-visible:shadow-[0_0_0_1px_var(--link)] focus-visible:outline-0 disabled:cursor-default disabled:pr-2.5 disabled:text-muted-foreground disabled:hover:border-transparent disabled:hover:bg-transparent [&>option]:bg-card [&>option]:font-normal"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {!disabled && (
                <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-muted-foreground"
                />
            )}
        </span>
    )
}
