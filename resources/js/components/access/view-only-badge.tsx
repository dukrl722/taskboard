import { Eye } from 'lucide-react'

import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export default function ViewOnlyBadge({ className }: Readonly<{ className?: string }>) {
    const { t } = useTrans()

    return (
        <span
            title={t('You can see this project but not change it')}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-border bg-column px-2 py-0.5 text-xs font-semibold text-muted-foreground',
                className,
            )}
            data-test="view-only"
        >
            <Eye aria-hidden="true" className="size-3.5" />
            {t('View only')}
        </span>
    )
}
