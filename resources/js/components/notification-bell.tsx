import { router, usePage } from '@inertiajs/react'
import { useEchoNotification } from '@laravel/echo-react'
import { Fragment, useState } from 'react'
import { toast } from 'sonner'

import { ago } from '@/components/board/dates'
import PersonAvatar from '@/components/person-avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { update } from '@/routes/notifications'
import { store as markAllRead } from '@/routes/notifications/reading'

type Kind = 'mentioned' | 'assigned' | 'commented' | 'status_changed'

type Activity = {
    kind: Kind
    actor: { id: number; name: string; avatar_url?: string | null }
    project: { id: number; name: string }
    issue: { id: number; key: string; title: string }
    detail: string | null
}

export type AppNotification = Activity & {
    id: string
    read: boolean
    created_at: string
}

const lines: Record<Kind, string> = {
    mentioned: ':name mentioned you in :key',
    assigned: ':name assigned :key to you',
    commented: ':name commented on :key',
    status_changed: ':name changed the status of :key',
}

const reload = (only: string[]) => router.reload({ only, async: true })

function Line({ activity }: Readonly<{ activity: Activity }>) {
    const { t } = useTrans()
    const parts: Record<string, React.ReactNode> = {
        name: <b className="font-semibold">{activity.actor.name}</b>,
        key: <b className="font-semibold">{activity.issue.key}</b>,
    }

    return (
        <span>
            {t(lines[activity.kind])
                .split(/(:\w+)/)
                .filter(Boolean)
                .map((piece) => (
                    <Fragment key={piece}>
                        {piece.startsWith(':') && piece.slice(1) in parts ? parts[piece.slice(1)] : piece}
                    </Fragment>
                ))}
        </span>
    )
}

export default function NotificationBell({ userId }: Readonly<{ userId: number }>) {
    const trans = useTrans()
    const { t } = trans
    const { unreadNotifications = 0, notifications } = usePage<{
        unreadNotifications?: number
        notifications?: AppNotification[]
    }>().props
    const [open, setOpen] = useState(false)
    const [onlyUnread, setOnlyUnread] = useState(false)

    useEchoNotification<Activity>(
        `App.Models.User.${userId}`,
        (activity) => {
            reload(open ? ['unreadNotifications', 'notifications'] : ['unreadNotifications'])
            toast(
                t(lines[activity.kind], {
                    name: activity.actor.name,
                    key: activity.issue.key,
                }),
                { description: activity.issue.title },
            )
        },
        undefined,
        [open, userId],
    )

    const list = (notifications ?? []).filter((item) => !onlyUnread || !item.read)

    return (
        <DropdownMenu
            open={open}
            onOpenChange={(next) => {
                setOpen(next)

                if (next) {
                    reload(['unreadNotifications', 'notifications'])
                }
            }}
        >
            <DropdownMenuTrigger
                className="relative grid size-9.5 place-items-center rounded-md border border-border text-foreground hover:bg-column focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link aria-expanded:bg-column"
                aria-label={
                    unreadNotifications > 0
                        ? t('Notifications, :count unread', { count: unreadNotifications })
                        : t('Notifications')
                }
                data-test="notifications-button"
            >
                <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    className="size-4 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
                >
                    <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1.2 1.3H2.8z" />
                    <path d="M6.5 14.2a1.6 1.6 0 0 0 3 0" />
                </svg>
                {unreadNotifications > 0 && (
                    <span
                        aria-hidden="true"
                        className="absolute -top-1.25 -right-1.25 h-4.5 min-w-4.5 rounded-full bg-destructive px-1 text-center text-[10px]/4.5 font-bold text-white shadow-[0_0_0_2px_var(--background)]"
                        data-test="notifications-count"
                    >
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="max-h-[min(560px,75vh)] w-[min(400px,calc(100vw-24px))] overflow-auto rounded-lg border-border bg-card p-0 shadow-[0_10px_30px_rgb(5_12_30/0.25)]"
            >
                <div className="sticky top-0 z-10 border-b border-border bg-card">
                    <div className="flex items-center gap-2.5 px-3.5 pt-3 pb-1">
                        <b className="shrink-0 text-[15px]">{t('Notifications')}</b>
                        <span className="flex-1" />
                        <button
                            type="button"
                            disabled={unreadNotifications === 0}
                            onClick={() =>
                                router.post(
                                    markAllRead().url,
                                    {},
                                    {
                                        preserveScroll: true,
                                        preserveState: true,
                                        only: ['unreadNotifications', 'notifications'],
                                    },
                                )
                            }
                            className="shrink-0 rounded px-2 py-1 text-[13px] font-medium whitespace-nowrap text-link hover:bg-column disabled:cursor-default disabled:text-muted-foreground disabled:opacity-60 disabled:hover:bg-transparent"
                            data-test="notifications-read-all"
                        >
                            {t('Mark all as read')}
                        </button>
                    </div>
                    <div className="flex gap-1 px-2.5" role="tablist" aria-label={t('Filter notifications')}>
                        {(
                            [
                                [false, t('All notifications')],
                                [true, t('Unread notifications')],
                            ] as const
                        ).map(([value, name]) => (
                            <button
                                key={name}
                                type="button"
                                role="tab"
                                aria-selected={onlyUnread === value}
                                onClick={() => setOnlyUnread(value)}
                                className="-mb-px inline-flex items-center gap-1.5 border-b-2 border-transparent px-1.5 pt-2 pb-2.25 text-[13px] font-medium text-muted-foreground hover:text-foreground aria-selected:border-link aria-selected:text-link"
                            >
                                {name}
                                {value && unreadNotifications > 0 && (
                                    <span className="rounded-full bg-column px-1.5 text-[11px]/4.25 font-semibold text-foreground">
                                        {unreadNotifications}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="grid gap-0.5 p-1" data-test="notifications-list">
                    {notifications === undefined ? (
                        <p className="px-4 py-7 text-center text-sm text-muted-foreground">{t('Loading…')}</p>
                    ) : list.length === 0 ? (
                        <p className="px-4 py-7 text-center text-sm text-muted-foreground">
                            {onlyUnread ? t('No unread notifications') : t("You're all caught up")}
                        </p>
                    ) : (
                        list.map((item) => (
                            <DropdownMenuItem
                                key={item.id}
                                onSelect={() => router.patch(update(item.id).url)}
                                className={cn(
                                    'flex cursor-pointer items-start gap-2.5 rounded-md p-2.5 text-[13px]/[1.4] text-foreground focus:bg-column',
                                    !item.read && 'bg-link/8',
                                )}
                                data-test="notification"
                            >
                                <PersonAvatar person={item.actor} className="size-7 border-0 text-[11px]" />
                                <span className="grid min-w-0 flex-1 gap-0.75">
                                    <Line activity={item} />
                                    <span className="truncate text-muted-foreground">{item.issue.title}</span>
                                    {item.detail &&
                                        (item.kind === 'status_changed' ? (
                                            <span className="justify-self-start rounded bg-column px-1.5 py-px text-xs font-semibold">
                                                {item.detail}
                                            </span>
                                        ) : (
                                            <span className="line-clamp-2 border-l-2 border-border pl-2">
                                                {item.detail}
                                            </span>
                                        ))}
                                    <span className="text-xs text-muted-foreground">
                                        {item.project.name} · {ago(item.created_at, trans)}
                                    </span>
                                </span>
                                {!item.read && (
                                    <i className="mt-1.75 size-2 shrink-0 rounded-full bg-link" title={t('Unread')} />
                                )}
                            </DropdownMenuItem>
                        ))
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
