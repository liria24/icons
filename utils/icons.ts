import type { IconifyJSON } from '@iconify/types'
import { iconSets } from '../icons'

const cache = new Map<string, IconifyJSON>()

export async function getIconSet(prefix: string): Promise<IconifyJSON | null> {
    if (cache.has(prefix)) {
        return cache.get(prefix)!
    }

    const loader = iconSets[prefix]
    if (!loader) {
        return null
    }

    try {
        const iconSet = (await loader()).default
        cache.set(prefix, iconSet)
        return iconSet
    } catch (error) {
        console.error(`Error loading icon set ${prefix}:`, error)
        return null
    }
}
