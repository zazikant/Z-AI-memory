'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Send, Bot, User, Sparkles, Search, Database } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  embeddingStatus?: 'success' | 'fallback' | 'error'
}

interface MemoryStats {
  totalMemories: number
  embeddingCount: number
  lastUpdated: Date
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [memoryStats, setMemoryStats] = useState<MemoryStats | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    fetchMemoryStats()
  }, [])

  const handleSearch = async () => {
    if (!searchQuery.trim() || isSearching) return

    setIsSearching(true)
    try {
      const response = await fetch(`/api/simulated-semantic?query=${encodeURIComponent(searchQuery)}`)
      if (response.ok) {
        const data = await response.json()
        setSearchResults(data.searchResults || [])
      }
    } catch (error) {
      console.error('Search failed:', error)
      toast({
        title: "Search Error",
        description: "Failed to search memory. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSearching(false)
    }
  }

  const clearMemory = async () => {
    try {
      const response = await fetch('/api/simulated-semantic', { method: 'DELETE' })
      if (response.ok) {
        setSearchResults([])
        await fetchMemoryStats()
        toast({
          title: "Memory Cleared",
          description: "All conversation memory has been cleared."
        })
      }
    } catch (error) {
      console.error('Failed to clear memory:', error)
    }
  }

  const fetchMemoryStats = async () => {
    try {
      const response = await fetch('/api/simulated-semantic')
      if (response.ok) {
        const stats = await response.json()
        setMemoryStats(stats)
      }
    } catch (error) {
      console.error('Failed to fetch memory stats:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: input.trim(),
          conversationHistory: messages.map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        embeddingStatus: data.embeddingStatus
      }

      setMessages(prev => [...prev, assistantMessage])
      
      // Refresh memory stats after message
      await fetchMemoryStats()

    } catch (error) {
      console.error('Error sending message:', error)
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getEmbeddingBadge = (status?: string) => {
    switch (status) {
      case 'success':
        return <Badge variant="default" className="ml-2"><Sparkles className="w-3 h-3 mr-1" />Semantic</Badge>
      case 'fallback':
        return <Badge variant="secondary" className="ml-2"><Search className="w-3 h-3 mr-1" />Text Search</Badge>
      case 'error':
        return <Badge variant="destructive" className="ml-2">Error</Badge>
      default:
        return null
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Bot className="w-8 h-8 text-primary" />
                <Sparkles className="w-4 h-4 text-primary absolute -bottom-1 -right-1" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">AI-Powered Chatbot</h1>
                <p className="text-sm text-muted-foreground">Using Gemma 3 with AI-powered semantic memory</p>
              </div>
            </div>
            
            {memoryStats && (
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="flex items-center gap-2 text-sm">
                    <Database className="w-4 h-4" />
                    <span>{memoryStats.totalMemories} memories</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Sparkles className="w-3 h-3" />
                    <span>{memoryStats.embeddingCount} semantic</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 container mx-auto px-4 py-6 flex gap-6">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          <Card className="flex-1 flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5" />
                Conversation
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>Start a conversation with the AI assistant</p>
                      <p className="text-sm mt-2">Using Gemma 3 with AI-powered semantic understanding</p>
                      <p className="text-xs mt-1 text-muted-foreground">Note: This simulates semantic understanding using AI, not true embeddings</p>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${
                          message.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`flex gap-3 max-w-[80%] ${
                            message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                              message.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary'
                            }`}
                          >
                            {message.role === 'user' ? (
                              <User className="w-4 h-4" />
                            ) : (
                              <Bot className="w-4 h-4" />
                            )}
                          </div>
                          <div
                            className={`rounded-lg p-3 ${
                              message.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            }`}
                          >
                            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-xs opacity-70">
                                {message.timestamp.toLocaleTimeString()}
                              </span>
                              {message.role === 'assistant' && getEmbeddingBadge(message.embeddingStatus)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  {isLoading && (
                    <div className="flex gap-3 justify-start">
                      <div className="flex gap-3 max-w-[80%]">
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div className="rounded-lg p-3 bg-muted">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div ref={messagesEndRef} />
              </ScrollArea>
              
              <Separator />
              
              {/* Input Form */}
              <form onSubmit={handleSubmit} className="p-4">
                <div className="flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    disabled={isLoading}
                    className="flex-1"
                  />
                  <Button type="submit" disabled={isLoading || !input.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Memory Search Panel */}
        <div className="w-80">
          <Card className="h-full flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Memory Search
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-4">
              {/* Search Input */}
              <div className="flex gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search memory..."
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="flex-1"
                />
                <Button 
                  onClick={handleSearch} 
                  disabled={isSearching || !searchQuery.trim()}
                  size="sm"
                >
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {/* Memory Stats */}
              {memoryStats && (
                <div className="text-sm space-y-1 p-3 bg-muted rounded-lg">
                  <div className="flex justify-between">
                    <span>Total Memories:</span>
                    <span className="font-medium">{memoryStats.totalMemories}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Embeddings:</span>
                    <span className="font-medium">{memoryStats.embeddingCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Success Rate:</span>
                    <span className="font-medium">{memoryStats.embeddingSuccessRate}%</span>
                  </div>
                  {memoryStats.method && (
                    <div className="text-xs text-muted-foreground mt-2">
                      Method: {memoryStats.method}
                    </div>
                  )}
                  <Button 
                    onClick={clearMemory} 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-2"
                  >
                    Clear Memory
                  </Button>
                </div>
              )}

              {/* Search Results */}
              <ScrollArea className="flex-1">
                <div className="space-y-2">
                  {searchResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      {searchQuery ? 'No results found' : 'Search for memories'}
                    </p>
                  ) : (
                    searchResults.map((result, index) => (
                      <div key={index} className="p-3 bg-muted rounded-lg text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={result.role === 'user' ? 'default' : 'secondary'}>
                            {result.role}
                          </Badge>
                          {result.similarity !== null && (
                            <Badge variant="outline" className="text-xs">
                              {Math.round(result.similarity * 100)}% match
                            </Badge>
                          )}
                        </div>
                        <p className="text-muted-foreground line-clamp-3">
                          {result.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}