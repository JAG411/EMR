import { ThemeToggle } from "./theme-toggle";

export default function Header() {
	return (
		<header className="p-4 flex items-center bg-gray-800 text-white shadow-lg">
			Hello World
			<ThemeToggle />
		</header>
	)
}
