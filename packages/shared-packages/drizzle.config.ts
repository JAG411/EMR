import type { Config } from 'drizzle-kit'

function getEnvVar(name: string): string {
	const value = process.env[name]
	if (!value) {
		throw new Error(
			`Missing required environment variable: ${name}. Please set it in your .env file or environment.`,
		)
	}
	return value
}

const config: Config = {
	schema: './src/db/drizzle-out/schema.ts',
	out: './src/db/drizzle-out',
	dialect: 'sqlite',
	driver: 'd1-http',
	dbCredentials: {
		accountId: getEnvVar('CLOUDFLARE_ACCOUNT_ID'),
		databaseId: getEnvVar('CLOUDFLARE_DATABASE_ID'),
		token: getEnvVar('CLOUDFLARE_D1_TOKEN'),
	},
	tablesFilter: ['!_cf_KV'],
}

export default config satisfies Config
