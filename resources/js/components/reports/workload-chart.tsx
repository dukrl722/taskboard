import { useState } from 'react'

import type { Tip } from '@/components/reports/chart-kit'
import {
    axisText,
    ChartCard,
    ChartTooltip,
    DataTable,
    Legend,
    niceScale,
    series,
    ticks,
    useWidth,
    valueText,
} from '@/components/reports/chart-kit'
import type { Report } from '@/components/reports/types'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const statuses = ['To do', 'In progress', 'Done']

const descriptions = {
    points: {
        board: 'Story points per person on the board, by status.',
        sprint: 'Story points per person in the sprint, by status.',
    },
    items: {
        board: 'Items per person on the board, by status.',
        sprint: 'Items per person in the sprint, by status.',
    },
}

const roundedEnd = (x: number, y: number, width: number, height: number, radius: number): string =>
    `M${x} ${y}h${width - radius}a${radius} ${radius} 0 0 1 ${radius} ${radius}v${height - 2 * radius}a${radius} ${radius} 0 0 1 ${-radius} ${radius}h${-(width - radius)}z`

export default function WorkloadChart({
    workload,
    kanban,
}: Readonly<{ workload: Report['workload']; kanban: boolean }>) {
    const { t, choice } = useTrans()
    const [ref, width] = useWidth<HTMLDivElement>()
    const [measure, setMeasure] = useState<'points' | 'items'>('points')
    const [tip, setTip] = useState<Tip | null>(null)

    const unit = (value: number) =>
        measure === 'points' ? choice(':count pt', ':count pts', value) : choice(':count item', ':count items', value)
    const people = workload
        .map((person) => ({ name: person.name ?? t('Unassigned'), values: person[measure] }))
        .map((person) => ({ ...person, total: person.values.reduce((sum, value) => sum + value, 0) }))
        .filter((person) => person.total > 0)

    const chart = () => {
        const fullWidth = Math.max(width, 300)
        const [left, right, top, rowHeight, barHeight] = [Math.min(150, fullWidth * 0.3), 56, 6, 36, 18]
        const height = top + people.length * rowHeight + 26
        const plotWidth = fullWidth - left - right
        const { max, step } = niceScale(Math.max(...people.map((person) => person.total)))
        const x = (value: number) => left + (value / max) * plotWidth

        return (
            <svg
                width={fullWidth}
                height={height}
                className="block overflow-visible"
                role="img"
                aria-label={t('Workload by person')}
            >
                {ticks(max, step).map((value) => (
                    <g key={value}>
                        <line x1={x(value)} x2={x(value)} y1={top} y2={height - 26} className="stroke-border" />
                        <text x={x(value)} y={height - 8} textAnchor="middle" className={axisText}>
                            {value}
                        </text>
                    </g>
                ))}
                {people.map((person, row) => {
                    const center = top + row * rowHeight + rowHeight / 2
                    const filled = [0, 1, 2].filter((status) => person.values[status] > 0)
                    const last = filled.at(-1)
                    let start = left

                    return (
                        <g key={person.name}>
                            <text x={left - 10} y={center + 4} textAnchor="end" className="fill-foreground text-[13px]">
                                {person.name}
                            </text>
                            {filled.map((status) => {
                                const segment = (person.values[status] / max) * plotWidth
                                const drawn = Math.max(1, status === last ? segment : segment - 2)
                                const from = start
                                start += segment
                                const show = (event: React.MouseEvent) =>
                                    setTip({
                                        x: event.clientX,
                                        y: event.clientY,
                                        title: person.name,
                                        rows: [
                                            {
                                                label: t(statuses[status]),
                                                value: unit(person.values[status]),
                                                color: series(status),
                                            },
                                            { label: t('Total'), value: unit(person.total) },
                                        ],
                                    })

                                return status === last ? (
                                    <path
                                        key={status}
                                        d={roundedEnd(
                                            from,
                                            center - barHeight / 2,
                                            drawn,
                                            barHeight,
                                            Math.min(4, drawn / 2),
                                        )}
                                        fill={series(status)}
                                        onMouseMove={show}
                                        onMouseLeave={() => setTip(null)}
                                    />
                                ) : (
                                    <rect
                                        key={status}
                                        x={from}
                                        y={center - barHeight / 2}
                                        width={drawn}
                                        height={barHeight}
                                        fill={series(status)}
                                        onMouseMove={show}
                                        onMouseLeave={() => setTip(null)}
                                    />
                                )
                            })}
                            <text x={x(person.total) + 8} y={center + 4} className={valueText}>
                                {person.total}
                            </text>
                        </g>
                    )
                })}
            </svg>
        )
    }

    return (
        <ChartCard
            title={t('Workload')}
            description={t(descriptions[measure][kanban ? 'board' : 'sprint'])}
            action={
                <fieldset className="m-0 inline-flex shrink-0 gap-0.5 rounded-md border border-border p-0.5">
                    <legend className="sr-only">{t('Measure')}</legend>
                    {(['points', 'items'] as const).map((option) => (
                        <button
                            key={option}
                            type="button"
                            aria-pressed={measure === option}
                            data-test={`workload-${option}`}
                            onClick={() => setMeasure(option)}
                            className={cn(
                                'min-h-7 rounded px-2.5 text-sm text-muted-foreground capitalize hover:text-foreground',
                                measure === option && 'bg-muted font-semibold text-foreground',
                            )}
                        >
                            {t(option === 'points' ? 'Points' : 'Items')}
                        </button>
                    ))}
                </fieldset>
            }
        >
            {people.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {measure === 'points' ? t('No story points estimated yet.') : t('No items yet.')}
                </p>
            ) : (
                <>
                    <Legend items={statuses.map((status, index) => ({ label: t(status), color: series(index) }))} />
                    <div ref={ref} data-test="workload-chart">
                        {width > 0 && chart()}
                    </div>
                    <ChartTooltip tip={tip} />
                    <DataTable
                        head={[t('Person'), ...statuses.map((status) => t(status)), t('Total')]}
                        rows={people.map((person) => [person.name, ...person.values, person.total])}
                    />
                </>
            )}
        </ChartCard>
    )
}
