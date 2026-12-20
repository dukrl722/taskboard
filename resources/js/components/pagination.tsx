import { Link } from '@inertiajs/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type Paginated<T> = {
    data: T[]
    current_page: number
    last_page: number
    from: number | null
    to: number | null
    total: number
    prev_page_url: string | null
    next_page_url: string | null
    links: { url: string | null; label: string; active: boolean }[]
}

const itemClass =
    'inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border border-border bg-background px-2 text-sm font-medium text-foreground hover:bg-column aria-[current=page]:border-link aria-[current=page]:text-link'

const disabledClass = 'pointer-events-none opacity-45'

export default function Pagination({ page, noun }: Readonly<{ page: Paginated<unknown>; noun: [string, string] }>) {
    const { t } = useTrans()

    if (page.total === 0) {
        return null
    }

    const numbers = page.links.slice(1, -1)

    return (
        <nav
            aria-label={t('Pagination')}
            className="flex flex-wrap items-center gap-3 px-3.5 py-2.5 text-sm"
            data-test="pagination"
        >
            <span className="text-muted-foreground">
                {t(':from–:to of :total :noun', {
                    from: page.from ?? 0,
                    to: page.to ?? 0,
                    total: page.total,
                    noun: t(page.total === 1 ? noun[0] : noun[1]),
                })}
            </span>
            {page.last_page > 1 && (
                <span className="ml-auto flex flex-wrap items-center gap-1">
                    <Link
                        href={page.prev_page_url ?? '#'}
                        preserveState
                        aria-disabled={page.prev_page_url === null}
                        tabIndex={page.prev_page_url === null ? -1 : undefined}
                        className={cn(itemClass, page.prev_page_url === null && disabledClass)}
                        data-test="pagination-previous"
                    >
                        <ChevronLeft aria-hidden="true" className="size-4" />
                        {t('Previous')}
                    </Link>
                    {numbers.map((link) =>
                        link.url === null ? (
                            <span key={`gap-${link.label}`} className="px-1 text-muted-foreground">
                                …
                            </span>
                        ) : (
                            <Link
                                key={link.label}
                                href={link.url}
                                preserveState
                                aria-current={link.active ? 'page' : undefined}
                                aria-label={t('Page :number', { number: link.label })}
                                className={itemClass}
                                data-test={`pagination-page-${link.label}`}
                            >
                                {link.label}
                            </Link>
                        ),
                    )}
                    <Link
                        href={page.next_page_url ?? '#'}
                        preserveState
                        aria-disabled={page.next_page_url === null}
                        tabIndex={page.next_page_url === null ? -1 : undefined}
                        className={cn(itemClass, page.next_page_url === null && disabledClass)}
                        data-test="pagination-next"
                    >
                        {t('Next')}
                        <ChevronRight aria-hidden="true" className="size-4" />
                    </Link>
                </span>
            )}
        </nav>
    )
}
