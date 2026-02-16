import { describe, expect, it } from 'vitest'
import { sharedFunction } from '../src/index'

describe('shared-packages', () => {
	it('should export sharedFunction', () => {
		expect(sharedFunction()).toBe('Hello from shared packages!')
	})
})
