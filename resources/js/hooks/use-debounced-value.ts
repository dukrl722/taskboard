import { useEffect, useState } from 'react'

export const searchDelay = 400

export function useDebouncedValue<T>(value: T, delay: number = searchDelay): T {
    const [debounced, setDebounced] = useState(value)

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay)

        return () => clearTimeout(timer)
    }, [value, delay])

    return debounced
}
