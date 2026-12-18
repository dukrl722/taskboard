const parse = (date: string): Date => {
    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day)
}

export const shortDate = (date: string): string =>
    parse(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

export const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

export const timeLeft = (end: string): string => {
    const today = new Date()
    const days = Math.round(
        (parse(end).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 864e5,
    )

    if (days < 0) {
        return `ended ${plural(-days, 'day', 'days')} ago`
    }

    if (days === 0) {
        return 'ends today'
    }

    return days === 1 ? 'ends tomorrow' : `${plural(days, 'day', 'days')} left`
}

export const ago = (iso: string): string => {
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 6e4)

    if (minutes < 1) {
        return 'just now'
    }

    if (minutes < 60) {
        return `${plural(minutes, 'minute', 'minutes')} ago`
    }

    const hours = Math.round(minutes / 60)

    if (hours < 24) {
        return `${plural(hours, 'hour', 'hours')} ago`
    }

    const days = Math.round(hours / 24)

    if (days < 30) {
        return `${plural(days, 'day', 'days')} ago`
    }

    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
