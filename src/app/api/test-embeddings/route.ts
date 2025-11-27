import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

export async function GET() {
  try {
    const zai = await ZAI.create()
    
    // Test different possible model names for Gemma 3 embeddings
    const possibleModels = [
      'gemma-3-embeddings',
      'google/gemma-3-embeddings',
      'gemma-embeddings',
      'google/gemma-embeddings',
      'text-embedding-ada-002', // OpenAI fallback
      'sentence-transformers/all-MiniLM-L6-v2' // Common fallback
    ]

    const results = []

    for (const modelName of possibleModels) {
      try {
        console.log(`Testing model: ${modelName}`)
        
        const embeddingResponse = await zai.embeddings.create({
          model: modelName,
          input: "test embedding generation"
        })

        if (embeddingResponse.data && embeddingResponse.data.length > 0) {
          const embedding = embeddingResponse.data[0].embedding
          
          results.push({
            model: modelName,
            status: 'success',
            embeddingLength: Array.isArray(embedding) ? embedding.length : 'unknown',
            sampleValue: Array.isArray(embedding) ? embedding.slice(0, 3) : 'not array'
          })
        } else {
          results.push({
            model: modelName,
            status: 'no_data',
            error: 'No embedding data returned'
          })
        }
      } catch (error) {
        results.push({
          model: modelName,
          status: 'error',
          error: error.message
        })
      }
    }

    return NextResponse.json({
      message: "Testing available embedding models",
      results,
      recommendation: results.filter(r => r.status === 'success').length > 0 
        ? "Use one of the successful models above" 
        : "No embedding models are currently available"
    })

  } catch (error) {
    return NextResponse.json({
      error: 'Failed to test embedding models',
      details: error.message
    }, { status: 500 })
  }
}