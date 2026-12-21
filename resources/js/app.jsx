import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { DialogProvider } from '@/Components/Dialog';

const appName = import.meta.env.VITE_APP_NAME || 'DIGITrack';

createInertiaApp({
    title: (title) => title ? `${title} | ${appName}` : appName,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <DialogProvider>
                <App {...props} />
            </DialogProvider>,
        );
    },
    progress: {
        color: '#4B5563',
    },
});