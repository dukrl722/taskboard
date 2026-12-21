export type IssueType = 'story' | 'task' | 'bug'

export type Person = {
    id: number
    name: string
    avatar_url?: string | null
    assignable?: boolean
    mentionable?: boolean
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
    epic_id: number | null
    attachments_count?: number
    development?: DevelopmentSummary | null
}

export type PullRequestState = 'open' | 'draft' | 'merged' | 'declined'

export type CheckStatus = 'running' | 'passed' | 'failed'

export type DevelopmentSummary = {
    state: PullRequestState | null
    number: number | null
    checks: CheckStatus | null
    branches: number
}

export type Development = {
    provider: 'github' | 'gitlab' | 'bitbucket'
    repositories: string[]
    pull_requests: {
        id: number
        number: number
        title: string
        state: PullRequestState
        checks: CheckStatus | null
        review: 'approved' | 'changes_requested' | null
        author: string
        source_branch: string
        target_branch: string
        repository: string
        url: string
        updated_at: string | null
    }[]
    branches: {
        id: number
        name: string
        repository: string
        commits: number
        last_commit_at: string | null
        new_pull_request_url: string
    }[]
}

export type Filters = {
    query: string
    people: Set<number | null>
    type: IssueType | ''
    priority: '' | '1' | '2' | '3'
    epic: number | 'none' | null
    lanes: 'none' | 'assignee' | 'epic'
}

export type Lane = {
    key: string
    assignee?: number | null
    epic?: number | null
    name?: string
}

export type EpicColor = 'purple' | 'blue' | 'green' | 'amber' | 'pink' | 'indigo'

export type Epic = {
    id: number
    name: string
    color: EpicColor
    description: string | null
    due_on: string | null
}

export type Sprint = {
    id: number
    name: string
    starts_on: string
    ends_on: string
    goal: string | null
    status?: 'future' | 'active' | 'closed'
}

export type Author = { id: number; name: string; avatar_url?: string | null }

export type Attachment = {
    id: number
    name: string
    mime_type: string
    size: number
    url: string
    author: Author | null
    created_at: string | null
}

export type IssueDetail = Issue & {
    description: string | null
    description_images: Attachment[]
    reporter_id: number | null
    due_on: string | null
    created_at: string | null
    updated_at: string | null
    subtasks: { id: number; title: string; done: boolean }[]
    comments: {
        id: number
        body: string
        images: Attachment[]
        author: Author
        created_at: string | null
        can_delete: boolean
    }[]
    attachments: Attachment[]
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
    development: Development | null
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
