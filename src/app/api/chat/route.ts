import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ChatRequest {
  message: string
  conversationHistory: ChatMessage[]
}

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory }: ChatRequest = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Initialize ZAI SDK
    const zai = await ZAI.create()

    // Store the user message in simulated semantic memory
    let embeddingStatus: 'success' | 'fallback' | 'error' = 'fallback'
    
    try {
      // Add to simulated semantic memory manager
      const memoryResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/simulated-semantic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: message,
          role: 'user',
          metadata: {
            type: 'user_message',
            conversationHistory: conversationHistory.length
          }
        })
      })

      if (memoryResponse.ok) {
        const memoryData = await memoryResponse.json()
        if (memoryData.memory.semanticProcessed) {
          embeddingStatus = 'success'
        }
      }
    } catch (memoryError) {
      console.warn('Simulated semantic memory storage failed, using fallback:', memoryError)
      embeddingStatus = 'fallback'
    }

    // Get relevant context from simulated semantic memory
    let relevantContext = []
    try {
      const searchResponse = await fetch(
        `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/simulated-semantic?query=${encodeURIComponent(message)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        }
      )

      if (searchResponse.ok) {
        const searchData = await searchResponse.json()
        relevantContext = searchData.searchResults || []
      }
    } catch (searchError) {
      console.warn('Context search failed:', searchError)
    }

    // Build conversation context for the AI
    const systemPrompt = `You are a helpful AI assistant powered by Gemma 3 with AI-powered semantic memory capabilities. 

Current Status:
- Semantic Processing Status: ${embeddingStatus}
- Memory Context: ${relevantContext.length} relevant memories found
- Conversation History: ${conversationHistory.length} previous messages
- Memory Method: AI-powered semantic simulation (not true embeddings)

${relevantContext.length > 0 ? `
Relevant Context from Memory:
${relevantContext.slice(0, 3).map((ctx, i) => 
  `${i + 1}. [${ctx.role}] ${ctx.content.substring(0, 200)}${ctx.content.length > 200 ? '...' : ''} ${ctx.similarity ? `(${Math.round(ctx.similarity * 100)}% relevant)` : ''}`
).join('\n')}
` : ''}

Instructions:
- Use the relevant context to inform your response
- Maintain conversation continuity
- Be helpful and natural
- If context is relevant, reference it naturally in your response
- Note: This system uses AI to simulate semantic understanding, not true vector embeddings`

    const messages = [
      {
        role: 'system' as const,
        content: systemPrompt
      },
      ...conversationHistory.slice(-10), // Include last 10 messages for context
      {
        role: 'user' as const,
        content: message
      }
    ]

    // Generate response using ZAI chat completion
    const completion = await zai.chat.completions.create({
      messages,
      model: 'gemma-3',
      temperature: 0.7,
      max_tokens: 1000
    })

    const aiResponse = completion.choices[0]?.message?.content || 'I apologize, but I encountered an issue generating a response.'

    // Store the AI response in simulated semantic memory
    try {
      await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/simulated-semantic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: aiResponse,
          role: 'assistant',
          metadata: {
            type: 'assistant_response',
            contextUsed: relevantContext.length,
            embeddingStatus: embeddingStatus
          }
        })
      })
    } catch (aiMemoryError) {
      console.warn('AI response memory storage failed:', aiMemoryError)
    }

    // Get updated memory stats
    let memoryStats = null
    try {
      const statsResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/simulated-semantic`)
      if (statsResponse.ok) {
        memoryStats = await statsResponse.json()
      }
    } catch (statsError) {
      console.warn('Failed to fetch memory stats:', statsError)
    }

    return NextResponse.json({
      response: aiResponse,
      embeddingStatus,
      relevantContext: relevantContext.length > 0 ? relevantContext.slice(0, 3) : null,
      memoryStats,
      note: 'This system uses AI-powered semantic simulation, not true embeddings'
    })

  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'Chat API is running with AI-powered semantic simulation',
    features: [
      'AI-powered semantic understanding (not true embeddings)',
      'Concept extraction and relevance scoring',
      'Advanced memory management',
      'Context-aware responses',
      'Graceful fallback handling'
    ],
    note: 'The z-ai-web-dev-sdk does not provide embeddings API. This uses AI to simulate semantic understanding.',
    availableMethods: [
      'chat.completions.create() - For text generation',
      'images.generations.create() - For image generation',
      'functions.invoke("web_search") - For web search',
      'embeddings - NOT AVAILABLE in this SDK'
    ]
  })
}