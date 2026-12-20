import type { Epic, EpicColor, Filters, Issue } from '@/components/board/types'
import { cn } from '@/lib/utils'

export const epicColors: { value: EpicColor; name: string; hex: string }[] = [
    { value: 'purple', name: 'Purple', hex: '#8e3fa6' },
    { value: 'blue', name: 'Blue', hex: '#0b7fb3' },
    { value: 'green', name: 'Green', hex: '#2f7d46' },
    { value: 'amber', name: 'Amber', hex: '#b7791f' },
    { value: 'pink', name: 'Pink', hex: '#c23d68' },
    { value: 'indigo', name: 'Indigo', hex: '#4b4fd6' },
]

export const epicHex = (color: EpicColor): string =>
    epicColors.find((option) => option.value === color)?.hex ?? epicColors[0].hex

export const matchesEpic = (issue: Issue, epic: Filters['epic']): boolean =>
    epic === null || (epic === 'none' ? issue.epic_id === null : issue.epic_id === epic)

export function EpicSquare({ color, className }: Readonly<{ color: EpicColor; className?: string }>) {
    return (
        <span
            aria-hidden="true"
            className={cn('inline-block size-2.5 shrink-0 rounded-[3px]', className)}
            style={{ background: epicHex(color) }}
        />
    )
}

export function EpicTag({ epic, className }: Readonly<{ epic: Epic; className?: string }>) {
    return (
        <span
            className={cn(
                'inline-flex max-w-40 items-center gap-1 rounded-[3px] px-1.5 text-xs/4.5 font-medium whitespace-nowrap text-foreground',
                className,
            )}
            style={{ background: `color-mix(in srgb, ${epicHex(epic.color)} 16%, var(--card))` }}
            data-test="epic-tag"
        >
            <EpicSquare color={epic.color} className="size-2" />
            <span className="truncate">{epic.name}</span>
        </span>
    )
}
