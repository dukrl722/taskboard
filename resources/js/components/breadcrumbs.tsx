import { Link } from '@inertiajs/react'
import { Fragment } from 'react'

import type { BreadcrumbItem } from '@/types'

export function Breadcrumbs({ breadcrumbs }: Readonly<{ breadcrumbs: BreadcrumbItem[] }>) {
    return (
        <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 pt-0.5 pb-1 text-[13px] text-muted-foreground"
        >
            {breadcrumbs.map((item, position) => (
                <Fragment key={item.title}>
                    {position > 0 && <span aria-hidden="true">/</span>}
                    {position === breadcrumbs.length - 1 ? (
                        <b aria-current="page" className="font-semibold text-foreground">
                            {item.title}
                        </b>
                    ) : (
                        <Link href={item.href} className="hover:text-foreground hover:underline">
                            {item.title}
                        </Link>
                    )}
                </Fragment>
            ))}
        </nav>
    )
}
