import { defineHandler, getQuery } from 'nitro/h3'

import { getAllPrefixes, getIconSet } from '../utils/icons'

/**
 * GET /last-modified
 * Returns last modification time of requested icon sets
 * Query params: prefix (optional), prefixes (optional)
 */
export default defineHandler(async (event) => {
    const query = getQuery(event)
    const prefixParam = query.prefix as string | undefined
    const prefixesParam = query.prefixes as string | undefined

    let prefixesToLoad = getAllPrefixes()

    // Filter by single prefix
    if (prefixParam) {
        prefixesToLoad = prefixesToLoad.filter((p) => p === prefixParam)
    }

    // Filter by multiple prefixes (comma-separated, supports partial match with "-")
    if (prefixesParam) {
        const requestedPrefixes = prefixesParam.split(',').map((p) => p.trim())
        prefixesToLoad = prefixesToLoad.filter((p) =>
            requestedPrefixes.some((req) => {
                if (req.endsWith('-')) return p.startsWith(req) || p === req.slice(0, -1)

                return p === req
            })
        )
    }

    const lastModified: Record<string, number> = {}

    for (const prefix of prefixesToLoad) {
        const iconSet = await getIconSet(prefix)
        if (iconSet?.lastModified) lastModified[prefix] = iconSet.lastModified
    }

    return { lastModified }
})
