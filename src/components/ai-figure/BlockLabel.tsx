'use client'

import { Pill, SectionTitle, useCollapsible, useConfig, useField } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { FigureTurn } from '@/lib/ai-figure/types'

type Id = number | string

const lastSvg = (turns?: FigureTurn[] | null) => turns?.[turns.length - 1]?.svg

/** Block header: the label while expanded, only the figure's SVG while collapsed. */
export function BlockLabel() {
    const { isCollapsed } = useCollapsible()
    const {
        config: {
            routes: { api },
        },
    } = useConfig()
    const turns = useField<FigureTurn[]>({ path: 'turns' }).value
    const figure = useField<Id | { id: Id } | null>({ path: 'figure' }).value
    const caption = useField<string>({ path: 'caption' }).value
    const figureId = figure && typeof figure === 'object' ? figure.id : figure

    const [linked, setLinked] = useState<{ svg?: string; caption?: string | null }>({})

    useEffect(() => {
        if (!isCollapsed || !figureId) {
            setLinked({})
            return
        }
        const controller = new AbortController()
        fetch(`${api}/ai-figures/${figureId}?depth=0`, { credentials: 'include', signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) return
                const data = (await res.json()) as { turns?: FigureTurn[]; caption?: string | null }
                setLinked({ svg: lastSvg(data.turns), caption: data.caption })
            })
            .catch(() => {})
        return () => controller.abort()
    }, [api, figureId, isCollapsed])

    if (!isCollapsed) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Pill pillStyle="white" size="small">
                    AI figure
                </Pill>
                <SectionTitle path="blockName" readOnly={false} />
            </div>
        )
    }

    const svg = figureId ? linked.svg : lastSvg(turns)
    const text = figureId ? linked.caption : caption
    if (!svg) return <span>AI figure</span>

    // Mirrors the frontend `.ai-figure` card.
    return (
        <figure
            style={{
                margin: 0,
                border: '1px solid #d8dee4',
                borderRadius: 8,
                background: '#fff',
                overflow: 'hidden',
            }}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={svgToDataUri(svg)}
                alt=""
                style={{ display: 'block', maxWidth: '100%', maxHeight: 240, margin: '0 auto', padding: '1rem', boxSizing: 'border-box' }}
            />
            {text && (
                <figcaption
                    style={{
                        padding: '0.6rem 1rem',
                        borderTop: '1px solid #eaeef2',
                        background: '#f6f8fa',
                        color: '#57606a',
                        fontSize: '0.875rem',
                        lineHeight: 1.4,
                        textAlign: 'center',
                    }}
                >
                    {text}
                </figcaption>
            )}
        </figure>
    )
}
