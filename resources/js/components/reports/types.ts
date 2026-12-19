import type { Column } from '@/components/board/types'

export type Report = {
    sprint: { name: string; starts_on: string; ends_on: string } | null
    days: string[]
    columns: Pick<Column, 'id' | 'name' | 'category'>[]
    burndown: { total: number; remaining: number[] } | null
    flow: number[][]
    workload: { name: string | null; points: number[]; items: number[] }[]
}
