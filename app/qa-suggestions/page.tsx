"use client"

import { useState, useEffect } from "react"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { Brain, Copy, Loader2, RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"

interface QASuggestion {
  question: string
  answer: string
  tips: string
}

export default function QASuggestionsPage() {
  const [suggestions, setSuggestions] = useState<QASuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState<number | null>(null)
  const [userRole, setUserRole] = useState<string>("")
  const [experienceLevel, setExperienceLevel] = useState<string>("")
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const fetchUserData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push("/")
        return
      }

      // Fetch latest interview to get role and level
      const { data: interviews } = await supabase
        .from("interviews")
        .select("job_role, experience_level")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)

      if (interviews && interviews.length > 0) {
        setUserRole(interviews[0].job_role)
        setExperienceLevel(interviews[0].experience_level)
      }
    }

    fetchUserData()
  }, [supabase, router])

  const generateSuggestions = async () => {
    if (!userRole) {
      alert("Please complete an interview first to get personalized suggestions")
      return
    }

    setLoading(true)
    try {
      const response = await fetch("/api/generate-qa-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobRole: userRole,
          experienceLevel: experienceLevel,
        }),
      })

      if (!response.ok) throw new Error("Failed to generate suggestions")

      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch (error) {
      console.error("Error generating suggestions:", error)
      alert("Failed to generate suggestions. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopied(index)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileNav />

      <main className="md:ml-64 pt-16 md:pt-0 pb-20 md:pb-0">
        <div className="p-4 md:p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <Brain className="w-6 h-6 text-primary-foreground" />
              </div>
              <h1 className="text-3xl font-bold">AI-Powered Q&A Suggestions</h1>
            </div>
            <p className="text-muted-foreground">
              Get personalized interview questions and answers based on your interview history
            </p>
          </div>

          {/* Generate Button */}
          <div className="mb-8">
            <Button
              onClick={generateSuggestions}
              disabled={loading || !userRole}
              className="gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5" />
                  Generate New Suggestions
                </>
              )}
            </Button>
            {!userRole && (
              <p className="text-sm text-muted-foreground mt-2">
                Complete an interview first to get personalized suggestions
              </p>
            )}
          </div>

          {/* Suggestions Grid */}
          {suggestions.length > 0 && (
            <div className="grid gap-6">
              {suggestions.map((suggestion, index) => (
                <Card key={index} className="border-border hover:border-primary/50 transition-colors">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2">{suggestion.question}</CardTitle>
                        <CardDescription>
                          Question {index + 1} of {suggestions.length}
                        </CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(suggestion.question, index)}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Suggested Answer */}
                    <div>
                      <h4 className="font-semibold text-sm mb-2 text-foreground">Suggested Answer:</h4>
                      <div className="bg-card/50 border border-border rounded-lg p-4 text-sm text-muted-foreground">
                        {suggestion.answer}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(suggestion.answer, index + 100)}
                        className="mt-2 text-xs text-muted-foreground hover:text-primary"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy Answer
                      </Button>
                    </div>

                    {/* Tips */}
                    <div>
                      <h4 className="font-semibold text-sm mb-2 text-foreground">Tips for Success:</h4>
                      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 text-sm text-foreground">
                        {suggestion.tips}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && suggestions.length === 0 && userRole && (
            <Card className="border-border text-center py-12">
              <CardContent>
                <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground mb-4">
                  Click "Generate New Suggestions" to get AI-powered interview questions and answers
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
