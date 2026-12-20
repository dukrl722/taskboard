import type { Replacements } from '@/lib/i18n'

export type DateTrans = {
    t: (key: string, replace?: Replacements) => string
    choice: (one: string, many: string, count: number, replace?: Replacements) => string
    date: (value: Date | string, options: Intl.DateTimeFormatOptions) => string
}

const parse = (date: string): Date => {
    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day)
}

export const shortDate = (date: string, trans: DateTrans): string =>
    trans.date(date, { month: 'short', day: 'numeric' })

export const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

export const timeLeft = (end: string, { t, choice }: DateTrans): string => {
    const today = new Date()
    const days = Math.round(
        (parse(end).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 864e5,
    )

    if (days < 0) {
        return choice('ended :count day ago', 'ended :count days ago', -days)
    }

    if (days === 0) {
        return t('ends today')
    }

    return days === 1 ? t('ends tomorrow') : choice(':count day left', ':count days left', days)
}

export const ago = (iso: string, { t, choice, date }: DateTrans): string => {
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 6e4)

    if (minutes < 1) {
        return t('just now')
    }

    if (minutes < 60) {
        return choice(':count minute ago', ':count minutes ago', minutes)
    }

    const hours = Math.round(minutes / 60)

    if (hours < 24) {
        return choice(':count hour ago', ':count hours ago', hours)
    }

    const days = Math.round(hours / 24)

    if (days < 30) {
        return choice(':count day ago', ':count days ago', days)
    }

    return date(iso, { month: 'short', day: 'numeric', year: 'numeric' })
}
