import { router } from '@inertiajs/react'
import { useState } from 'react'

import type { IssueDetail } from '@/components/board/types'

export function useIssueDialog(issue: IssueDetail | null) {
    const [openKey, setOpenKey] = useState<string | null>(issue?.key ?? null)
    const [creating, setCreating] = useState(false)
    const [arrived, setArrived] = useState<string | null>(issue?.key ?? null)

    if ((issue?.key ?? null) !== arrived) {
        setArrived(issue?.key ?? null)

        if (issue) {
            setOpenKey(issue.key)
        }
    }

    const open = (key: string) => {
        setOpenKey(key)
        router.reload({ data: { issue: key }, only: ['issue'] })
    }

    const close = () => {
        setOpenKey(null)
        setCreating(false)
        router.replace({
            url: globalThis.location.pathname,
            props: (props) => ({ ...props, issue: null }),
            preserveScroll: true,
            preserveState: true,
        })
    }

    return {
        issue: openKey !== null && issue?.key === openKey ? issue : null,
        creating,
        open,
        close,
        create: () => setCreating(true),
    }
}
