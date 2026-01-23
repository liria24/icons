import type { IconifyInfo } from '@iconify/types'

import { defineHandler, getQuery } from 'nitro/h3'

import { getAllPrefixes, getIconSet } from '../utils/icons'

/**
 * GET /collections
 * Returns list of available icon sets with their info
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

    const result: Record<string, IconifyInfo> = {}

    for (const prefix of prefixesToLoad) {
        const iconSet = await getIconSet(prefix)
        if (iconSet?.info) result[prefix] = iconSet.info
    }

    return result
})
