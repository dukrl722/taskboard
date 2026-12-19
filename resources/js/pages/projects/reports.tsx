import { Head, Link } from '@inertiajs/react'

import ProjectTabs from '@/components/board/project-tabs'
import BurndownChart from '@/components/reports/burndown-chart'
import { dayLabel } from '@/components/reports/chart-kit'
import FlowChart from '@/components/reports/flow-chart'
import type { Report } from '@/components/reports/types'
import WorkloadChart from '@/components/reports/workload-chart'
import { index } from '@/routes/projects'
import { show as backlog } from '@/routes/projects/backlog'
import { show as board } from '@/routes/projects/board'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: { manage: boolean }
    report: Report | null
}

function daysLeft(endsOn: string): string {
    const [year, month, day] = endsOn.split('-').map(Number)
    const today = new Date()
    const left = Math.round(
        (new Date(year, month - 1, day).getTime() -
            new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
            864e5,
    )

    if (left < 0) {
        return 'ended'
    }

    return left === 0 ? 'ends today' : `${left} ${left === 1 ? 'day' : 'days'} left`
}

export default function Reports({ project, can, report }: Readonly<Props>) {
    const kanban = project.template === 'kanban'
    const items = report
        ? (report.workload ?? []).reduce((sum, person) => sum + person.items.reduce((a, b) => a + b, 0), 0)
        : 0

    return (
        <>
            <Head title={`${project.name} reports`} />

            <ProjectTabs projectId={project.id} current="Reports" canManage={can.manage} />

            <div className="mx-auto max-w-260 pt-2 pb-12">
                <header className="mt-4 mb-4">
                    <h1 className="text-[28px]/[1.2] font-semibold">Reports</h1>
                    <p className="mt-1 text-sm text-muted-foreground">How work on {project.name} is moving.</p>
                </header>

                {report === null ? (
                    <p className="rounded-lg border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
                        No active sprint. Start one from the{' '}
                        <Link href={backlog(project.id)} className="text-link hover:underline">
                            Backlog
                        </Link>{' '}
                        to see its burndown, flow and workload.
                    </p>
                ) : (
                    <>
                        <p
                            className="-mt-1 mb-4.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground"
                            data-test="report-period"
                        >
                            {report.sprint ? (
                                <span>
                                    <b className="text-foreground">{report.sprint.name}</b> ·{' '}
                                    {dayLabel(report.sprint.starts_on)} – {dayLabel(report.sprint.ends_on)} ·{' '}
                                    {daysLeft(report.sprint.ends_on)}
                                </span>
                            ) : (
                                <span>
                                    <b className="text-foreground">Kanban board</b> · last {report.days.length} days
                                </span>
                            )}
                            <span>
                                {items} {items === 1 ? 'item' : 'items'}
                            </span>
                        </p>

                        <div className="grid gap-4">
                            {report.burndown && (
                                <BurndownChart
                                    days={report.days}
                                    total={report.burndown.total}
                                    remaining={report.burndown.remaining}
                                />
                            )}
                            <FlowChart
                                days={report.days}
                                span={kanban ? report.flow.length : report.days.length}
                                columns={report.columns}
                                flow={report.flow}
                            />
                            <WorkloadChart workload={report.workload} kanban={kanban} />
                        </div>
                    </>
                )}
            </div>
        </>
    )
}

Reports.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: board(props.project.id) },
    ],
})
