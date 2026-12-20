import { Link, router } from '@inertiajs/react'

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import UserAvatar from '@/components/user-avatar'
import { useTrans } from '@/lib/i18n'
import { logout } from '@/routes'
import { index as administration } from '@/routes/admin/users'
import { edit } from '@/routes/profile'
import type { User } from '@/types'

const itemClass = 'min-h-9.5 cursor-pointer rounded-md px-2.5 text-[15px] text-foreground focus:bg-column'

export default function UserMenu({ user }: Readonly<{ user: User }>) {
    const { t } = useTrans()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="rounded-full hover:shadow-[0_0_0_3px_var(--border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
                aria-label={t('Your profile and settings')}
                data-test="user-menu-button"
            >
                <UserAvatar user={user} />
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="min-w-62.5 rounded-lg border-border bg-card p-1.5 shadow-[0_10px_30px_rgb(5_12_30/0.25)]"
            >
                <DropdownMenuLabel className="mb-1 flex min-w-55 items-center gap-2.5 border-b border-border px-2.5 pt-2 pb-3 font-normal">
                    <UserAvatar user={user} className="size-10 text-sm" />
                    <span className="grid">
                        <b className="text-sm">{user.name}</b>
                        <small className="text-xs text-muted-foreground">{user.email}</small>
                    </span>
                </DropdownMenuLabel>
                {user.role === 'admin' && (
                    <DropdownMenuItem asChild className={itemClass}>
                        <Link href={administration()} data-test="administration-link">
                            {t('Administration')}
                        </Link>
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild className={itemClass}>
                    <Link href={edit()} prefetch>
                        {t('Settings')}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className={itemClass}>
                    <Link
                        href={logout()}
                        as="button"
                        className="w-full"
                        onClick={() => router.flushAll()}
                        data-test="logout-button"
                    >
                        {t('Log out')}
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
