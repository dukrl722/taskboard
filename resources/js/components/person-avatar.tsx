import { User } from 'lucide-react'

import { useInitials } from '@/hooks/use-initials'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const colors = ['#3f6fc4', '#5a7fa8', '#3c8a9a', '#6a6fb8', '#4a9ac8', '#64748b']

type Props = {
    person: { id: number; name: string; avatar_url?: string | null } | null | undefined
    className?: string
}

export default function PersonAvatar({ person, className }: Readonly<Props>) {
    const { t } = useTrans()
    const getInitials = useInitials()

    return (
        <span
            title={person?.name ?? t('Unassigned')}
            className={cn(
                'relative inline-grid size-7 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-background text-[11px] font-semibold text-white',
                className,
            )}
            style={{ background: person ? colors[person.id % colors.length] : '#8a8fa3' }}
        >
            {person ? (
                <span aria-hidden="true">{getInitials(person.name)}</span>
            ) : (
                <User aria-hidden="true" className="size-[60%]" strokeWidth={2.25} />
            )}
            {person?.avatar_url && (
                <img src={person.avatar_url} alt="" className="absolute inset-0 size-full object-cover" />
            )}
            <span className="sr-only">{person?.name ?? t('Unassigned')}</span>
        </span>
    )
}
