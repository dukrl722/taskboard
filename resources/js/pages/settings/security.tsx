import { Form, Head } from '@inertiajs/react'
import { useRef, useState } from 'react'

import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController'
import Field from '@/components/field'
import Heading from '@/components/heading'
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys'
import ManagePasskeys from '@/components/manage-passkeys'
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor'
import ManageTwoFactor from '@/components/manage-two-factor'
import PasswordInput from '@/components/password-input'
import PasswordRules from '@/components/password-rules'
import SettingsCard from '@/components/settings-card'
import SubmitButton from '@/components/submit-button'
import { useTrans } from '@/lib/i18n'
import { edit } from '@/routes/security'

type Props = { passwordRules: string } & ManagePasskeysProps & ManageTwoFactorProps

export default function Security(props: Readonly<Props>) {
    const { t } = useTrans()
    const passwordInput = useRef<HTMLInputElement>(null)
    const currentPasswordInput = useRef<HTMLInputElement>(null)
    const [password, setPassword] = useState('')

    return (
        <>
            <Head title={t('Security settings')} />

            <SettingsCard>
                <Heading
                    variant="small"
                    title={t('Password')}
                    description={t("Choose a strong password you don't use elsewhere.")}
                />

                <Form
                    {...SecurityController.update.form()}
                    options={{ preserveScroll: true }}
                    resetOnError={['password', 'password_confirmation', 'current_password']}
                    resetOnSuccess
                    onSuccess={() => setPassword('')}
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus()
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus()
                        }
                    }}
                    noValidate
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="grid max-w-105">
                                <Field
                                    label={t('Current password')}
                                    htmlFor="current_password"
                                    error={errors.current_password}
                                >
                                    <PasswordInput
                                        id="current_password"
                                        ref={currentPasswordInput}
                                        name="current_password"
                                        autoComplete="current-password"
                                        placeholder={t('Enter current password')}
                                        aria-invalid={Boolean(errors.current_password)}
                                    />
                                </Field>

                                <Field label={t('New password')} htmlFor="password" error={errors.password}>
                                    <PasswordInput
                                        id="password"
                                        ref={passwordInput}
                                        name="password"
                                        autoComplete="new-password"
                                        placeholder={t('Create a password')}
                                        passwordrules={props.passwordRules}
                                        onChange={(event) => setPassword(event.target.value)}
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                </Field>
                                <PasswordRules rules={props.passwordRules} value={password} />

                                <Field
                                    label={t('Confirm new password')}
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
                            </div>

                            <div className="mt-1 flex justify-end">
                                <SubmitButton processing={processing} data-test="update-password-button">
                                    {t('Update password')}
                                </SubmitButton>
                            </div>
                        </>
                    )}
                </Form>
            </SettingsCard>

            {props.canManageTwoFactor && (
                <SettingsCard>
                    <ManageTwoFactor
                        canManageTwoFactor={props.canManageTwoFactor}
                        requiresConfirmation={props.requiresConfirmation}
                        twoFactorEnabled={props.twoFactorEnabled}
                    />
                </SettingsCard>
            )}

            {props.canManagePasskeys && (
                <SettingsCard>
                    <ManagePasskeys canManagePasskeys={props.canManagePasskeys} passkeys={props.passkeys} />
                </SettingsCard>
            )}
        </>
    )
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Settings',
            href: edit(),
        },
    ],
}
