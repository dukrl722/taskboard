import { useState } from 'react'

import type { Tip } from '@/components/reports/chart-kit'
import {
    axisText,
    ChartCard,
    ChartTooltip,
    DataTable,
    dayLabel,
    dayTicks,
    Legend,
    nearest,
    niceScale,
    series,
    ticks,
    useWidth,
    valueText,
} from '@/components/reports/chart-kit'
import type { Report } from '@/components/reports/types'
import { useTrans } from '@/lib/i18n'

export default function FlowChart({
    days,
    span,
    columns,
    flow,
}: Readonly<{ days: string[]; span: number; columns: Report['columns']; flow: number[][] }>) {
    const { t, intl } = useTrans()
    const [ref, width] = useWidth<HTMLDivElement>()
    const [hover, setHover] = useState<number | null>(null)
    const [tip, setTip] = useState<Tip | null>(null)

    const chart = () => {
        const height = 270
        const [left, right, top, bottom] = [40, 130, 10, 30]
        const plotWidth = Math.max(width, 300) - left - right
        const plotHeight = height - top - bottom
        const { max, step } = niceScale(Math.max(1, ...flow.map((day) => day.reduce((sum, count) => sum + count, 0))))
        const x = (index: number) => left + (span > 1 ? (index * plotWidth) / (span - 1) : plotWidth / 2)
        const y = (value: number) => top + plotHeight * (1 - value / max)
        const indexes = flow.length > 1 ? flow.map((_, index) => index) : [0, 0]
        const xs = flow.length > 1 ? indexes.map(x) : [x(0), x(0) + (span > 1 ? plotWidth / (span - 1) : 0) + 1]
        const positions = flow.map((_, index) => x(index))
        const lower = indexes.map(() => 0)
        const bands = []

        for (let column = columns.length - 1; column >= 0; column--) {
            const upper = indexes.map((day, position) => lower[position] + flow[day][column])
            const topEdge = xs.map((position, index) => `${position},${y(upper[index])}`)
            const bottomEdge = xs.map((position, index) => `${position},${y(lower[index])}`).reverse()
            const labelY = (y(lower.at(-1) ?? 0) + y(upper.at(-1) ?? 0)) / 2
            const tall = y(lower.at(-1) ?? 0) - y(upper.at(-1) ?? 0) >= 19

            bands.push({
                column,
                area: `${topEdge.join(' ')} ${bottomEdge.join(' ')}`,
                edge: topEdge.join(' '),
                labelY,
                tall,
            })
            upper.forEach((value, index) => (lower[index] = value))
        }

        const move = (event: React.MouseEvent<SVGRectElement>) => {
            const offset = event.clientX - event.currentTarget.getBoundingClientRect().left + left

            if (offset < left - 10 || offset > left + plotWidth + 10) {
                setHover(null)
                setTip(null)

                return
            }

            const index = nearest(positions, offset)
            setHover(index)
            setTip({
                x: event.clientX,
                y: event.clientY,
                title: dayLabel(days[index], intl),
                rows: columns.map((column, position) => ({
                    label: column.name,
                    value: String(flow[index][position]),
                    color: series(position),
                })),
            })
        }

        return (
            <svg
                width={Math.max(width, 300)}
                height={height}
                className="block overflow-visible"
                role="img"
                aria-label={t('Cumulative flow by column')}
            >
                {ticks(max, step).map((value) => (
                    <g key={value}>
                        <line x1={left} x2={left + plotWidth} y1={y(value)} y2={y(value)} className="stroke-border" />
                        <text x={left - 8} y={y(value) + 4} textAnchor="end" className={axisText}>
                            {value}
                        </text>
                    </g>
                ))}
                {dayTicks(span, plotWidth).map((index) => (
                    <text key={index} x={x(index)} y={height - 8} textAnchor="middle" className={axisText}>
                        {dayLabel(days[index], intl)}
                    </text>
                ))}
                {bands.map((band) => (
                    <polygon key={band.column} points={band.area} fill={series(band.column)} />
                ))}
                {bands.map((band) => (
                    <polyline
                        key={band.column}
                        points={band.edge}
                        fill="none"
                        className="stroke-card"
                        strokeWidth={2}
                        strokeLinejoin="round"
                    />
                ))}
                {bands
                    .filter((band) => band.tall)
                    .map((band) => (
                        <text key={band.column} x={(xs.at(-1) ?? 0) + 8} y={band.labelY + 4} className={valueText}>
                            {columns[band.column].name} {flow.at(-1)?.[band.column]}
                        </text>
                    ))}
                {hover !== null && (
                    <line
                        x1={x(hover)}
                        x2={x(hover)}
                        y1={top}
                        y2={top + plotHeight}
                        className="stroke-muted-foreground"
                    />
                )}
                <rect
                    x={left}
                    y={top}
                    width={plotWidth}
                    height={plotHeight}
                    fill="transparent"
                    onMouseMove={move}
                    onMouseLeave={() => {
                        setHover(null)
                        setTip(null)
                    }}
                />
            </svg>
        )
    }

    return (
        <ChartCard
            title={t('Cumulative flow')}
            description={t(
                'Items in each column at the end of every day. A band that keeps widening shows where work is piling up.',
            )}
        >
            <Legend items={columns.map((column, index) => ({ label: column.name, color: series(index) }))} />
            <div ref={ref} data-test="flow-chart">
                {width > 0 && flow.length > 0 && chart()}
            </div>
            <ChartTooltip tip={tip} />
            <DataTable
                head={[t('Day'), ...columns.map((column) => column.name)]}
                rows={flow.map((counts, index) => [dayLabel(days[index], intl), ...counts])}
            />
        </ChartCard>
    )
}
