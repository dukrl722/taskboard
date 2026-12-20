import { Form, Head } from '@inertiajs/react'

import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController'
import Field from '@/components/field'
import PasskeyVerify from '@/components/passkey-verify'
import PasswordInput from '@/components/password-input'
import SubmitButton from '@/components/submit-button'
import { useTrans } from '@/lib/i18n'
import { store } from '@/routes/password/confirm'

export default function ConfirmPassword() {
    const { t } = useTrans()

    return (
        <>
            <Head title={t('Confirm password')} />

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label={t('Confirm with passkey')}
                loadingLabel={t('Confirming...')}
                separator={t('Or confirm with password')}
            />

            <Form {...store.form()} resetOnSuccess={['password']}>
                {({ processing, errors }) => (
                    <>
                        <Field label={t('Password')} htmlFor="password" error={errors.password}>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder={t('Enter password')}
                                autoComplete="current-password"
                                aria-invalid={Boolean(errors.password)}
                            />
                        </Field>

                        <SubmitButton processing={processing} className="w-full" data-test="confirm-password-button">
                            {t('Confirm password')}
                        </SubmitButton>
                    </>
                )}
            </Form>
        </>
    )
}

ConfirmPassword.layout = {
    title: 'Confirm your password',
    description: 'This is a secure area. Confirm your password before continuing.',
}
