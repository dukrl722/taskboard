import { Eye, EyeOff } from 'lucide-react'
import type { ComponentProps, Ref } from 'react'
import { useState } from 'react'

import FieldInput from '@/components/field-input'
import { useTrans } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export default function PasswordInput({
    className,
    ref,
    ...props
}: Readonly<Omit<ComponentProps<'input'>, 'type'> & { ref?: Ref<HTMLInputElement> }>) {
    const { t } = useTrans()
    const [showPassword, setShowPassword] = useState(false)

    return (
        <div className="relative">
            <FieldInput
                type={showPassword ? 'text' : 'password'}
                className={cn('pr-10', className)}
                ref={ref}
                {...props}
            />
            <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1 right-1 grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-column aria-pressed:text-link"
                aria-label={t('Show password')}
                aria-pressed={showPassword}
            >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
        </div>
    )
}
