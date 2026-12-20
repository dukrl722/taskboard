import { Link } from '@inertiajs/react'

import { shortDate, timeLeft } from '@/components/board/dates'
import { toolbarIcon } from '@/components/board/filter-controls'
import Menu, { menuHeadingClass } from '@/components/board/menu'
import type { Column, Issue, Sprint } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'
import { show } from '@/routes/projects/backlog'

type Props = {
    sprint: Sprint | null
    projectId: number
    kanban: boolean
    columns: Pick<Column, 'id' | 'category'>[]
    issues: Issue[]
}

const textClass = 'm-0 px-2 pt-1 pb-1.5 text-sm'

export default function SprintMenu({ sprint, projectId, kanban, columns, issues }: Readonly<Props>) {
    const trans = useTrans()
    const { t } = trans
    const done = new Set(columns.filter((column) => column.category === 'done').map((column) => column.id))
    const inSprint = sprint ? issues.filter((issue) => issue.sprint_id === sprint.id) : []
    const total = inSprint.reduce((sum, issue) => sum + (issue.points ?? 0), 0)
    const finished = inSprint
        .filter((issue) => done.has(issue.column_id))
        .reduce((sum, issue) => sum + (issue.points ?? 0), 0)
    const label = sprint?.name ?? (kanban ? t('Kanban board') : t('No active sprint'))
    const [before, after] = t('No active sprint. Start one from the :backlog tab.').split(':backlog')

    return (
        <Menu
            label={label}
            align="right"
            test="sprint-menu"
            trigger={
                <>
                    <svg viewBox="0 0 16 16" className={toolbarIcon} aria-hidden="true">
                        <path d="M13.5 8A5.5 5.5 0 1 1 11 3.4" />
                        <path d="M11.5 1v3h-3" />
                    </svg>
                    {label}
                </>
            }
        >
            {sprint ? (
                <>
                    <p className={menuHeadingClass}>{sprint.name}</p>
                    {sprint.goal && <p className={textClass}>{t('Goal: :goal', { goal: sprint.goal })}</p>}
                    <p className={textClass}>
                        {shortDate(sprint.starts_on, trans)} – {shortDate(sprint.ends_on, trans)} ·{' '}
                        {timeLeft(sprint.ends_on, trans)}
                    </p>
                    <p className={textClass}>
                        <b>
                            {finished}/{total}
                        </b>{' '}
                        {t('points done')}
                    </p>
                    <span className="mx-2 mb-1.5 block h-2 overflow-hidden rounded bg-border">
                        <i
                            className="block h-full bg-link"
                            style={{ width: `${total ? (finished / total) * 100 : 0}%` }}
                        />
                    </span>
                </>
            ) : (
                <p className={textClass}>
                    {before}
                    <Link href={show(projectId)} className="text-link">
                        {t('Backlog')}
                    </Link>
                    {after}
                </p>
            )}
        </Menu>
    )
}
