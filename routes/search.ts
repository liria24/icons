import type { IconifyInfo } from '@iconify/types'

import { defineHandler, getQuery, HTTPError } from 'nitro/h3'

import { getAllPrefixes, getIconSet } from '../utils/icons'

interface SearchResponse {
    icons: string[]
    total: number
    limit: number
    start: number
    collections: Record<string, IconifyInfo>
    request: Record<string, string>
}

const DEFAULT_LIMIT = 64
const MIN_LIMIT = 32
const MAX_LIMIT = 999

/**
 * GET /search
 * Returns list of icons that match a keyword
 * Query params: query (required), limit, start, prefix, prefixes, category
 */
export default defineHandler(async (event) => {
    const query = getQuery(event)
    const searchQuery = (query.query as string | undefined)?.toLowerCase()
    const limitParam = query.limit ? Number(query.limit) : DEFAULT_LIMIT
    const startParam = query.start ? Number(query.start) : 0
    const prefixParam = query.prefix as string | undefined
    const prefixesParam = query.prefixes as string | undefined

    if (!searchQuery) {
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing required parameter: query',
        })
    }

    // Clamp limit
    const limit = Math.min(Math.max(limitParam, MIN_LIMIT), MAX_LIMIT)

    let prefixesToSearch = getAllPrefixes()

    // Filter by single prefix
    if (prefixParam) {
        prefixesToSearch = prefixesToSearch.filter((p) => p === prefixParam)
    }

    // Filter by multiple prefixes
    if (prefixesParam) {
        const requestedPrefixes = prefixesParam.split(',').map((p) => p.trim())
        prefixesToSearch = prefixesToSearch.filter((p) =>
            requestedPrefixes.some((req) => {
                if (req.endsWith('-')) {
                    return p.startsWith(req) || p === req.slice(0, -1)
                }
                return p === req
            })
        )
    }

    // Search through all icon sets
    const matchedIcons: string[] = []
    const usedCollections = new Set<string>()

    for (const prefix of prefixesToSearch) {
        const iconSet = await getIconSet(prefix)
        if (!iconSet) continue

        // Search in icon names
        const icons = Object.keys(iconSet.icons || {})
        for (const iconName of icons) {
            if (iconName.toLowerCase().includes(searchQuery)) {
                matchedIcons.push(`${prefix}:${iconName}`)
                usedCollections.add(prefix)

                // Stop if we've found enough
                if (matchedIcons.length >= startParam + limit) {
                    break
                }
            }
        }

        // Also search in aliases
        if (iconSet.aliases) {
            for (const aliasName of Object.keys(iconSet.aliases)) {
                if (aliasName.toLowerCase().includes(searchQuery)) {
                    matchedIcons.push(`${prefix}:${aliasName}`)
                    usedCollections.add(prefix)

                    if (matchedIcons.length >= startParam + limit) {
                        break
                    }
                }
            }
        }
    }

    // Apply pagination
    const paginatedIcons = matchedIcons.slice(startParam, startParam + limit)

    // Build collections info
    const collections: Record<string, IconifyInfo> = {}
    for (const prefix of usedCollections) {
        const iconSet = await getIconSet(prefix)
        if (iconSet?.info) {
            collections[prefix] = iconSet.info
        }
    }

    const response: SearchResponse = {
        icons: paginatedIcons,
        total: paginatedIcons.length,
        limit,
        start: startParam,
        collections,
        request: {
            query: searchQuery,
            ...(prefixParam && { prefix: prefixParam }),
            ...(prefixesParam && { prefixes: prefixesParam }),
        },
    }

    return response
})
