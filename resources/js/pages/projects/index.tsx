import { Head, Link, router } from '@inertiajs/react'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import ProjectStarController from '@/actions/App/Http/Controllers/ProjectStarController'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import type { Paginated } from '@/components/pagination'
import Pagination from '@/components/pagination'
import ProjectIcon from '@/components/project-icon'
import UserAvatar from '@/components/user-avatar'
import { searchDelay } from '@/hooks/use-debounced-value'
import { useTrans } from '@/lib/i18n'
import { create, index } from '@/routes/projects'
import { show } from '@/routes/projects/board'

type Project = {
    id: number
    name: string
    key: string
    description: string | null
    color: string
    lead: { id: number; name: string; avatar_url: string | null } | null
    starred: boolean
    role: 'viewer' | 'member' | 'admin'
    open: number
    sprint: { name: string; points: number; done: number } | null
}

const columns =
    'grid grid-cols-[36px_minmax(180px,2fr)_70px_minmax(130px,1fr)_minmax(120px,1fr)_minmax(130px,1fr)_70px] items-center gap-3 px-3.5 max-[760px]:grid-cols-[36px_minmax(0,1fr)_60px]'

type Props = {
    projects: Paginated<Project>
    search: string
    hasProjects: boolean
    canCreate: boolean
}

export default function Projects({ projects, search, hasProjects, canCreate }: Readonly<Props>) {
    const { t } = useTrans()
    const [query, setQuery] = useState(search)
    const visible = projects.data

    useEffect(() => {
        const term = query.trim()

        if (term === search) {
            return
        }

        const timer = setTimeout(
            () =>
                router.get(index.url(), term === '' ? {} : { search: term }, {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }),
            searchDelay,
        )

        return () => clearTimeout(timer)
    }, [query, search])

    return (
        <>
            <Head title={t('Projects')} />

            <div className="mt-1 mb-3.5 flex flex-wrap items-center gap-3">
                <h1 className="text-[28px]/[1.1] font-semibold">{t('Projects')}</h1>
                <span className="flex-1" />
                {canCreate && (
                    <Link
                        href={create()}
                        className="inline-flex h-9.5 items-center rounded-md border border-primary bg-primary px-3 text-[15px] font-medium text-white hover:brightness-110"
                        data-test="create-project"
                    >
                        {t('Create project')}
                    </Link>
                )}
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-3">
                <label className="relative flex items-center text-muted-foreground">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 size-4" />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={t('Search projects')}
                        aria-label={t('Search projects')}
                        data-test="project-search"
                        className="h-9.5 w-65 rounded-md border border-border bg-background pr-2.5 pl-8 text-base text-foreground focus:border-link focus:shadow-[0_0_0_1px_var(--link)] focus:outline-0 max-[600px]:w-full"
                    />
                </label>
            </div>

            <div className="overflow-hidden rounded-lg border border-border bg-card">
                <table aria-label={t('Projects')} className="block w-full text-left">
                    <thead className="block">
                        <tr
                            className={`${columns} min-h-9.5 border-b border-border bg-column text-[13px] font-semibold text-muted-foreground max-[760px]:hidden`}
                        >
                            <th scope="col" className="font-semibold">
                                <span className="sr-only">{t('Starred')}</span>
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Name')}
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Key')}
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Lead')}
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Active sprint')}
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Sprint progress')}
                            </th>
                            <th scope="col" className="font-semibold">
                                {t('Open items')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="block">
                        {visible.map((project) => (
                            <tr
                                key={project.id}
                                className={`${columns} relative min-h-14 border-b border-border text-sm last:border-b-0 hover:bg-drop max-[760px]:py-2`}
                            >
                                <td>
                                    <Link
                                        href={
                                            project.starred
                                                ? ProjectStarController.destroy(project.id)
                                                : ProjectStarController.store(project.id)
                                        }
                                        as="button"
                                        preserveScroll
                                        aria-pressed={project.starred}
                                        aria-label={t(project.starred ? 'Unstar :name' : 'Star :name', {
                                            name: project.name,
                                        })}
                                        title={project.starred ? t('Starred') : t('Star')}
                                        className="relative z-1 grid size-8 place-items-center rounded-md text-lg/none text-muted-foreground hover:bg-column aria-pressed:text-[#e0a400]"
                                        data-test={`star-${project.key}`}
                                    >
                                        {project.starred ? '★' : '☆'}
                                    </Link>
                                </td>
                                <td className="flex min-w-0 items-center gap-2.5">
                                    <ProjectIcon projectKey={project.key} color={project.color} />
                                    <span className="min-w-0">
                                        <span className="flex min-w-0 items-center gap-2">
                                            <Link
                                                href={show(project.id)}
                                                className="truncate font-semibold after:absolute after:inset-0"
                                                data-test={`open-${project.key}`}
                                            >
                                                {project.name}
                                            </Link>
                                            {project.role === 'viewer' && <ViewOnlyBadge className="shrink-0" />}
                                        </span>
                                        <small className="block truncate text-xs text-muted-foreground">
                                            {project.description}
                                        </small>
                                    </span>
                                </td>
                                <td>{project.key}</td>
                                <td className="flex min-w-0 items-center gap-2 max-[760px]:hidden">
                                    {project.lead ? (
                                        <>
                                            <UserAvatar user={project.lead} className="size-6 text-[10px]" />
                                            {project.lead.name}
                                        </>
                                    ) : (
                                        t('No lead')
                                    )}
                                </td>
                                <td className="max-[760px]:hidden">
                                    {project.sprint ? (
                                        project.sprint.name
                                    ) : (
                                        <span className="text-muted-foreground">{t('None')}</span>
                                    )}
                                </td>
                                <td className="grid gap-1 text-xs text-muted-foreground max-[760px]:hidden">
                                    {project.sprint ? (
                                        <>
                                            <span>
                                                {t(':done/:points pts done', {
                                                    done: project.sprint.done,
                                                    points: project.sprint.points,
                                                })}
                                            </span>
                                            <span className="block h-1.5 overflow-hidden rounded bg-border">
                                                <i
                                                    className="block h-full bg-link"
                                                    style={{
                                                        width: `${project.sprint.points ? (project.sprint.done / project.sprint.points) * 100 : 0}%`,
                                                    }}
                                                />
                                            </span>
                                        </>
                                    ) : (
                                        '–'
                                    )}
                                </td>
                                <td className="max-[760px]:hidden">{project.open}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {visible.length > 0 && (
                    <div className="border-t border-border">
                        <Pagination page={projects} noun={[t('project'), t('projects')]} />
                    </div>
                )}

                {visible.length === 0 && (
                    <p className="p-7 text-center text-muted-foreground">
                        {!hasProjects
                            ? canCreate
                                ? t('No projects yet')
                                : t('You don’t have access to any projects yet. Ask an administrator to add you.')
                            : t('No projects match your search')}
                    </p>
                )}
            </div>
        </>
    )
}

Projects.layout = {
    breadcrumbs: [{ title: 'Projects', href: index() }],
}
