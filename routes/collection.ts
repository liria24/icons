import { defineHandler, getQuery, HTTPError } from 'nitro/h3'

import { getIconSet } from '../utils/icons'

interface CollectionResponse {
    prefix: string
    total: number
    title?: string
    info?: Record<string, unknown>
    uncategorized?: string[]
    categories?: Record<string, string[]>
    hidden?: string[]
    aliases?: Record<string, string>
    chars?: Record<string, string>
}

/**
 * GET /collection
 * Returns list of icons in an icon set
 * Query params: prefix (required), info (optional), chars (optional)
 */
export default defineHandler(async (event) => {
    const query = getQuery(event)
    const prefix = query.prefix as string | undefined
    const includeInfo = query.info === 'true' || query.info === '1'
    const includeChars = query.chars === 'true' || query.chars === '1'

    if (!prefix)
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing required parameter: prefix',
        })

    const iconSet = await getIconSet(prefix)
    if (!iconSet)
        throw new HTTPError({
            statusCode: 404,
            statusMessage: `Icon set "${prefix}" not found`,
        })

    // Build response
    const response: CollectionResponse = {
        prefix: iconSet.prefix,
        total: 0,
    }

    // Add title
    if (iconSet.info?.name) response.title = iconSet.info.name

    // Add info if requested
    if (includeInfo && iconSet.info)
        response.info = iconSet.info as unknown as Record<string, unknown>

    // Collect icons
    const icons = Object.keys(iconSet.icons || {})
    response.total = icons.length

    // Check for categories in metadata
    if (iconSet.categories) {
        response.categories = iconSet.categories as Record<string, string[]>
        // Icons not in any category go to uncategorized
        const categorizedIcons = new Set<string>()
        for (const category of Object.values(iconSet.categories))
            for (const icon of category as string[]) categorizedIcons.add(icon)

        const uncategorized = icons.filter((icon) => !categorizedIcons.has(icon))
        if (uncategorized.length > 0) response.uncategorized = uncategorized
    } else {
        // All icons are uncategorized
        response.uncategorized = icons
    }

    // Add aliases
    if (iconSet.aliases && Object.keys(iconSet.aliases).length > 0) {
        const aliasMap: Record<string, string> = {}
        for (const [alias, data] of Object.entries(iconSet.aliases)) {
            if (typeof data === 'object' && data !== null && 'parent' in data)
                aliasMap[alias] = data.parent as string
        }
        if (Object.keys(aliasMap).length > 0) response.aliases = aliasMap
    }

    // Add hidden icons if present (extended metadata, not in base IconifyJSON type)
    const extendedIconSet = iconSet as typeof iconSet & { hidden?: string[] }
    if (extendedIconSet.hidden && extendedIconSet.hidden.length > 0)
        response.hidden = extendedIconSet.hidden

    // Add chars if requested and present
    if (includeChars && iconSet.chars) response.chars = iconSet.chars

    return response
})
