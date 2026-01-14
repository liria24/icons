import { getIconData, iconToHTML, iconToSVG } from '@iconify/utils'
import { defineEventHandler, HTTPError, setResponseHeader } from 'nitro/h3'
import { getIconSet } from '../../utils/icons'

export default defineEventHandler(async (event) => {
    const { prefix, name: rawName } = event.context.params ?? {}
    if (!prefix || !rawName)
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing prefix or name',
        })

    // Determine format from extension
    let name = rawName
    let format = 'json'

    if (name.endsWith('.svg')) {
        name = name.slice(0, -4)
        format = 'svg'
    } else if (name.endsWith('.json')) {
        name = name.slice(0, -5)
        format = 'json'
    }

    const iconSet = await getIconSet(prefix)
    if (!iconSet)
        throw new HTTPError({
            statusCode: 404,
            statusMessage: `Icon set "${prefix}" not found`,
        })

    const iconData = getIconData(iconSet, name)
    if (!iconData)
        throw new HTTPError({
            statusCode: 404,
            statusMessage: `Icon "${name}" not found in set "${prefix}"`,
        })

    if (format === 'svg') {
        const svgData = iconToSVG(iconData)
        const svg = iconToHTML(svgData.body, svgData.attributes)
        setResponseHeader(event, 'Content-Type', 'image/svg+xml')
        return svg
    }

    return iconData
})
