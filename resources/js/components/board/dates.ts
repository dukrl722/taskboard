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
