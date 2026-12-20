'use client'

import React, { useState } from 'react'

import { svgToDataUri } from '@/lib/ai-figure/svg'
import type { AiFigureFields } from '@/lib/ai-figure/types'

export function AiFigure({ alt, caption, turns }: AiFigureFields) {
    const [auditing, setAuditing] = useState(false)
    // -1 selects the System tab; 0.. selects a turn.
    const [step, setStep] = useState(0)

    const latest = turns[turns.length - 1]
    if (!latest) return null

    const current = step >= 0 ? turns[Math.min(step, turns.length - 1)] : undefined

    const toggleAudit = () => {
        setStep(0)
        setAuditing(!auditing)
    }

    return (
        <figure className="ai-figure">
            <div className="ai-figure__bar">
                <button type="button" onClick={toggleAudit}>
                    {auditing ? 'Back' : 'Audit'}
                </button>
            </div>

            {auditing ? (
                <div className="ai-figure__audit">
                    <div role="tablist" className="ai-figure__tabs">
                        <button type="button" role="tab" aria-selected={!current} onClick={() => setStep(-1)}>
                            System
                        </button>
                        {turns.map((turn, i) => (
                            <button
                                key={turn.id}
                                type="button"
                                role="tab"
                                aria-selected={turn === current}
                                onClick={() => setStep(i)}
                            >
                                {i + 1}
                            </button>
                        ))}
                    </div>
                    <div role="tabpanel">
                        {current ? (
                            <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={svgToDataUri(current.svg)} alt={`Result of: ${current.instruction}`} />
                                {current.request && (
                                    <details>
                                        <summary>Exact request sent to the model</summary>
                                        <pre>{current.request}</pre>
                                    </details>
                                )}
                                {current.model && (
                                    <p className="ai-figure__model">
                                        Model: {current.provider}/{current.model}
                                    </p>
                                )}
                            </>
                        ) : (
                            <pre>{turns.find((turn) => turn.systemPrompt)?.systemPrompt}</pre>
                        )}
                    </div>
                </div>
            ) : (
                <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={svgToDataUri(latest.svg)} alt={alt} />
                    {caption && <figcaption>{caption}</figcaption>}
                </>
            )}
        </figure>
    )
}
