import type { RoleOption } from '@/components/access/role-cards'
import type { AdminUser } from '@/components/admin/types'
import { useTrans } from '@/lib/i18n'

const shown = 3

type Props = {
    projects: AdminUser['projects']
    roles: RoleOption[]
    onMore: () => void
}

export default function ProjectAccessSummary({ projects, roles, onMore }: Readonly<Props>) {
    const { t, choice } = useTrans()

    if (projects.length === 0) {
        return <span className="text-muted-foreground">{t('No projects yet')}</span>
    }

    const counts = [...roles]
        .reverse()
        .map((role) => ({ label: role.label, count: projects.filter((project) => project.role === role.value).length }))
        .filter((role) => role.count > 0)
    const roleName = (value: string) => roles.find((role) => role.value === value)?.label ?? value

    return (
        <div className="grid gap-1.5" data-test="project-access-summary">
            <p className="text-[13px]">
                <b className="font-semibold">{choice(':count project', ':count projects', projects.length)}</b>
                {projects.length > 1 && (
                    <span className="text-muted-foreground">
                        {' · '}
                        {counts.map((role) => `${role.count} ${role.label.toLowerCase()}`).join(' · ')}
                    </span>
                )}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
                {projects.slice(0, shown).map((project) => (
                    <span
                        key={project.id}
                        className="rounded-full border border-border bg-column px-2 py-0.5 text-xs font-semibold"
                    >
                        {project.key}{' '}
                        <em className="font-normal text-muted-foreground not-italic">{roleName(project.role)}</em>
                    </span>
                ))}
                {projects.length > shown && (
                    <button
                        type="button"
                        onClick={onMore}
                        className="rounded-full px-1.5 py-0.5 text-xs font-semibold text-link hover:bg-column"
                    >
                        {t('+:count more', { count: projects.length - shown })}
                    </button>
                )}
            </div>
        </div>
    )
}
