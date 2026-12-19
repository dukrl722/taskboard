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

const round = (value: number): number => Math.round(value * 10) / 10

export default function BurndownChart({
    days,
    total,
    remaining,
}: Readonly<{ days: string[]; total: number; remaining: number[] }>) {
    const [ref, width] = useWidth<HTMLDivElement>()
    const [hover, setHover] = useState<number | null>(null)
    const [tip, setTip] = useState<Tip | null>(null)

    const ideal = (index: number): number => (days.length > 1 ? total * (1 - index / (days.length - 1)) : 0)
    const rows = days.map((day, index) => [dayLabel(day), remaining[index] ?? '–', round(ideal(index))])

    const chart = () => {
        const height = 250
        const [left, right, top, bottom] = [40, 96, 14, 30]
        const plotWidth = Math.max(width, 300) - left - right
        const plotHeight = height - top - bottom
        const { max, step } = niceScale(Math.max(total, ...remaining))
        const x = (index: number) => left + (days.length > 1 ? (index * plotWidth) / (days.length - 1) : plotWidth / 2)
        const y = (value: number) => top + plotHeight * (1 - value / max)
        const points = remaining.map((value, index) => `${x(index)},${y(value)}`)
        const lastX = x(remaining.length - 1)
        const lastY = y(remaining.at(-1) ?? 0)
        const zeroY = y(0)
        const crowded = remaining.length === days.length && Math.abs(lastY - zeroY) < 16
        const positions = days.map((_, index) => x(index))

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
                title: dayLabel(days[index]),
                rows: [
                    ...(index < remaining.length
                        ? [{ label: 'Remaining', value: `${remaining[index]} pts`, color: series(0) }]
                        : []),
                    { label: 'Ideal', value: `${round(ideal(index))} pts`, dashed: true },
                ],
            })
        }

        return (
            <svg
                width={Math.max(width, 300)}
                height={height}
                className="block overflow-visible"
                role="img"
                aria-label={`Burndown: ${remaining.at(-1) ?? total} of ${total} points left`}
            >
                {ticks(max, step).map((value) => (
                    <g key={value}>
                        <line x1={left} x2={left + plotWidth} y1={y(value)} y2={y(value)} className="stroke-border" />
                        <text x={left - 8} y={y(value) + 4} textAnchor="end" className={axisText}>
                            {value}
                        </text>
                    </g>
                ))}
                {dayTicks(days.length, plotWidth).map((index) => (
                    <text key={index} x={x(index)} y={height - 8} textAnchor="middle" className={axisText}>
                        {dayLabel(days[index])}
                    </text>
                ))}
                <path
                    d={`M${x(0)} ${y(total)}L${x(days.length - 1)} ${zeroY}`}
                    fill="none"
                    className="stroke-muted-foreground"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                />
                <text x={x(days.length - 1) + 8} y={zeroY + 4} className={axisText}>
                    Ideal 0
                </text>
                {remaining.length > 0 && (
                    <>
                        <path
                            d={`M${x(0)} ${zeroY}L${points.join('L')}L${lastX} ${zeroY}Z`}
                            fill={series(0)}
                            opacity={0.1}
                        />
                        <path
                            d={`M${points.join('L')}`}
                            fill="none"
                            stroke={series(0)}
                            strokeWidth={2}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                        />
                        <circle cx={lastX} cy={lastY} r={4} fill={series(0)} className="stroke-card" strokeWidth={2} />
                        <text x={lastX + 10} y={crowded ? lastY - 8 : lastY + 4} className={valueText}>
                            {remaining.at(-1)} pts left
                        </text>
                    </>
                )}
                {hover !== null && (
                    <>
                        <line
                            x1={x(hover)}
                            x2={x(hover)}
                            y1={top}
                            y2={top + plotHeight}
                            className="stroke-muted-foreground"
                        />
                        {hover < remaining.length && (
                            <circle
                                cx={x(hover)}
                                cy={y(remaining[hover])}
                                r={4}
                                fill={series(0)}
                                className="stroke-card"
                                strokeWidth={2}
                            />
                        )}
                    </>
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
            title="Burndown"
            description="Story points left in the sprint at the end of each day, against an even pace to zero."
        >
            {total === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    Estimate the sprint’s items in story points to see the burndown.
                </p>
            ) : (
                <>
                    <Legend
                        items={[
                            { label: 'Remaining', color: series(0) },
                            { label: 'Ideal', dashed: true },
                        ]}
                    />
                    <div ref={ref} data-test="burndown-chart">
                        {width > 0 && chart()}
                    </div>
                    <ChartTooltip tip={tip} />
                    <DataTable head={['Day', 'Remaining (pts)', 'Ideal (pts)']} rows={rows} />
                </>
            )}
        </ChartCard>
    )
}
