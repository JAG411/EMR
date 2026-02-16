#!/usr/bin/env node
/**
 * Dependency consistency checker for monorepo
 * Detects duplicate dependencies with different versions across packages
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const rootDir = process.cwd()
const packagesDir = join(rootDir, 'packages')

function readPackageJson(path) {
	try {
		const content = readFileSync(path, 'utf-8')
		return JSON.parse(content)
	} catch (_error) {
		return null
	}
}

function getAllPackages() {
	const packages = []
	const rootPkg = readPackageJson(join(rootDir, 'package.json'))
	if (rootPkg) {
		packages.push({ name: 'root', path: rootDir, pkg: rootPkg })
	}

	const dirs = readdirSync(packagesDir)
	for (const dir of dirs) {
		const pkgPath = join(packagesDir, dir, 'package.json')
		if (statSync(join(packagesDir, dir)).isDirectory()) {
			const pkg = readPackageJson(pkgPath)
			if (pkg) {
				packages.push({
					name: pkg.name || dir,
					path: join(packagesDir, dir),
					pkg,
				})
			}
		}
	}

	return packages
}

function normalizeVersion(version) {
	// Remove ^, ~, >=, etc. for comparison
	return version.replace(/^[\^~>=<]/, '')
}

function collectDependencies(packages) {
	const depsMap = new Map()

	for (const { name, pkg } of packages) {
		const allDeps = {
			...pkg.dependencies,
			...pkg.devDependencies,
		}

		for (const [depName, version] of Object.entries(allDeps || {})) {
			if (!depsMap.has(depName)) {
				depsMap.set(depName, [])
			}
			depsMap.get(depName).push({
				package: name,
				version,
				normalized: normalizeVersion(version),
				isDev: depName in (pkg.devDependencies || {}),
			})
		}
	}

	return depsMap
}

function findInconsistencies(depsMap) {
	const inconsistencies = []

	for (const [depName, occurrences] of depsMap.entries()) {
		if (occurrences.length < 2) continue

		const versions = new Set(occurrences.map(o => o.normalized))
		if (versions.size > 1) {
			inconsistencies.push({
				dependency: depName,
				occurrences,
				uniqueVersions: Array.from(versions),
			})
		}
	}

	return inconsistencies
}

function main() {
	console.log('🔍 Checking dependency consistency...\n')

	const packages = getAllPackages()
	console.log(`Found ${packages.length} packages:\n`)

	// biome-ignore lint/suspicious/useIterableCallbackReturn: <useful message>
	packages.forEach(p => console.log(`  - ${p.name}`))
	console.log('')

	const depsMap = collectDependencies(packages)
	const inconsistencies = findInconsistencies(depsMap)

	if (inconsistencies.length === 0) {
		console.log('✅ All dependencies are consistent across packages!\n')
		return 0
	}

	console.log(`⚠️  Found ${inconsistencies.length} inconsistent dependencies:\n`)

	for (const issue of inconsistencies) {
		console.log(`📦 ${issue.dependency}`)
		console.log(`   Versions found: ${issue.uniqueVersions.join(', ')}\n`)

		const byVersion = new Map()
		for (const occ of issue.occurrences) {
			if (!byVersion.has(occ.normalized)) {
				byVersion.set(occ.normalized, [])
			}
			byVersion.get(occ.normalized).push(occ)
		}

		for (const [version, occs] of byVersion.entries()) {
			const packages = occs.map(o => o.package).join(', ')
			const types = occs.map(o => (o.isDev ? 'dev' : 'prod')).join(', ')
			console.log(`   ${version}: ${packages} (${types})`)
		}
		console.log('')
	}

	console.log('\n💡 Recommendations:')
	console.log('   1. Move shared devDependencies to root package.json')
	console.log('   2. Use the same version for shared runtime dependencies')
	console.log('   3. Consider using exact versions for build tools')
	console.log('   4. Run: bun install to update lock file\n')

	return 1
}

process.exit(main())
