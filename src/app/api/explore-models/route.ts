import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

export async function GET() {
  try {
    const zai = await ZAI.create()
    
    // Test different model names to see what's available
    const testModels = [
      // Gemma models
      'gemma-3',
      'gemma-2',
      'gemma-1',
      'google/gemma-3',
      'google/gemma-2',
      
      // Common model names that might be available
      'gpt-4',
      'gpt-3.5-turbo',
      'claude-3',
      'llama-3',
      'mistral',
      
      // Image generation models
      'dall-e-3',
      'stable-diffusion',
      'midjourney',
      
      // Embedding models (we know these don't work)
      'text-embedding-ada-002',
      'text-embedding-3-small',
      'text-embedding-3-large'
    ]

    const results = []
    
    for (const modelName of testModels) {
      try {
        // Test chat completion
        const chatTest = await zai.chat.completions.create({
          model: modelName,
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 5,
          temperature: 0.1
        })
        
        results.push({
          model: modelName,
          chat: '✅ Available',
          response: chatTest.choices[0]?.message?.content || 'No response'
        })
        
      } catch (error) {
        results.push({
          model: modelName,
          chat: '❌ Not available',
          error: error.message
        })
      }
    }

    // Test image generation models
    const imageModels = ['dall-e-3', 'stable-diffusion', 'midjourney']
    const imageResults = []
    
    for (const modelName of imageModels) {
      try {
        const imageTest = await zai.images.generations.create({
          model: modelName,
          prompt: 'test image',
          size: '1024x1024'
        })
        
        imageResults.push({
          model: modelName,
          image: '✅ Available',
          response: 'Image generation successful'
        })
        
      } catch (error) {
        imageResults.push({
          model: modelName,
          image: '❌ Not available',
          error: error.message
        })
      }
    }

    return NextResponse.json({
      message: "Available models in z-ai-web-dev-sdk",
      chatModels: results,
      imageModels: imageResults,
      sdkMethods: Object.keys(zai),
      note: "This tests common model names. Actual available models may differ."
    })

  } catch (error) {
    return NextResponse.json({
      error: 'Failed to explore models',
      details: error.message
    }, { status: 500 })
  }
}