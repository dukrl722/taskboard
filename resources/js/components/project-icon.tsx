import { cn } from '@/lib/utils'

type Props = {
    projectKey: string
    color: string
    className?: string
}

export default function ProjectIcon({ projectKey, color, className }: Readonly<Props>) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-7.5 shrink-0 place-items-center rounded-md text-xs font-bold text-white',
                className,
            )}
            style={{ background: color }}
        >
            {projectKey.slice(0, 3)}
        </span>
    )
}
