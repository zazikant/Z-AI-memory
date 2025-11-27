# AI-Powered Chatbot with Simulated Semantic Memory

A Next.js 15 chatbot application powered by Gemma 3 with **AI-simulated semantic understanding** (not true embeddings).

## ⚠️ **Important Clarification**

**This does NOT use true Gemma 3 embeddings**. The z-ai-web-dev-sdk does not provide an embeddings API. Instead, this implementation uses **AI-powered semantic simulation** to achieve similar results.

## Features

### 🤖 Core Chatbot Functionality
- **Real-time Chat**: Interactive conversation interface with typing indicators
- **Gemma 3 Integration**: Powered by Google's Gemma 3 language model
- **Context Awareness**: Maintains conversation history and context

### 🧠 AI-Simulated Semantic Memory
- **Concept Extraction**: Uses AI to extract key concepts from messages
- **Relevance Scoring**: AI-powered relevance assessment for search queries
- **Memory Management**: Store, search, and retrieve conversation context
- **Graceful Fallback**: Text-based search when AI processing fails

### 🔍 Search & Discovery
- **AI-Powered Search**: Uses AI to determine relevance of memories
- **Text Search**: Fallback keyword-based search
- **Real-time Results**: Instant search through conversation history
- **Relevance Scoring**: See AI-generated relevance percentages

### 📊 Analytics & Monitoring
- **Memory Statistics**: Track total memories and processing success rates
- **Performance Metrics**: Monitor AI processing success
- **Visual Indicators**: Badges showing search type and processing status

## How It Actually Works

### **Instead of True Embeddings:**

1. **Concept Extraction**: Uses Gemma 3 to extract key concepts from each message
2. **Relevance Scoring**: When searching, asks AI to rate relevance (0-10 scale)
3. **Hybrid Search**: Combines AI relevance with keyword matching
4. **Smart Context**: Uses AI-determined relevant memories for conversation context

### **Available z-ai-web-dev-sdk Methods:**

```typescript
// ✅ These work:
zai.chat.completions.create()     // Text generation
zai.images.generations.create()   // Image generation  
zai.functions.invoke("web_search") // Web search

// ❌ This does NOT exist:
zai.embeddings.create()           // NOT AVAILABLE
```

### **Our Simulation Approach:**

```typescript
// Instead of this (which doesn't exist):
const embedding = await zai.embeddings.create({
  model: 'gemma-3-embeddings', // ❌ Not available
  input: content
})

// We do this:
const concepts = await zai.chat.completions.create({
  model: 'gemma-3',
  messages: [{
    role: 'system',
    content: 'Extract 3-5 key concepts from this text. Return as JSON array.'
  }, {
    role: 'user', 
    content: content
  }]
})
```

## Architecture

### Frontend Components
- **Chat Interface**: Built with shadcn/ui components
- **Memory Panel**: Real-time search and statistics
- **Responsive Design**: Mobile-first responsive layout

### Backend APIs
- **Chat API** (`/api/chat`): Handles conversation flow and AI responses
- **Simulated Semantic API** (`/api/simulated-semantic`): AI-powered memory management
- **SDK Explorer** (`/api/explore-sdk`): Shows available SDK methods

### Memory Management
- **AI-Powered Storage**: Extracts concepts and themes from messages
- **Relevance Assessment**: AI scores memory relevance for queries
- **Context Windows**: Intelligent context selection for AI responses
- **Storage Limits**: Automatic cleanup and storage management

## Usage

### Starting a Conversation
1. Type your message in the chat input
2. Press Enter or click Send
3. View AI response with processing status indicators

### Searching Memory
1. Enter search terms in the Memory Search panel
2. View results with AI-generated relevance scores
3. Click on results to see full context

### Managing Memory
- **View Statistics**: See total memories and processing success rate
- **Clear Memory**: Remove all stored conversations
- **Real-time Updates**: Stats update automatically

