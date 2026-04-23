import { TanStackDevtools } from '@tanstack/react-devtools'
import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import Header from '../components/Header'
import { THEME_SCRIPT, ThemeProvider } from '../components/theme-provider'

import appCss from '../styles.css?url'

import { NotificationProvider } from '@/components/NotificationProvider'

export const Route = createRootRoute({
	scripts: () => [{ children: THEME_SCRIPT }],
	head: () => ({
		meta: [
			{
				charSet: 'utf-8',
			},
			{
				name: 'viewport',
				content: 'width=device-width, initial-scale=1',
			},
			{
				title: 'TanStack Start Starter',
			},
		],
		links: [
			{
				rel: 'stylesheet',
				href: appCss,
			},
		],
	}),

	shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head suppressHydrationWarning>
				<HeadContent />
			</head>
			<body className="bg-background text-foreground min-h-screen">
				<ThemeProvider>
					<NotificationProvider>
						<Header />
						{children}
						<TanStackDevtools
							config={{
								position: 'bottom-right',
							}}
							plugins={[
								{
									name: 'Tanstack Router',
									render: <TanStackRouterDevtoolsPanel />,
								},
							]}
						/>
					</NotificationProvider>
					<Scripts />
				</ThemeProvider>
			</body>
		</html>
	)
}
