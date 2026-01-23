import { getIcons, getIconsCSS } from '@iconify/utils'
import { defineHandler, getQuery, HTTPError } from 'nitro/h3'

import { getIconSet } from '../utils/icons'

/**
 * GET /{prefix}.json - Returns icon set data (full or filtered by icons param)
 * GET /{prefix}.json?icons={icons} - Returns icon set with only requested icons
 * GET /{prefix}.css?icons={icons} - Generates CSS for icons
 */
export default defineHandler(async (event) => {
    let prefix = event.context.params?.prefix
    if (!prefix)
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing prefix',
        })

    // Determine format from extension
    let format: 'json' | 'css' = 'json'

    if (prefix.endsWith('.json')) {
        prefix = prefix.slice(0, -5)
        format = 'json'
    } else if (prefix.endsWith('.css')) {
        prefix = prefix.slice(0, -4)
        format = 'css'
    }

    const iconSet = await getIconSet(prefix)
    if (!iconSet)
        throw new HTTPError({
            statusCode: 404,
            statusMessage: `Icon set "${prefix}" not found`,
        })

    const query = getQuery(event)
    const iconsParam = query.icons as string | undefined

    // Handle CSS generation
    if (format === 'css') {
        if (!iconsParam)
            throw new HTTPError({
                statusCode: 400,
                statusMessage: 'Missing required parameter: icons',
            })

        const iconNames = iconsParam.split(',').map((name) => name.trim())

        // Get optional parameters
        const selector = (query.iconSelector ?? query.selector) as string | undefined
        const commonSelector = (query.commonSelector ?? query.common) as string | undefined
        const varName = (query.varName ?? query.var) as string | undefined
        const forceSquare = query.forceSquare === 'true' || query.square === 'true'
        const color = query.color as string | undefined
        const mode = query.mode as 'mask' | 'background' | undefined

        const css = getIconsCSS(iconSet, iconNames, {
            iconSelector: selector,
            commonSelector,
            varName: varName ?? undefined,
            forceSquare,
            color,
            mode,
        })

        // Set download header if requested
        if (query.download === 'true' || query.download === '1')
            event.res.headers.set('Content-Disposition', `attachment; filename="${prefix}.css"`)

        event.res.headers.set('Content-Type', 'text/css')
        return css
    }

    // Handle JSON - if icons param is specified, return only those icons
    if (iconsParam) {
        const iconNames = iconsParam.split(',').map((name) => name.trim())
        const filteredIconSet = getIcons(iconSet, iconNames)

        if (!filteredIconSet)
            throw new HTTPError({
                statusCode: 404,
                statusMessage: `Requested icons not found in set "${prefix}"`,
            })

        return filteredIconSet
    }

    // Return full icon set JSON
    return iconSet
})