## API Endpoints

### Chat API
- `POST /api/chat` - Send messages and get AI responses
- `GET /api/chat` - Get API status and capabilities

### Simulated Semantic API
- `GET /api/simulated-semantic` - Get memory statistics and search
- `POST /api/simulated-semantic` - Store new memories with AI processing
- `DELETE /api/simulated-semantic` - Clear memory storage

### SDK Exploration
- `GET /api/explore-sdk` - Explore available z-ai-web-dev-sdk methods

## Technical Implementation

### AI-Powered Concept Extraction
```typescript
// Extract concepts using AI
const conceptExtraction = await zai.chat.completions.create({
  messages: [{
    role: 'system',
    content: 'Extract 3-5 key concepts from this text. Return as JSON array.'
  }, {
    role: 'user',
    content: content.substring(0, 500)
  }],
  model: 'gemma-3',
  temperature: 0.3,
  max_tokens: 100
})
```

### AI-Powered Relevance Scoring
```typescript
// Score relevance using AI
const relevanceCheck = await zai.chat.completions.create({
  messages: [{
    role: 'system',
    content: 'Rate how relevant this memory is to the query (0-10). Return only the number.'
  }, {
    role: 'user',
    content: `Query: "${query}"\n\nMemory: "${memory.content}"\n\nRelevance score (0-10):`
  }],
  model: 'gemma-3',
  temperature: 0.1,
  max_tokens: 5
})
```

### Hybrid Search Approach
- **AI Relevance**: Uses AI to determine semantic relevance
- **Keyword Matching**: Fallback text-based search
- **Concept Matching**: Searches extracted concepts
- **Combined Results**: Merges and sorts by relevance

## Environment Variables

```env
NEXTAUTH_URL=http://localhost:3000  # For internal API calls
```

## Development

### Prerequisites
- Node.js 18+
- npm or yarn

### Setup
```bash
npm install
npm run dev
```

### Code Quality
```bash
npm run lint  # Check code quality
```

## Limitations

### **No True Embeddings**
- The z-ai-web-dev-sdk does not provide embeddings API
- This is a simulation using AI for semantic understanding
- Performance may be slower than true embeddings
- Relevance scores are subjective AI assessments

### **Processing Overhead**
- Each memory requires AI processing for concept extraction
- Each search requires AI calls for relevance scoring
- Higher API usage compared to true embeddings

### **Alternative Approaches**

For true embeddings, you would need:
1. **Different SDK**: Use OpenAI, Cohere, or Hugging Face embeddings
2. **Self-hosted Model**: Run your own embedding model
3. **Vector Database**: Use Pinecone, Weaviate, or similar
4. **Hybrid Approach**: Combine external embeddings with this chat system

## Future Enhancements

- **External Embeddings**: Integrate true embedding APIs
- **Vector Database**: Add proper vector storage and similarity search
- **Performance Optimization**: Cache AI responses and concepts
- **Advanced Analytics**: Detailed usage and performance metrics
- **Multi-user Support**: User-specific memory isolation

## Performance Considerations

- **AI Processing Time**: Each operation requires AI calls
- **API Rate Limits**: Monitor z-ai-web-dev-sdk usage
- **Memory Efficient**: Automatic cleanup and storage management
- **Scalable Architecture**: Handles multiple concurrent users

## Honest Assessment

This implementation demonstrates **creative problem-solving** when faced with SDK limitations. While it doesn't provide true semantic embeddings, it achieves similar functionality through:

✅ **Pros:**
- Demonstrates advanced AI integration patterns
- Provides working semantic-like functionality
- Shows graceful fallback handling
- Maintains conversation context effectively

❌ **Cons:**
- Higher computational cost (more AI calls)
- Slower than true embeddings
- Subjective relevance scoring
- Dependent on AI model quality

This serves as a **proof-of-concept** for what's possible with limited SDK capabilities, while being completely transparent about the approach.