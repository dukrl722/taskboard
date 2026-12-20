import type { IssueType } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const types: Record<IssueType, { name: string; color: string; glyph: React.ReactNode }> = {
    story: { name: 'Story', color: '#3f6fc4', glyph: <path d="M2 1h6v8L5 7 2 9z" fill="#fff" /> },
    task: {
        name: 'Task',
        color: '#3c8a9a',
        glyph: <path d="M2 5l2 2 4-4" stroke="#fff" strokeWidth="1.8" fill="none" />,
    },
    bug: { name: 'Bug', color: '#c4574f', glyph: <circle cx="5" cy="5" r="3" fill="#fff" /> },
}

const priorities: Record<1 | 2 | 3, { name: string; label: string; glyph: React.ReactNode }> = {
    3: {
        name: 'High',
        label: 'High priority',
        glyph: <path d="M3 9l4-4 4 4" stroke="#c4574f" strokeWidth="2" fill="none" />,
    },
    2: { name: 'Medium', label: 'Medium priority', glyph: <path d="M3 5h8M3 9h8" stroke="#b8874a" strokeWidth="2" /> },
    1: {
        name: 'Low',
        label: 'Low priority',
        glyph: <path d="M3 5l4 4 4-4" stroke="#6f8cc0" strokeWidth="2" fill="none" />,
    },
}

export const issueTypes = Object.entries(types).map(([value, type]) => ({ value: value as IssueType, name: type.name }))

export const priorityOptions = Object.entries(priorities)
    .map(([value, priority]) => ({ value: value as '1' | '2' | '3', name: priority.name }))
    .reverse()

export function TypeIcon({ type, className }: Readonly<{ type: IssueType; className?: string }>) {
    const { t } = useTrans()

    return (
        <span
            title={t(types[type].name)}
            className={cn('inline-grid size-4 shrink-0 place-items-center rounded-[3px]', className)}
            style={{ background: types[type].color }}
        >
            <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
                {types[type].glyph}
            </svg>
            <span className="sr-only">{t(types[type].name)}</span>
        </span>
    )
}

export function PriorityIcon({ priority }: Readonly<{ priority: 1 | 2 | 3 }>) {
    const { t } = useTrans()

    return (
        <span title={t(priorities[priority].label)}>
            <svg viewBox="0 0 14 14" className="block size-3.5" aria-hidden="true">
                {priorities[priority].glyph}
            </svg>
            <span className="sr-only">{t(priorities[priority].label)}</span>
        </span>
    )
}

const labelColors = ['#3f6fc4', '#3c8a9a', '#6a6fb8', '#5a7fa8', '#4a9ac8', '#64748b']

export const labelColor = (label: string): string => {
    let hash = 0

    for (const character of label) {
        hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0
    }

    return labelColors[hash % labelColors.length]
}

export function Label({ label, className }: Readonly<{ label: string; className?: string }>) {
    return (
        <span
            className={cn('rounded-[3px] px-1.75 text-xs/4.5 font-medium whitespace-nowrap text-foreground', className)}
            style={{ background: `color-mix(in srgb, ${labelColor(label)} 22%, var(--card))` }}
        >
            {label}
        </span>
    )
}
