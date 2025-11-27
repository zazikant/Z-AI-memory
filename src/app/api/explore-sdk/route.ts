import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

export async function GET() {
  try {
    const zai = await ZAI.create()
    
    // Explore the ZAI object structure
    const zaiKeys = Object.keys(zai)
    console.log('ZAI object keys:', zaiKeys)
    
    // Check for different possible embedding methods
    const methods = []
    
    // Test chat completions (this should work)
    try {
      const chatTest = await zai.chat.completions.create({
        messages: [{ role: 'user', content: 'test' }],
        model: 'gemma-3',
        max_tokens: 10
      })
      methods.push('chat.completions.create() - Working')
    } catch (chatError) {
      methods.push(`chat.completions.create() - Error: ${chatError.message}`)
    }

    // Test image generation (this should work)
    try {
      const imageTest = await zai.images.generations.create({
        prompt: 'test image',
        size: '256x256'
      })
      methods.push('images.generations.create() - Working')
    } catch (imageError) {
      methods.push(`images.generations.create() - Error: ${imageError.message}`)
    }

    // Test web search (this should work)
    try {
      const searchTest = await zai.functions.invoke("web_search", {
        query: "test search",
        num: 3
      })
      methods.push(`functions.invoke("web_search") - Working (${searchTest.length} results)`)
    } catch (searchError) {
      methods.push(`functions.invoke("web_search") - Error: ${searchError.message}`)
    }

    // Check for embeddings
    if (zai.embeddings) {
      methods.push('zai.embeddings - Object exists')
      if (zai.embeddings.create) {
        methods.push('zai.embeddings.create - Method exists')
      }
    } else {
      methods.push('zai.embeddings - Not found')
    }

    return NextResponse.json({
      message: "ZAI SDK capabilities analysis",
      zaiKeys,
      methods,
      recommendation: "Based on available methods, we can determine the correct approach"
    })

  } catch (error) {
    return NextResponse.json({
      error: 'Failed to analyze ZAI SDK',
      details: error.message
    }, { status: 500 })
  }
}