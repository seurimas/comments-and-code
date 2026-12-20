import {
    createAgentSession,
    DefaultResourceLoader,
    getAgentDir,
    ModelRuntime,
    SessionManager,
    SettingsManager,
} from '@earendil-works/pi-coding-agent'

export type PiResult = {
    text: string
    systemPrompt: string
    provider: string
    model: string
}

/**
 * Runs one stateless pi session: fixed system prompt, no tools, no context files,
 * no skills or extensions, nothing persisted. The model sees only `request`.
 */
export async function runPi(systemPrompt: string, request: string): Promise<PiResult> {
    const provider = process.env.PI_PROVIDER
    const modelId = process.env.PI_MODEL
    if (!provider || !modelId) throw new Error('Set PI_PROVIDER and PI_MODEL.')

    const modelRuntime = await ModelRuntime.create()
    if (process.env.PI_API_KEY) await modelRuntime.setRuntimeApiKey(provider, process.env.PI_API_KEY)

    const model = modelRuntime.getModel(provider, modelId)
    if (!model) throw new Error(`Unknown model ${provider}/${modelId}.`)

    const cwd = process.cwd()
    const settingsManager = SettingsManager.inMemory({
        compaction: { enabled: false },
        retry: { enabled: true, maxRetries: 2 },
    })

    const resourceLoader = new DefaultResourceLoader({
        cwd,
        agentDir: getAgentDir(),
        settingsManager,
        noExtensions: true,
        noSkills: true,
        noPromptTemplates: true,
        noThemes: true,
        noContextFiles: true,
        systemPrompt,
        // Forcing the prompt stops pi from appending its own <model> and <cwd> sections.
        extensionFactories: [
            (pi) => {
                pi.on('before_agent_start', () => ({ systemPrompt }))
            },
        ],
    })
    await resourceLoader.reload()

    const { session } = await createAgentSession({
        cwd,
        model,
        thinkingLevel: 'off',
        modelRuntime,
        resourceLoader,
        noTools: 'all',
        sessionManager: SessionManager.inMemory(cwd),
        settingsManager,
    })

    try {
        await session.prompt(request)

        const last = [...session.messages].reverse().find((m) => m.role === 'assistant')
        if (last?.role === 'assistant' && last.stopReason === 'error') {
            throw new Error(last.errorMessage ?? 'The model request failed.')
        }

        return {
            text: session.getLastAssistantText() ?? '',
            systemPrompt,
            provider,
            model: modelId,
        }
    } finally {
        session.dispose()
    }
}
