import type { Column, Release } from '@/components/board/types'
import { useTrans } from '@/lib/i18n'

const statusNames: Record<Release['status'], string> = {
    planned: 'Planned',
    in_progress: 'In progress',
    released: 'Released',
}

export function ReleaseStatusBadge({ status }: Readonly<{ status: Release['status'] }>) {
    const { t } = useTrans()

    return (
        <span className="rounded px-2 py-px text-xs font-semibold [background:color-mix(in_srgb,var(--link)_20%,var(--card))]">
            {t(statusNames[status])}
        </span>
    )
}

export function useReleaseProgress(columns: Pick<Column, 'id' | 'category'>[]) {
    return (release: Release) => {
        const done = release.issues.filter(
            (issue) => columns.find((column) => column.id === issue.column_id)?.category === 'done',
        ).length

        return { done, total: release.issues.length, open: release.issues.length - done }
    }
}

export function ReleaseFacts({ release, done }: Readonly<{ release: Release; done: number }>) {
    const { t, date: formatDate } = useTrans()
    const fullDate = (date: string): string => formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' })
    const date = release.released_on
        ? t('Released :date', { date: fullDate(release.released_on) })
        : release.due_on
          ? t('Due :date', { date: fullDate(release.due_on) })
          : t('No due date')

    return (
        <>
            <p className="mt-1 mb-2.5 text-sm text-muted-foreground">
                {[date, release.description, t(':done of :total done', { done, total: release.issues.length })]
                    .filter(Boolean)
                    .join(' · ')}
            </p>
            <div className="h-1.5 overflow-hidden rounded-[3px] bg-border">
                <i
                    className="block h-full bg-success"
                    style={{ width: `${release.issues.length ? (done / release.issues.length) * 100 : 0}%` }}
                />
            </div>
        </>
    )
}
