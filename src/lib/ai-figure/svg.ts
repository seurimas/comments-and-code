const FORBIDDEN =
    /<script|<foreignObject|javascript:|\son[a-z]+\s*=|<!ENTITY|\b(?:xlink:)?href\s*=\s*["'](?!#)/i

/** Model output is untrusted: pull out the <svg> element and reject anything that can execute or fetch. */
export function extractSvg(text: string): string {
    const match = text.match(/<svg[\s\S]*<\/svg>/i)
    if (!match) throw new Error('The model response contained no <svg> element.')
    if (FORBIDDEN.test(match[0])) throw new Error('The generated SVG contains disallowed content.')
    return match[0]
}

/** SVGs are only ever shown through <img>, where scripts do not run. */
export function svgToDataUri(svg: string): string {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
