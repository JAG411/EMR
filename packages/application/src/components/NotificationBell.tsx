import { useState } from 'react'
import { type Notification, useNotifications } from './NotificationProvider'

export function NotificationBell() {
	const { notifications, unreadCount, markAsRead } = useNotifications()
	const [open, setOpen] = useState(false)

	return (
		<div className="relative">
			<button
				type="button"
				onClick={() => setOpen(o => !o)}
				className="relative p-2 text-white hover:text-gray-300"
				aria-label="Notifications"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					className="h-6 w-6"
					fill="none"
					viewBox="0 0 24 24"
					stroke="currentColor"
					aria-hidden="true"
				>
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth={2}
						d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
					/>
				</svg>
				{unreadCount > 0 && (
					<span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold leading-none text-white">
						{unreadCount > 9 ? '9+' : unreadCount}
					</span>
				)}
			</button>

			{open && (
				<div className="absolute right-0 z-50 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
					<div className="border-b border-zinc-100 px-4 py-3 text-sm font-medium dark:border-zinc-800">
						Notifications
					</div>
					{notifications.length === 0 ? (
						<p className="px-4 py-6 text-center text-sm text-zinc-400">
							No notifications
						</p>
					) : (
						notifications.map(n => (
							<NotificationRow
								key={n.id}
								notification={n}
								onRead={markAsRead}
							/>
						))
					)}
				</div>
			)}
		</div>
	)
}

function NotificationRow({
	notification: n,
	onRead,
}: {
	notification: Notification
	onRead: (id: string) => void
}) {
	return (
		<button
			type="button"
			onClick={() => {
				if (!n.isRead) onRead(n.id)
			}}
			className={`w-full border-b border-zinc-100 px-4 py-3 text-left text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50 ${n.isRead ? 'opacity-60' : 'font-medium'}`}
		>
			<p className="text-zinc-900 dark:text-white">{n.title}</p>
			<p className="mt-0.5 text-xs text-zinc-500">{n.message}</p>
		</button>
	)
}
