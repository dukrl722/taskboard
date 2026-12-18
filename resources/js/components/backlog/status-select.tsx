import type { Column } from '@/components/board/types'
import { cn } from '@/lib/utils'

const tones: Record<Column['category'], string> = {
    todo: 'border-[#cfd7e3] bg-[#e9edf3] text-[#3d4a63] dark:border-[#3b4867] dark:bg-[#27324a] dark:text-[#c5cfe2]',
    in_progress:
        'border-[#a9c4f0] bg-[#dce7fb] text-[#1f4ea3] dark:border-[#2d5bb3] dark:bg-[#183470] dark:text-[#b3cdff]',
    done: 'border-[#b9d8ac] bg-[#e3f0dc] text-[#2f6b2a] dark:border-[#4f7136] dark:bg-[#2c4220] dark:text-[#bfe0a4]',
}

type Props = {
    label: string
    value: number
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    onChange: (column: number) => void
    large?: boolean
}

export default function StatusSelect({ label, value, columns, onChange, large = false }: Readonly<Props>) {
    const category = columns.find((column) => column.id === value)?.category ?? 'todo'

    return (
        <span
            data-large={large || undefined}
            className={cn(
                'relative inline-flex justify-self-start rounded border after:pointer-events-none after:absolute after:top-1/2 after:right-2 after:size-1 after:-translate-y-[70%] after:rotate-45 after:border-r-[1.5px] after:border-b-[1.5px] after:border-current focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-link hover:brightness-108 data-large:after:right-3 data-large:after:size-1.5',
                tones[category],
            )}
        >
            <select
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
                aria-label={label}
                className={cn(
                    '[field-sizing:content] h-5.5 cursor-pointer appearance-none border-0 bg-transparent pr-5.5 pl-1.75 text-xs font-semibold text-inherit outline-0',
                    large && 'h-8 pr-7.5 pl-3 text-sm',
                )}
            >
                {columns.map((column) => (
                    <option key={column.id} value={column.id} className="bg-card font-normal text-foreground">
                        {column.name}
                    </option>
                ))}
            </select>
        </span>
    )
}
