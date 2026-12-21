import type { Column } from '@/components/board/types'
import NativeSelect from '@/components/native-select'
import { cn } from '@/lib/utils'

const dots: Record<Column['category'], string> = {
    todo: 'bg-muted-foreground',
    in_progress: 'bg-link',
    done: 'bg-success',
}

type Props = {
    label: string
    value: number
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    onChange: (column: number) => void
}

export default function StatusSelect({ label, value, columns, onChange }: Readonly<Props>) {
    const category = columns.find((column) => column.id === value)?.category ?? 'todo'

    return (
        <span className="relative inline-flex max-w-full">
            <i
                aria-hidden="true"
                className={cn(
                    'pointer-events-none absolute top-1/2 left-2.5 z-1 size-2 -translate-y-1/2 rounded-full',
                    dots[category],
                )}
            />
            <NativeSelect
                variant="ghost"
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
                aria-label={label}
                className="[&>select]:pl-6.5"
            >
                {columns.map((column) => (
                    <option key={column.id} value={column.id}>
                        {column.name}
                    </option>
                ))}
            </NativeSelect>
        </span>
    )
}
