import { defineEventHandler, HTTPError } from 'nitro/h3'
import { getIconSet } from '../utils/icons'

export default defineEventHandler(async (event) => {
    let prefix = event.context.params?.prefix
    if (!prefix)
        throw new HTTPError({
            statusCode: 400,
            statusMessage: 'Missing prefix',
        })

    if (prefix.endsWith('.json')) prefix = prefix.slice(0, -5)

    const iconSet = await getIconSet(prefix)
    if (!iconSet)
        throw new HTTPError({
            statusCode: 404,
            statusMessage: `Icon set "${prefix}" not found`,
        })

    return iconSet
})
