import { useSyncExternalStore } from 'react'

export const palettes = [
    { value: 'blue', label: 'Blue', primary: '#3566c8', surface: '#0e1626' },
    { value: 'neutral', label: 'Neutral', primary: '#4a5fc9', surface: '#2b2c30' },
    { value: 'teal', label: 'Teal', primary: '#1f7a7a', surface: '#13272a' },
    { value: 'violet', label: 'Violet', primary: '#6a4fc4', surface: '#1e1a2e' },
    { value: 'sand', label: 'Sand', primary: '#b0612b', surface: '#25211b' },
    { value: 'indigo', label: 'Indigo', primary: '#4b4fd6', surface: '#181a36' },
    { value: 'ocean', label: 'Ocean', primary: '#0b7fb3', surface: '#10242f' },
    { value: 'forest', label: 'Forest', primary: '#2f7d46', surface: '#16271a' },
    { value: 'rose', label: 'Rose', primary: '#c23d68', surface: '#2a1920' },
    { value: 'amber', label: 'Amber', primary: '#b7791f', surface: '#28210f' },
    { value: 'plum', label: 'Plum', primary: '#8e3fa6', surface: '#26172d' },
    { value: 'graphite', label: 'Graphite', primary: '#d4d4d8', surface: '#1c1c1c' },
] as const

export type Palette = (typeof palettes)[number]['value']

export type UsePaletteReturn = {
    readonly palette: Palette
    readonly updatePalette: (palette: Palette) => void
}

const defaultPalette: Palette = 'blue'
const listeners = new Set<() => void>()

const isPalette = (value: string | undefined): value is Palette => palettes.some((item) => item.value === value)

const currentPalette = (): Palette => {
    const value = document.documentElement.dataset.palette

    return isPalette(value) ? value : defaultPalette
}

const subscribe = (callback: () => void) => {
    listeners.add(callback)

    return () => listeners.delete(callback)
}

export function usePalette(): UsePaletteReturn {
    const palette = useSyncExternalStore(subscribe, currentPalette, () => defaultPalette)

    const updatePalette = (value: Palette): void => {
        document.documentElement.dataset.palette = value
        document.cookie = `palette=${value};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
        listeners.forEach((listener) => listener())
    }

    return { palette, updatePalette } as const
}
