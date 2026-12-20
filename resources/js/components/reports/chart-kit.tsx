import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'

import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type Tip = {
    x: number
    y: number
    title: string
    rows: { label: string; value: string; color?: string; dashed?: boolean }[]
}

export const series = (index: number): string => (index < 6 ? `var(--chart-${index + 1})` : 'var(--muted-foreground)')

export function dayLabel(date: string, intl: string): string {
    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day).toLocaleDateString(intl, { month: 'short', day: 'numeric' })
}

export function niceScale(top: number): { max: number; step: number } {
    if (top <= 0) {
        return { max: 4, step: 1 }
    }

    const raw = top / 4
    const power = 10 ** Math.floor(Math.log10(raw))
    const step = [1, 2, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= raw) ?? power * 10

    return { max: Math.ceil(top / step) * step, step }
}

export function ticks(max: number, step: number): number[] {
    return Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step)
}

export function dayTicks(count: number, width: number): number[] {
    if (count < 2) {
        return [0]
    }

    const fit = Math.max(2, Math.floor(width / 58) + 1)
    const every = Math.max(1, Math.ceil(count / 6), Math.ceil((count - 1) / (fit - 1)))
    const picked: number[] = []

    for (let index = 0; index < count; index += every) {
        picked.push(index)
    }

    if (picked.at(-1) !== count - 1) {
        if (picked.length > 1 && count - 1 - (picked.at(-1) ?? 0) < every) {
            picked.pop()
        }

        picked.push(count - 1)
    }

    return picked
}

export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
    const ref = useRef<T>(null)
    const [width, setWidth] = useState(0)

    useLayoutEffect(() => {
        const element = ref.current

        if (!element) {
            return
        }

        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
        observer.observe(element)

        return () => observer.disconnect()
    }, [])

    return [ref, width]
}

export function nearest(positions: number[], x: number): number {
    return positions.reduce(
        (best, position, index) => (Math.abs(position - x) < Math.abs(positions[best] - x) ? index : best),
        0,
    )
}

export function Swatch({ color, dashed }: Readonly<{ color?: string; dashed?: boolean }>) {
    return dashed ? (
        <i className="h-0 w-3.5 shrink-0 border-t-[1.5px] border-dashed border-muted-foreground" />
    ) : (
        <i className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
    )
}

export function Legend({ items }: Readonly<{ items: { label: string; color?: string; dashed?: boolean }[] }>) {
    return (
        <div className="mb-1.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
            {items.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                    <Swatch color={item.color} dashed={item.dashed} />
                    {item.label}
                </span>
            ))}
        </div>
    )
}

export function ChartTooltip({ tip }: Readonly<{ tip: Tip | null }>) {
    const ref = useRef<HTMLDivElement>(null)
    const [place, setPlace] = useState({ left: 0, top: 0 })

    useLayoutEffect(() => {
        if (!tip || !ref.current) {
            return
        }

        const { width, height } = ref.current.getBoundingClientRect()
        const left = tip.x + 14 + width > window.innerWidth - 8 ? tip.x - width - 14 : tip.x + 14
        const top = tip.y + 14 + height > window.innerHeight - 8 ? tip.y - height - 14 : tip.y + 14
        setPlace({ left, top })
    }, [tip])

    if (!tip) {
        return null
    }

    return (
        <div
            ref={ref}
            role="tooltip"
            className="pointer-events-none fixed z-50 min-w-42 rounded-lg border border-border bg-card px-2.5 py-2 text-xs shadow-lg"
            style={place}
        >
            <b className="mb-1 block text-[13px]">{tip.title}</b>
            {tip.rows.map((row) => (
                <div key={row.label} className="flex items-center gap-2 leading-relaxed text-muted-foreground">
                    {(row.color ?? row.dashed) && <Swatch color={row.color} dashed={row.dashed} />}
                    {row.label}
                    <em className="ml-auto pl-3.5 font-semibold text-foreground not-italic">{row.value}</em>
                </div>
            ))}
        </div>
    )
}

export function DataTable({ head, rows }: Readonly<{ head: string[]; rows: (string | number)[][] }>) {
    const { t } = useTrans()

    return (
        <details className="mt-2.5 text-sm">
            <summary className="w-fit cursor-pointer text-link">{t('Show data')}</summary>
            <div className="mt-2 max-h-72 overflow-auto">
                <table className="w-full border-collapse tabular-nums">
                    <thead>
                        <tr>
                            {head.map((label) => (
                                <th
                                    key={label}
                                    scope="col"
                                    className="sticky top-0 border-b border-border bg-card px-2.5 py-1 text-right font-semibold whitespace-nowrap text-muted-foreground first:text-left"
                                >
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={String(row[0])}>
                                {row.map((value, index) => (
                                    <td
                                        key={head[index]}
                                        className="border-b border-border px-2.5 py-1 text-right whitespace-nowrap first:text-left"
                                    >
                                        {value}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </details>
    )
}

export function ChartCard({
    title,
    description,
    action,
    className,
    children,
}: Readonly<{ title: string; description: string; action?: ReactNode; className?: string; children: ReactNode }>) {
    return (
        <section className={cn('rounded-lg border border-border bg-card px-6 py-5.5', className)}>
            <div className="mb-3 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
                </div>
                {action}
            </div>
            {children}
        </section>
    )
}

export const axisText = 'fill-muted-foreground text-xs'
export const valueText = 'fill-foreground text-xs font-semibold'
