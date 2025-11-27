import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

// Advanced Memory Manager for better context handling
class AdvancedMemoryManager {
  private memories: Map<string, any[]> = new Map()
  private maxMemories = 1000 // Maximum memories to store
  private contextWindowSize = 20 // Messages to include in context

  // Add memory with automatic embedding generation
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

    // Generate embedding
    try {
      const zai = await ZAI.create()
      const embeddingResponse = await zai.embeddings.create({
        model: 'gemma-3-embeddings',
        input: content
      })

      if (embeddingResponse.data && embeddingResponse.data.length > 0) {
        memory.embedding = embeddingResponse.data[0].embedding
        memory.embeddingGenerated = true
      }
    } catch (error) {
      console.warn('Embedding generation failed:', error)
      memory.embeddingGenerated = false
    }

    const memories = this.memories.get(key)!
    memories.push(memory)

    // Maintain memory limit
    if (memories.length > this.maxMemories) {
      memories.shift() // Remove oldest memory
    }

    return memory
  }

  // Semantic search with cosine similarity
  async semanticSearch(key: string, query: string, threshold: number = 0.7): Promise<any[]> {
    const memories = this.memories.get(key) || []
    const memoriesWithEmbeddings = memories.filter(m => m.embedding)

    if (memoriesWithEmbeddings.length === 0) {
      return []
    }

    try {
      const zai = await ZAI.create()
      const embeddingResponse = await zai.embeddings.create({
        model: 'gemma-3-embeddings',
        input: query
      })

      if (!embeddingResponse.data || embeddingResponse.data.length === 0) {
        return []
      }

      const queryEmbedding = embeddingResponse.data[0].embedding
      
      // Calculate cosine similarities
      const similarities = memoriesWithEmbeddings.map(memory => ({
        memory,
        similarity: this.cosineSimilarity(queryEmbedding, memory.embedding)
      }))

      return similarities
        .filter(item => item.similarity >= threshold)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 10)
        .map(item => ({
          ...item.memory,
          similarity: item.similarity
        }))

    } catch (error) {
      console.error('Semantic search failed:', error)
      return []
    }
  }

  // Get context window for conversation
  getContextWindow(key: string, includeSemantic: boolean = true): any[] {
    const memories = this.memories.get(key) || []
    
    if (memories.length <= this.contextWindowSize) {
      return memories
    }

    // Return the most recent messages
    return memories.slice(-this.contextWindowSize)
  }

  // Hybrid search (semantic + text-based)
  async hybridSearch(key: string, query: string): Promise<any[]> {
    const semanticResults = await this.semanticSearch(key, query, 0.6)
    const textResults = this.textSearch(key, query)

    // Combine and deduplicate results
    const combined = [...semanticResults]
    
    // Add text results that aren't already in semantic results
    textResults.forEach(textResult => {
      if (!combined.find(item => item.content === textResult.content)) {
        combined.push(textResult)
      }
    })

    return combined.slice(0, 10)
  }

  // Text-based fallback search
  private textSearch(key: string, query: string): any[] {
    const memories = this.memories.get(key) || []
    const queryLower = query.toLowerCase()
    
    return memories
      .filter(memory => 
        memory.content.toLowerCase().includes(queryLower) ||
        memory.role.toLowerCase().includes(queryLower)
      )
      .slice(-20)
  }

  // Calculate cosine similarity
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0
    
    let dotProduct = 0
    let normA = 0
    let normB = 0
    
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }
    
    if (normA === 0 || normB === 0) return 0
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  // Get memory statistics
  getStats(key: string) {
    const memories = this.memories.get(key) || []
    const memoriesWithEmbeddings = memories.filter(m => m.embedding)
    
    return {
      totalMemories: memories.length,
      embeddingCount: memoriesWithEmbeddings.length,
      lastUpdated: memories.length > 0 ? 
        new Date(Math.max(...memories.map(m => new Date(m.timestamp).getTime()))) : 
        new Date(),
      embeddingSuccessRate: memories.length > 0 ? 
        (memoriesWithEmbeddings.length / memories.length * 100).toFixed(1) : 0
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

// Global memory manager instance
declare global {
  var memoryManager: AdvancedMemoryManager | undefined
}

if (!global.memoryManager) {
  global.memoryManager = new AdvancedMemoryManager()
}

const memoryManager = global.memoryManager

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const type = searchParams.get('type') || 'hybrid'
    const key = searchParams.get('key') || 'default'

    const stats = memoryManager.getStats(key)

    // If query is provided, perform search
    if (query) {
      let results = []
      
      switch (type) {
        case 'semantic':
          results = await memoryManager.semanticSearch(key, query)
          break
        case 'text':
          results = memoryManager.textSearch(key, query)
          break
        case 'hybrid':
        default:
          results = await memoryManager.hybridSearch(key, query)
          break
      }

      return NextResponse.json({
        ...stats,
        searchResults: results,
        searchType: type,
        query
      })
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Advanced memory API error:', error)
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

    const memory = await memoryManager.addMemory(key, content, role, metadata)
    const stats = memoryManager.getStats(key)

    return NextResponse.json({
      success: true,
      memory,
      stats
    })

  } catch (error) {
    console.error('Advanced memory post error:', error)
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

    memoryManager.clearMemories(key || undefined)

    return NextResponse.json({
      success: true,
      message: key ? `Memory cleared for key: ${key}` : 'All memories cleared'
    })

  } catch (error) {
    console.error('Advanced memory delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}