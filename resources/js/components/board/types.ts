export type IssueType = 'story' | 'task' | 'bug'

export type Person = {
    id: number
    name: string
    assignable?: boolean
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

export type Author = { id: number; name: string }

export type IssueDetail = Issue & {
    description: string | null
    reporter_id: number | null
    due_on: string | null
    created_at: string | null
    updated_at: string | null
    subtasks: { id: number; title: string; done: boolean }[]
    comments: { id: number; body: string; author: Author; created_at: string | null; can_delete: boolean }[]
    history: {
        id: number
        field: string
        from: string | null
        to: string | null
        author: Author | null
        created_at: string | null
    }[]
    sprints: Pick<Sprint, 'id' | 'name' | 'status'>[]
    releases: { id: number; name: string }[]
    release_options: { id: number; name: string }[]
}

export type Release = {
    id: number
    name: string
    description: string | null
    due_on: string | null
    released_on: string | null
    status: 'planned' | 'in_progress' | 'released'
    issues: Pick<Issue, 'id' | 'key' | 'title' | 'type' | 'column_id'>[]
}

export type Can = { contribute: boolean; manage: boolean }
