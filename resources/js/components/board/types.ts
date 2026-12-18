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
    sprint_id: number | null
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

export type Sprint = {
    id: number
    name: string
    starts_on: string
    ends_on: string
    goal: string | null
    status?: 'future' | 'active' | 'closed'
}
