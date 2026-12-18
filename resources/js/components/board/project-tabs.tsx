import { Link } from '@inertiajs/react'

import { show as access } from '@/routes/projects/access'
import { show as backlog } from '@/routes/projects/backlog'
import { show as board } from '@/routes/projects/board'
import { show as integration } from '@/routes/projects/integration'
import { index as releases } from '@/routes/projects/releases'

const tabs = [
    {
        name: 'Board',
        route: board,
        icon: (
            <>
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M6 2.5v11M10 2.5v11" />
            </>
        ),
    },
    {
        name: 'Backlog',
        route: backlog,
        icon: (
            <>
                <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
                <path d="M2 6.5h12M2 10h12" />
            </>
        ),
    },
    {
        name: 'Releases',
        route: releases,
        icon: (
            <>
                <path d="M2 6h12v7.5H2z" />
                <path d="M2 6l2-3.5h8L14 6M6.5 9h3" />
            </>
        ),
    },
    {
        name: 'Access',
        route: access,
        icon: (
            <>
                <circle cx="6" cy="5.5" r="2.5" />
                <path d="M1.5 13.5c.6-2.4 2.3-3.5 4.5-3.5s3.9 1.1 4.5 3.5M11 3.2a2.4 2.4 0 0 1 0 4.6M12.5 10.3c1.1.5 1.8 1.5 2 3.2" />
            </>
        ),
    },
    {
        name: 'Integrations',
        route: integration,
        icon: (
            <>
                <circle cx="4.5" cy="3.5" r="1.5" />
                <circle cx="4.5" cy="12.5" r="1.5" />
                <circle cx="11.5" cy="6" r="1.5" />
                <path d="M4.5 5v6M11.5 7.5c0 2.5-2 3-7 3.5" />
            </>
        ),
    },
]

const managerTabs = new Set(['Access', 'Integrations'])

export default function ProjectTabs({
    projectId,
    current,
    canManage,
}: Readonly<{
    projectId: number
    current: 'Board' | 'Backlog' | 'Releases' | 'Access' | 'Integrations'
    canManage: boolean
}>) {
    return (
        <nav aria-label="Project views" className="-mt-3 mb-1.5 flex gap-1 overflow-x-auto">
            {tabs
                .filter((tab) => canManage || !managerTabs.has(tab.name))
                .map((tab) => (
                    <Link
                        key={tab.name}
                        href={tab.route(projectId)}
                        aria-current={tab.name === current ? 'page' : undefined}
                        className="flex items-center gap-2 border-b-2 border-transparent px-2.5 pt-2 pb-2.25 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:border-link aria-[current=page]:text-link"
                        data-test={`tab-${tab.name.toLowerCase()}`}
                    >
                        <svg
                            viewBox="0 0 16 16"
                            className="size-4 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
                            aria-hidden="true"
                        >
                            {tab.icon}
                        </svg>
                        {tab.name}
                    </Link>
                ))}
        </nav>
    )
}
