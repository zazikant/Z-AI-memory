import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

// Simulated semantic search using AI to understand text similarity
class SimulatedSemanticSearch {
  private memories: Map<string, any[]> = new Map()
  private maxMemories = 1000

  // Add memory with simulated semantic understanding
  async addMemory(key: string, content: string, role: string, metadata: any = {}) {
    if (!this.memories.has(key)) {
      this.memories.set(key, [])
    }

    const memory = {
      content,
      role,
      timestamp: new Date().toISOString(),
      metadata,
      ...metadata
    }

    // Generate semantic understanding using AI (not true embeddings)
    try {
      const zai = await ZAI.create()
      
      // Use AI to extract key concepts and themes
      const conceptExtraction = await zai.chat.completions.create({
        messages: [{
          role: 'system',
          content: 'Extract 3-5 key concepts or themes from this text. Return as a JSON array of strings.'
        }, {
          role: 'user',
          content: content.substring(0, 500) // Limit length for processing
        }],
        model: 'gemma-3',
        temperature: 0.3,
        max_tokens: 100
      })

      const conceptsText = conceptExtraction.choices[0]?.message?.content || '[]'
      let concepts = []
      
      try {
        concepts = JSON.parse(conceptsText)
      } catch {
        // Fallback: extract keywords manually
        concepts = content.toLowerCase()
          .split(/\s+/)
          .filter(word => word.length > 3)
          .slice(0, 5)
      }

      memory.concepts = concepts
      memory.semanticProcessed = true
      
    } catch (error) {
      console.warn('Semantic processing failed, using text fallback:', error)
      memory.semanticProcessed = false
    }

    const memories = this.memories.get(key)!
    memories.push(memory)

    // Maintain memory limit
    if (memories.length > this.maxMemories) {
      memories.shift()
    }

    return memory
  }

  // AI-powered semantic search
  async semanticSearch(key: string, query: string): Promise<any[]> {
    const memories = this.memories.get(key) || []
    
    if (memories.length === 0) {
      return []
    }

    try {
      const zai = await ZAI.create()
      
      // Use AI to understand the query and find relevant memories
      const relevantMemories = []
      
      for (const memory of memories.slice(-20)) { // Check last 20 memories
        const relevanceCheck = await zai.chat.completions.create({
          messages: [{
            role: 'system',
            content: 'You are a relevance checker. Rate how relevant this memory is to the search query on a scale of 0-10. Return only the number.'
          }, {
            role: 'user',
            content: `Query: "${query}"\n\nMemory: "${memory.content.substring(0, 200)}"\n\nRelevance score (0-10):`
          }],
          model: 'gemma-3',
          temperature: 0.1,
          max_tokens: 5
        })

        const scoreText = relevanceCheck.choices[0]?.message?.content || '0'
        const score = parseInt(scoreText.match(/\d+/)?.[0] || '0')
        
        if (score >= 5) { // Threshold for relevance
          relevantMemories.push({
            ...memory,
            similarity: score / 10, // Convert to 0-1 scale
            relevanceScore: score
          })
        }
      }

      // Sort by relevance
      return relevantMemories.sort((a, b) => b.similarity - a.similarity)

    } catch (error) {
      console.error('AI semantic search failed:', error)
      return this.textSearch(key, query)
    }
  }

  // Fallback text-based search
  private textSearch(key: string, query: string): any[] {
    const memories = this.memories.get(key) || []
    const queryLower = query.toLowerCase()
    
    return memories
      .filter(memory => 
        memory.content.toLowerCase().includes(queryLower) ||
        memory.role.toLowerCase().includes(queryLower) ||
        (memory.concepts && memory.concepts.some((concept: string) => 
          concept.toLowerCase().includes(queryLower)
        ))
      )
      .slice(-10)
      .map(memory => ({
        ...memory,
        similarity: null,
        relevanceScore: null
      }))
  }

  // Get memory statistics
  getStats(key: string) {
    const memories = this.memories.get(key) || []
    const processedMemories = memories.filter(m => m.semanticProcessed)
    
    return {
      totalMemories: memories.length,
      embeddingCount: processedMemories.length, // Using this as "semantic processing" count
      lastUpdated: memories.length > 0 ? 
        new Date(Math.max(...memories.map(m => new Date(m.timestamp).getTime()))) : 
        new Date(),
      embeddingSuccessRate: memories.length > 0 ? 
        (processedMemories.length / memories.length * 100).toFixed(1) : 0,
      method: 'AI-powered semantic simulation (not true embeddings)'
    }
  }

  // Clear memories
  clearMemories(key?: string) {
    if (key) {
      this.memories.delete(key)
    } else {
      this.memories.clear()
    }
  }
}

// Global simulated memory manager
declare global {
  var simulatedMemoryManager: SimulatedSemanticSearch | undefined
}

if (!global.simulatedMemoryManager) {
  global.simulatedMemoryManager = new SimulatedSemanticSearch()
}

const simulatedMemoryManager = global.simulatedMemoryManager

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const key = searchParams.get('key') || 'default'

    const stats = simulatedMemoryManager.getStats(key)

    // If query is provided, perform search
    if (query) {
      const results = await simulatedMemoryManager.semanticSearch(key, query)

      return NextResponse.json({
        ...stats,
        searchResults: results,
        searchType: results.length > 0 && results[0].similarity !== null ? 'ai-semantic' : 'text',
        query,
        note: 'This uses AI-powered semantic simulation, not true embeddings'
      })
    }

    return NextResponse.json({
      ...stats,
      note: 'This implementation uses AI to simulate semantic understanding'
    })

  } catch (error) {
    console.error('Simulated memory API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { content, role, metadata, key = 'default' } = await request.json()

    if (!content || !role) {
      return NextResponse.json(
        { error: 'Content and role are required' },
        { status: 400 }
      )
    }

    const memory = await simulatedMemoryManager.addMemory(key, content, role, metadata)
    const stats = simulatedMemoryManager.getStats(key)

    return NextResponse.json({
      success: true,
      memory,
      stats,
      note: 'Memory processed with AI-powered semantic understanding'
    })

  } catch (error) {
    console.error('Simulated memory post error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    simulatedMemoryManager.clearMemories(key || undefined)

    return NextResponse.json({
      success: true,
      message: key ? `Memory cleared for key: ${key}` : 'All memories cleared',
      note: 'Simulated semantic memory cleared'
    })

  } catch (error) {
    console.error('Simulated memory delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}