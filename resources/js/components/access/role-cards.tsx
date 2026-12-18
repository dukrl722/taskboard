import type { LucideIcon } from 'lucide-react'
import { Ban, Check, Crown, Eye, Pencil, ShieldCheck, User } from 'lucide-react'

import { cn } from '@/lib/utils'

export type RoleOption = {
    value: string
    label: string
    description: string
}

const accountIcons: Record<string, LucideIcon> = { member: User, admin: Crown }
const projectIcons: Record<string, LucideIcon> = { '': Ban, viewer: Eye, member: Pencil, admin: ShieldCheck }

type Props = {
    name: string
    label: string
    options: RoleOption[]
    value: string
    onChange: (value: string) => void
    kind: 'account' | 'project'
    compact?: boolean
    disabled?: boolean
    className?: string
}

export default function RoleCards({
    name,
    label,
    options,
    value,
    onChange,
    kind,
    compact = false,
    disabled = false,
    className,
}: Readonly<Props>) {
    const icons = kind === 'account' ? accountIcons : projectIcons

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn(
                'grid gap-2',
                compact
                    ? 'grid-cols-4 gap-1.5 max-[540px]:grid-cols-2'
                    : 'grid-cols-[repeat(auto-fit,minmax(150px,1fr))]',
                className,
            )}
        >
            {options.map((option) => {
                const Icon = icons[option.value] ?? User
                const none = option.value === ''

                return (
                    <label
                        key={option.value}
                        className={cn(
                            'group relative cursor-pointer rounded-lg border border-border bg-card text-foreground hover:border-muted-foreground has-checked:border-link has-checked:bg-link/8 has-checked:shadow-[0_0_0_1px_var(--link)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-link has-disabled:cursor-default has-disabled:opacity-65 has-disabled:hover:border-border',
                            compact ? 'flex items-center gap-1.75 rounded-md px-2 py-1.5' : 'grid gap-1 p-3 pr-8',
                            none &&
                                'has-checked:border-muted-foreground has-checked:bg-column has-checked:shadow-[0_0_0_1px_var(--muted-foreground)]',
                        )}
                        data-test={`role-${name}-${option.value || 'none'}`}
                    >
                        <input
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={value === option.value}
                            disabled={disabled}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid shrink-0 place-items-center rounded-md bg-column text-muted-foreground group-has-checked:bg-link group-has-checked:text-white',
                                compact ? 'size-5.5 rounded-[5px]' : 'mb-1 size-7',
                                none && 'group-has-checked:bg-muted-foreground group-has-checked:text-card',
                            )}
                        >
                            <Icon className={compact ? 'size-3.25' : 'size-4'} />
                        </span>
                        <b className={cn('font-semibold', compact ? 'truncate text-[13px] font-medium' : 'text-sm')}>
                            {option.label}
                        </b>
                        {!compact && (
                            <small className="text-xs/[1.4] text-muted-foreground">{option.description}</small>
                        )}
                        {!compact && (
                            <span
                                aria-hidden="true"
                                className="absolute top-2.5 right-2.5 hidden size-4.5 place-items-center rounded-full bg-link text-white group-has-checked:grid"
                            >
                                <Check className="size-3" strokeWidth={3} />
                            </span>
                        )}
                    </label>
                )
            })}
        </div>
    )
}
