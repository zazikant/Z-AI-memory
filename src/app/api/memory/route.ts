import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

// Shared memory storage (in production, use a proper database)
declare global {
  var conversationMemory: Map<string, any[]> | undefined
}

if (!global.conversationMemory) {
  global.conversationMemory = new Map<string, any[]>()
}

const conversationMemory = global.conversationMemory

// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA: number[], vecB: number[]): number {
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

// Semantic search using embeddings
async function semanticSearch(query: string, threshold: number = 0.7): Promise<any[]> {
  const allMemories = conversationMemory.get('default') || []
  const memoriesWithEmbeddings = allMemories.filter(memory => memory.embedding)
  
  if (memoriesWithEmbeddings.length === 0) {
    return []
  }

  try {
    const zai = await ZAI.create()
    
    // Generate embedding for the query
    const embeddingResponse = await zai.embeddings.create({
      model: 'gemma-3-embeddings',
      input: query
    })

    if (!embeddingResponse.data || embeddingResponse.data.length === 0) {
      return []
    }

    const queryEmbedding = embeddingResponse.data[0].embedding
    
    // Calculate similarities
    const similarities = memoriesWithEmbeddings.map(memory => ({
      memory,
      similarity: cosineSimilarity(queryEmbedding, memory.embedding)
    }))

    // Filter by threshold and sort by similarity
    return similarities
      .filter(item => item.similarity >= threshold)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5) // Return top 5 results
      .map(item => ({
        ...item.memory,
        similarity: item.similarity
      }))

  } catch (error) {
    console.error('Semantic search failed:', error)
    return []
  }
}

// Text-based fallback search
function textSearch(query: string): any[] {
  const allMemories = conversationMemory.get('default') || []
  const queryLower = query.toLowerCase()
  
  return allMemories
    .filter(memory => 
      memory.content.toLowerCase().includes(queryLower)
    )
    .slice(-10) // Return last 10 matching results
    .map(memory => ({
      ...memory,
      similarity: null
    }))
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const type = searchParams.get('type') || 'semantic'

    const allMemories = conversationMemory.get('default') || []
    const memoriesWithEmbeddings = allMemories.filter(memory => memory.embedding)
    
    const stats = {
      totalMemories: allMemories.length,
      embeddingCount: memoriesWithEmbeddings.length,
      lastUpdated: allMemories.length > 0 ? 
        new Date(Math.max(...allMemories.map(m => new Date(m.timestamp).getTime()))) : 
        new Date()
    }

    // If query is provided, perform search
    if (query) {
      let results = []
      
      if (type === 'semantic' && memoriesWithEmbeddings.length > 0) {
        results = await semanticSearch(query)
        
        // If semantic search returns no results, fallback to text search
        if (results.length === 0) {
          results = textSearch(query)
        }
      } else {
        results = textSearch(query)
      }

      return NextResponse.json({
        ...stats,
        searchResults: results,
        searchType: type === 'semantic' && results.length > 0 && results[0].similarity !== null ? 'semantic' : 'text'
      })
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Memory API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'all'

    if (type === 'all') {
      conversationMemory.clear()
    } else if (type === 'embeddings') {
      // Remove embeddings but keep the text
      const allMemories = conversationMemory.get('default') || []
      allMemories.forEach(memory => {
        delete memory.embedding
      })
    }

    return NextResponse.json({
      success: true,
      message: `Memory cleared (${type})`
    })

  } catch (error) {
    console.error('Memory delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { content, role } = await request.json()

    if (!content || !role) {
      return NextResponse.json(
        { error: 'Content and role are required' },
        { status: 400 }
      )
    }

    const memoryEntry = {
      role,
      content,
      timestamp: new Date().toISOString()
    }

    // Try to generate embedding
    try {
      const zai = await ZAI.create()
      
      const embeddingResponse = await zai.embeddings.create({
        model: 'gemma-3-embeddings',
        input: content
      })

      if (embeddingResponse.data && embeddingResponse.data.length > 0) {
        memoryEntry.embedding = embeddingResponse.data[0].embedding
      }
    } catch (embeddingError) {
      console.warn('Embedding generation failed for manual entry:', embeddingError)
    }

    // Store in memory
    if (!conversationMemory.has('default')) {
      conversationMemory.set('default', [])
    }
    conversationMemory.get('default').push(memoryEntry)

    return NextResponse.json({
      success: true,
      memoryEntry,
      stats: {
        totalMemories: conversationMemory.get('default')?.length || 0,
        embeddingCount: conversationMemory.get('default')?.filter(item => item.embedding).length || 0
      }
    })

  } catch (error) {
    console.error('Memory post error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}