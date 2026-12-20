import { Form, Head, setLayoutProps } from '@inertiajs/react'
import { useState } from 'react'

import Field from '@/components/field'
import PasswordInput from '@/components/password-input'
import PasswordRules from '@/components/password-rules'
import SubmitButton from '@/components/submit-button'
import { useTrans } from '@/lib/i18n'
import { update } from '@/routes/password'

type Props = {
    token: string
    email: string
    passwordRules: string
}

export default function ResetPassword({ token, email, passwordRules }: Readonly<Props>) {
    const { t } = useTrans()
    const [password, setPassword] = useState('')

    setLayoutProps({ title: 'Choose a new password', description: t('For :email', { email }) })

    return (
        <>
            <Head title={t('Choose a new password')} />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                noValidate
            >
                {({ processing, errors }) => (
                    <>
                        <Field label={t('New password')} htmlFor="password" error={errors.password ?? errors.email}>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                placeholder={t('Create a password')}
                                passwordrules={passwordRules}
                                onChange={(event) => setPassword(event.target.value)}
                                aria-invalid={Boolean(errors.password)}
                            />
                        </Field>
                        <PasswordRules rules={passwordRules} value={password} />

                        <Field
                            label={t('Confirm password')}
                            htmlFor="password_confirmation"
                            error={errors.password_confirmation}
                        >
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder={t('Repeat the password')}
                                aria-invalid={Boolean(errors.password_confirmation)}
                            />
                        </Field>

                        <SubmitButton processing={processing} className="w-full" data-test="reset-password-button">
                            {t('Update password')}
                        </SubmitButton>
                    </>
                )}
            </Form>
        </>
    )
}
