import type { IconifyJSON } from '@iconify/types'

import { iconSets } from '../icons'

const cache = new Map<string, IconifyJSON>()

export async function getIconSet(prefix: string): Promise<IconifyJSON | null> {
    const cached = cache.get(prefix)
    if (cached) return cached

    const loader = iconSets[prefix]
    if (!loader) return null

    try {
        const iconSet = (await loader()).default
        cache.set(prefix, iconSet)
        return iconSet
    } catch (error) {
        console.error(`Error loading icon set ${prefix}:`, error)
        return null
    }
}

/**
 * Get all available icon set prefixes
 */
export function getAllPrefixes(): string[] {
    return Object.keys(iconSets)
}

/**
 * Load all icon sets and return them as a record
 */
export async function getAllIconSets(): Promise<Record<string, IconifyJSON>> {
    const prefixes = getAllPrefixes()
    const result: Record<string, IconifyJSON> = {}

    for (const prefix of prefixes) {
        const iconSet = await getIconSet(prefix)
        if (iconSet) result[prefix] = iconSet
    }

    return result
}
