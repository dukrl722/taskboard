import { router } from '@inertiajs/react'
import { useEcho } from '@laravel/echo-react'
import { useEffect, useRef } from 'react'

export function useProjectUpdates(projectId: number) {
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

    useEffect(() => () => clearTimeout(timer.current), [])

    useEcho(
        `projects.${projectId}`,
        '.board.changed',
        () => {
            clearTimeout(timer.current)
            timer.current = setTimeout(() => router.reload(), 300)
        },
        [projectId],
    )
}
