"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, TrendingUp, AlertCircle, Lightbulb, RotateCcw, Home, Trash2 } from "lucide-react"

interface Feedback {
  overall_score: number
  summary: string
  strengths: string[]
  weaknesses: string[]
  suggestions: string[]
  detailed_feedback: string
}

interface Interview {
  id: string
  job_role: string
  experience_level: string
  ai_model: string
  created_at: string
}

export default function FeedbackPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const interviewId = params.id as string

  const [interview, setInterview] = useState<Interview | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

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

        // Fetch interview
        const { data: interviewData, error: interviewError } = await supabase
          .from("interviews")
          .select("*")
          .eq("id", interviewId)
          .eq("user_id", user.id)
          .single()

        if (interviewError) throw interviewError
        setInterview(interviewData)

        // Fetch questions and answers
        const { data: questionsData } = await supabase
          .from("questions")
          .select("*")
          .eq("interview_id", interviewId)
          .order("question_number", { ascending: true })

        let answersData: any[] = []
        if (questionsData && questionsData.length > 0) {
          const questionIds = questionsData.map((q) => q.id)
          const { data } = await supabase
            .from("answers")
            .select("*")
            .in("question_id", questionIds)
            .order("created_at", { ascending: true })
          answersData = data || []
        }

        // Check if feedback already exists
        const { data: feedbackData } = await supabase
          .from("feedback")
          .select("*")
          .eq("interview_id", interviewId)
          .single()

        if (feedbackData) {
          setFeedback({
            overall_score: feedbackData.overall_score,
            summary: "",
            strengths: feedbackData.strengths || [],
            weaknesses: feedbackData.weaknesses || [],
            suggestions: feedbackData.suggestions || [],
            detailed_feedback: "",
          })
        } else {
          // Generate feedback using Grok AI
          if (questionsData && questionsData.length > 0) {
            const generateResponse = await fetch("/api/generate-feedback", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                questions: questionsData,
                answers: answersData || [],
                jobRole: interviewData.job_role,
                experienceLevel: interviewData.experience_level,
              }),
            })

            if (generateResponse.ok) {
              const { feedback: generatedFeedback } = await generateResponse.json()

              // Save feedback to database
              await supabase.from("feedback").insert({
                interview_id: interviewId,
                overall_score: generatedFeedback.overall_score,
                strengths: generatedFeedback.strengths,
                weaknesses: generatedFeedback.weaknesses,
                suggestions: generatedFeedback.suggestions,
              })

              setFeedback(generatedFeedback)
            } else {
              throw new Error("Failed to generate feedback")
            }
          }
        }
      } catch (error: any) {
        console.error("Error:", error)
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [interviewId, supabase, router, toast])

  const handleDeleteInterview = async () => {
    if (!confirm("Are you sure you want to delete this interview? This action cannot be undone.")) return

    setDeleting(true)

    try {
      // Delete answers
      const { data: questions } = await supabase.from("questions").select("id").eq("interview_id", interviewId)

      if (questions) {
        for (const q of questions) {
          await supabase.from("answers").delete().eq("question_id", q.id)
        }
      }

      // Delete questions
      await supabase.from("questions").delete().eq("interview_id", interviewId)

      // Delete feedback
      await supabase.from("feedback").delete().eq("interview_id", interviewId)

      // Delete interview
      const { error } = await supabase.from("interviews").delete().eq("id", interviewId)

      if (error) throw error

      toast({
        title: "Success",
        description: "Interview deleted successfully",
      })

      router.push("/dashboard")
    } catch (error: any) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Generating AI feedback...</p>
          </div>
        </div>
        <MobileNav />
      </>
    )
  }

  if (!interview || !feedback) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <p className="text-muted-foreground">Feedback not found</p>
        </div>
        <MobileNav />
      </>
    )
  }

  const scoreColor =
    feedback.overall_score >= 80 ? "text-primary" : feedback.overall_score >= 60 ? "text-secondary" : "text-destructive"
  const scoreMessage =
    feedback.overall_score >= 80
      ? "Excellent performance!"
      : feedback.overall_score >= 60
        ? "Good effort, keep practicing!"
        : "Keep working on your skills!"

  return (
    <>
      <Sidebar />
      <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 pb-20 md:pb-0">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-16 md:top-0 z-40">
          <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <Link href="/dashboard">
              <Button variant="ghost" className="text-foreground hover:bg-card gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Interview Feedback</h1>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Interview Info */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Job Role</p>
                  <p className="text-lg font-semibold text-foreground">{interview.job_role}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Experience Level</p>
                  <p className="text-lg font-semibold text-foreground">{interview.experience_level}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">AI Model</p>
                  <p className="text-lg font-semibold text-foreground">{interview.ai_model}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Date</p>
                  <p className="text-lg font-semibold text-foreground">
                    {new Date(interview.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Card>

            {/* Overall Score */}
            <Card className="p-8 sm:p-12 border-border bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/30">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                    <span className={`text-5xl font-bold ${scoreColor}`}>{feedback.overall_score}</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Overall Score</p>
                  <p className="text-xl font-semibold text-foreground">{scoreMessage}</p>
                </div>
              </div>
            </Card>

            {/* Strengths */}
            <Card className="p-6 sm:p-8 border-border bg-card hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                Strengths
              </h3>
              <ul className="space-y-3">
                {feedback.strengths.map((strength, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-primary font-bold mt-0.5">✓</span>
                    <span className="text-foreground">{strength}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Weaknesses */}
            <Card className="p-6 sm:p-8 border-border bg-card hover:border-secondary/50 transition-colors">
              <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-secondary" />
                </div>
                Areas for Improvement
              </h3>
              <ul className="space-y-3">
                {feedback.weaknesses.map((weakness, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-secondary font-bold mt-0.5">•</span>
                    <span className="text-foreground">{weakness}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Suggestions */}
            <Card className="p-6 sm:p-8 border-border bg-card hover:border-primary/50 transition-colors">
              <h3 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-primary" />
                </div>
                Actionable Suggestions
              </h3>
              <ul className="space-y-3">
                {feedback.suggestions.map((suggestion, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="text-primary font-bold min-w-fit">{i + 1}.</span>
                    <span className="text-foreground">{suggestion}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Link href="/interview/new" className="flex-1">
                <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 btn-glow gap-2">
                  <RotateCcw className="w-4 h-4" />
                  <span className="hidden sm:inline">Practice Again</span>
                  <span className="sm:hidden">Practice</span>
                </Button>
              </Link>
              <Link href="/dashboard" className="flex-1">
                <Button
                  variant="outline"
                  className="w-full border-border bg-transparent text-foreground hover:bg-card gap-2"
                >
                  <Home className="w-4 h-4" />
                  <span className="hidden sm:inline">Back to Dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Button>
              </Link>
              <Button
                onClick={handleDeleteInterview}
                disabled={deleting}
                variant="destructive"
                className="flex-1 gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">{deleting ? "Deleting..." : "Delete"}</span>
                <span className="sm:hidden">{deleting ? "..." : "Delete"}</span>
              </Button>
            </div>
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
