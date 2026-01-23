import { defineHandler, getQuery, HTTPError } from 'nitro/h3'

import { getAllPrefixes, getIconSet } from '../utils/icons'

/**
 * GET /keywords
 * Returns list of keywords that contain requested keyword (for autocomplete)
 * Query params: prefix or keyword (required)
 */
export default defineHandler(async (event) => {
    const query = getQuery(event)
    const prefixParam = (query.prefix as string | undefined)?.toLowerCase()
    const keywordParam = (query.keyword as string | undefined)?.toLowerCase()

    const searchTerm = prefixParam ?? keywordParam

    if (!searchTerm)
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing required parameter: prefix or keyword',
        })

    // Collect all unique keywords (icon names) that match
    const keywords = new Set<string>()
    const prefixes = getAllPrefixes()

    for (const prefix of prefixes) {
        const iconSet = await getIconSet(prefix)
        if (!iconSet) continue

        // Get all icon names as keywords
        const icons = Object.keys(iconSet.icons || {})
        for (const iconName of icons)
            if (iconName.toLowerCase().includes(searchTerm)) keywords.add(iconName)

        // Also include aliases
        if (iconSet.aliases)
            for (const aliasName of Object.keys(iconSet.aliases))
                if (aliasName.toLowerCase().includes(searchTerm)) keywords.add(aliasName)
    }

    // Return sorted array of keywords
    return Array.from(keywords).sort().slice(0, 100)
})
