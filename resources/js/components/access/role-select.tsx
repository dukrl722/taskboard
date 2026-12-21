import type { SelectHTMLAttributes } from 'react'

import NativeSelect from '@/components/native-select'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & {
    options: { value: string; label: string }[]
    onChange: (value: string) => void
}

export default function RoleSelect({ options, onChange, ...props }: Readonly<Props>) {
    return (
        <NativeSelect {...props} variant="ghost" onChange={(event) => onChange(event.target.value)}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </NativeSelect>
    )
}
