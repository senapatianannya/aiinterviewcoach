"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { ArrowRight, TrendingUp, Zap, Lightbulb, Copy, Check } from "lucide-react"

interface Interview {
  id: string
  job_role: string
  experience_level: string
  ai_model: string
  created_at: string
  overall_score?: number
}

interface QASuggestion {
  question: string
  answer: string
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null)
  const [latestInterview, setLatestInterview] = useState<Interview | null>(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, avgScore: 0 })
  const [suggestions, setSuggestions] = useState<QASuggestion[]>([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          router.push("/")
          return
        }

        setUser(user)

        // Fetch latest interview
        const { data: interviews } = await supabase
          .from("interviews")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)

        if (interviews && interviews.length > 0) {
          setLatestInterview(interviews[0])
        }

        // Fetch stats
        const { data: allInterviews } = await supabase.from("interviews").select("overall_score").eq("user_id", user.id)

        if (allInterviews) {
          const avgScore =
            allInterviews.length > 0
              ? Math.round(allInterviews.reduce((sum, i) => sum + (i.overall_score || 0), 0) / allInterviews.length)
              : 0
          setStats({ total: allInterviews.length, avgScore })
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [supabase, router])

  const generateSuggestions = async () => {
    if (!latestInterview) return

    setSuggestionsLoading(true)
    try {
      const response = await fetch("/api/generate-qa-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobRole: latestInterview.job_role,
          experienceLevel: latestInterview.experience_level,
        }),
      })

      if (!response.ok) throw new Error("Failed to generate suggestions")

      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch (error) {
      console.error("Error generating suggestions:", error)
    } finally {
      setSuggestionsLoading(false)
    }
  }

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center md:ml-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0">
      {/* Main Content */}
      <main className="px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Section */}
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground text-balance">
            Welcome back, {user?.user_metadata?.full_name || user?.email?.split("@")[0]}!
          </h1>
          <p className="text-muted-foreground mt-2">Ready to practice your interview skills?</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 border-border bg-card hover:border-primary/50 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Interviews</p>
                <p className="text-3xl font-bold text-foreground">{stats.total}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-border bg-card hover:border-primary/50 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Average Score</p>
                <p className="text-3xl font-bold text-foreground">{stats.avgScore}%</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center">
                <Zap className="w-6 h-6 text-secondary" />
              </div>
            </div>
          </Card>
        </div>

        {/* Latest Interview */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Latest Interview</h2>
          {latestInterview ? (
            <Card className="p-6 sm:p-8 border-border bg-card hover:border-primary/50 transition-colors">
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Job Role</p>
                    <p className="text-lg font-semibold text-foreground">{latestInterview.job_role}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Experience Level</p>
                    <p className="text-lg font-semibold text-foreground">{latestInterview.experience_level}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">AI Model</p>
                    <p className="text-lg font-semibold text-foreground">{latestInterview.ai_model}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Date</p>
                    <p className="text-lg font-semibold text-foreground">
                      {new Date(latestInterview.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Link href={`/interview/${latestInterview.id}/feedback`}>
                  <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 btn-glow">
                    View Feedback <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="p-8 border-border bg-card text-center">
              <p className="text-muted-foreground mb-4">No recent interviews yet. Start one now!</p>
              <Link href="/interview/new">
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90 btn-glow">
                  Create Interview <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-2">
              <Lightbulb className="w-6 h-6 text-primary" />
              AI-Powered Q&A Suggestions
            </h2>
            {latestInterview && (
              <Button
                onClick={generateSuggestions}
                disabled={suggestionsLoading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 btn-glow"
              >
                {suggestionsLoading ? "Generating..." : "Generate"}
              </Button>
            )}
          </div>

          {suggestions.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {suggestions.map((suggestion, index) => (
                <Card key={index} className="p-6 border-border bg-card hover:border-primary/50 transition-colors">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Question</p>
                      <p className="text-foreground font-medium">{suggestion.question}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(suggestion.question, index * 2)}
                        className="mt-2 text-xs text-primary hover:bg-primary/10"
                      >
                        {copiedIndex === index * 2 ? (
                          <>
                            <Check className="w-3 h-3 mr-1" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <div className="border-t border-border pt-4">
                      <p className="text-sm text-muted-foreground mb-2">Suggested Answer</p>
                      <p className="text-foreground text-sm leading-relaxed">{suggestion.answer}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(suggestion.answer, index * 2 + 1)}
                        className="mt-2 text-xs text-primary hover:bg-primary/10"
                      >
                        {copiedIndex === index * 2 + 1 ? (
                          <>
                            <Check className="w-3 h-3 mr-1" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 border-border bg-card text-center">
              <p className="text-muted-foreground mb-4">
                {latestInterview
                  ? "Click 'Generate' to get AI-powered Q&A suggestions based on your latest interview"
                  : "Complete an interview first to get personalized Q&A suggestions"}
              </p>
            </Card>
          )}
        </div>

        {/* Quick Start */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold text-foreground">Quick Start</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link href="/interview/new">
              <Card className="p-6 border-border bg-card hover:border-primary/50 transition-all cursor-pointer group">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Start New Interview</h3>
                    <p className="text-sm text-muted-foreground">Practice with AI-generated questions</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            </Link>

            <Link href="/interviews">
              <Card className="p-6 border-border bg-card hover:border-primary/50 transition-all cursor-pointer group">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">View All Interviews</h3>
                    <p className="text-sm text-muted-foreground">Review your interview history</p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
