import { useSyncExternalStore } from 'react'

export type UseBackgroundAnimationReturn = {
    readonly animated: boolean
    readonly updateAnimated: (animated: boolean) => void
}

const listeners = new Set<() => void>()

const current = (): boolean => document.documentElement.dataset.backgroundAnimation !== 'off'

const subscribe = (callback: () => void) => {
    listeners.add(callback)

    return () => listeners.delete(callback)
}

export function useBackgroundAnimation(): UseBackgroundAnimationReturn {
    const animated = useSyncExternalStore(subscribe, current, () => true)

    const updateAnimated = (value: boolean): void => {
        const setting = value ? 'on' : 'off'

        document.documentElement.dataset.backgroundAnimation = setting
        document.cookie = `background_animation=${setting};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
        listeners.forEach((listener) => listener())
    }

    return { animated, updateAnimated } as const
}
