import { Head, Link } from '@inertiajs/react'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'

import ReleaseController from '@/actions/App/Http/Controllers/ReleaseController'
import ViewOnlyBadge from '@/components/access/view-only-badge'
import { buttonClass } from '@/components/board/menu'
import ProjectTabs from '@/components/board/project-tabs'
import type { Can, Column, Release } from '@/components/board/types'
import ReleaseDialog from '@/components/release/release-dialog'
import { ReleaseFacts, ReleaseStatusBadge, useReleaseProgress } from '@/components/release/release-summary'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { index } from '@/routes/projects'
import { index as releasesIndex } from '@/routes/projects/releases'

type Props = {
    project: { id: number; name: string; key: string; template: 'kanban' | 'scrum' }
    can: Can
    releases: Release[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
}

export default function Releases(props: Readonly<Props>) {
    const { t } = useTrans()
    const [creating, setCreating] = useState(false)
    const progress = useReleaseProgress(props.columns)

    return (
        <>
            <Head title={t(':name releases', { name: props.project.name })} />

            <ProjectTabs projectId={props.project.id} current="Releases" canManage={props.can.manage} />

            <div className="mt-3 flex flex-wrap items-center gap-2 pb-1.5">
                <span className="flex-1" />
                {props.can.manage ? (
                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className={cn(
                            buttonClass,
                            'border-primary bg-primary text-white hover:bg-primary hover:brightness-110',
                        )}
                        data-test="create-release"
                    >
                        {t('Create release')}
                    </button>
                ) : (
                    !props.can.contribute && <ViewOnlyBadge />
                )}
            </div>

            <div className="relative -mx-[max(16px,3vw)] min-h-0 flex-1 overflow-auto px-[max(16px,3vw)] pt-3.5 pb-6">
                {props.releases.length === 0 && (
                    <p className="p-7 text-center text-muted-foreground">{t('No releases yet for this project.')}</p>
                )}
                {props.releases.map((release) => (
                    <section
                        key={release.id}
                        className="relative mb-3.5 rounded-lg bg-column p-4 focus-within:shadow-[0_0_0_2px_var(--link)] hover:shadow-[0_0_0_1px_var(--link)]"
                        data-test={`release-${release.name}`}
                    >
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="m-0 text-lg font-semibold">
                                <Link
                                    href={ReleaseController.show({ project: props.project.id, release: release.id })}
                                    className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-0"
                                    data-test={`open-release-${release.name}`}
                                >
                                    {release.name}
                                </Link>
                            </h2>
                            <ReleaseStatusBadge status={release.status} />
                            <span className="flex-1" />
                            <ChevronRight aria-hidden="true" className="size-4.5 text-muted-foreground" />
                        </div>
                        <ReleaseFacts release={release} done={progress(release).done} />
                    </section>
                ))}
            </div>

            {creating && <ReleaseDialog projectId={props.project.id} onClose={() => setCreating(false)} />}
        </>
    )
}

Releases.layout = (props: Props) => ({
    fill: true,
    breadcrumbs: [
        { title: 'Projects', href: index() },
        { title: props.project.name, href: releasesIndex(props.project.id) },
    ],
})
