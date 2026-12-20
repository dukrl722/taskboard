import { createInertiaApp, router } from '@inertiajs/react'
import { configureEcho, echo } from '@laravel/echo-react'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { initializeTheme } from '@/hooks/use-appearance'
import AppLayout from '@/layouts/app-layout'
import AuthLayout from '@/layouts/auth-layout'
import SettingsLayout from '@/layouts/settings/layout'

configureEcho({ broadcaster: 'reverb' })

router.on('before', (event) => {
    const socketId = echo().socketId()

    if (socketId) {
        event.detail.visit.headers['X-Socket-ID'] = socketId
    }
})

const appName = import.meta.env.VITE_APP_NAME || 'Laravel'

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'projects/create':
                return null
            case name.startsWith('auth/'):
                return AuthLayout
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout]
            default:
                return AppLayout
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster
                    position="bottom-center"
                    toastOptions={{
                        unstyled: true,
                        className: 'rounded-lg bg-foreground px-4 py-2.5 text-sm text-background shadow-lg',
                    }}
                />
            </TooltipProvider>
        )
    },
    progress: {
        color: '#4B5563',
    },
})

// This will set light / dark mode on load...
initializeTheme()
