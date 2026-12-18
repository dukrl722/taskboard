export type IssueType = 'story' | 'task' | 'bug'

export type Person = {
    id: number
    name: string
}

export type Column = {
    id: number
    name: string
    wip_limit: number
    category: 'todo' | 'in_progress' | 'done'
}

export type Issue = {
    id: number
    key: string
    title: string
    type: IssueType
    priority: 1 | 2 | 3
    points: number | null
    labels: string[]
    assignee_id: number | null
    column_id: number
}

export type Filters = {
    query: string
    people: Set<number | null>
    type: IssueType | ''
    priority: '' | '1' | '2' | '3'
    lanes: boolean
}

export type Lane = {
    assignee: number | null | undefined
    name?: string
}
