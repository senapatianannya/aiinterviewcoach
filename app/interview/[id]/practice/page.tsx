"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, Lightbulb, CheckCircle2, Copy } from "lucide-react"

interface PracticeQuestion {
  question: string
  suggestedAnswer: string
  tips: string[]
}

export default function PracticePage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()
  const [practiceQuestions, setPracticeQuestions] = useState<PracticeQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  useEffect(() => {
    const fetchPracticeQuestions = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          router.push("/")
          return
        }

        // Fetch interview details
        const { data: interview, error: interviewError } = await supabase
          .from("interviews")
          .select("*")
          .eq("id", params.id)
          .eq("user_id", user.id)
          .single()

        if (interviewError || !interview) {
          throw new Error("Interview not found")
        }

        // Generate practice questions using Gemini
        const response = await fetch("/api/generate-practice-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jobRole: interview.job_role,
            experienceLevel: interview.experience_level,
            numQuestions: 5,
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to generate practice questions")
        }

        const { questions } = await response.json()
        setPracticeQuestions(questions)
      } catch (error: any) {
        console.error("Error:", error)
        toast({
          title: "Error",
          description: error.message || "Failed to load practice questions",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    fetchPracticeQuestions()
  }, [params.id, supabase, router, toast])

  const handleCopyAnswer = (answer: string, index: number) => {
    navigator.clipboard.writeText(answer)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
    toast({
      title: "Copied",
      description: "Answer copied to clipboard",
    })
  }

  return (
    <>
      <Sidebar />
      <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 pb-20 md:pb-0">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-16 md:top-0 z-40">
          <div className="px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <Link href={`/interview/${params.id}/feedback`}>
              <Button variant="ghost" className="text-foreground hover:bg-card gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Practice Questions</h1>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Header Card */}
            <Card className="p-6 sm:p-8 border-border bg-gradient-to-r from-primary/10 to-secondary/10">
              <div className="flex items-start gap-4">
                <Lightbulb className="w-8 h-8 text-primary flex-shrink-0 mt-1" />
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-2">Practice & Improve</h2>
                  <p className="text-muted-foreground">
                    Here are additional practice questions with suggested answers to help you prepare better for your
                    next interview.
                  </p>
                </div>
              </div>
            </Card>

            {/* Practice Questions */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : practiceQuestions.length > 0 ? (
              <div className="space-y-4">
                {practiceQuestions.map((pq, index) => (
                  <Card
                    key={index}
                    className="p-6 border-border bg-card hover:border-primary/50 transition-all cursor-pointer"
                    onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 text-primary font-semibold">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-foreground mb-2">{pq.question}</h3>

                        {expandedIndex === index && (
                          <div className="space-y-4 mt-4 pt-4 border-t border-border/50">
                            {/* Suggested Answer */}
                            <div>
                              <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-primary" />
                                Suggested Answer
                              </h4>
                              <div className="bg-card/50 border border-border/50 rounded-lg p-4">
                                <p className="text-sm text-muted-foreground leading-relaxed">{pq.suggestedAnswer}</p>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="mt-3 gap-2 border-border bg-transparent text-foreground hover:bg-card"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleCopyAnswer(pq.suggestedAnswer, index)
                                  }}
                                >
                                  <Copy className="w-4 h-4" />
                                  {copiedIndex === index ? "Copied!" : "Copy"}
                                </Button>
                              </div>
                            </div>

                            {/* Tips */}
                            {pq.tips && pq.tips.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                                  <Lightbulb className="w-4 h-4 text-secondary" />
                                  Tips for Better Answers
                                </h4>
                                <ul className="space-y-2">
                                  {pq.tips.map((tip, tipIndex) => (
                                    <li key={tipIndex} className="flex gap-2 text-sm text-muted-foreground">
                                      <span className="text-primary font-semibold">•</span>
                                      <span>{tip}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center border-border bg-card">
                <p className="text-muted-foreground">No practice questions available</p>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link href="/interview/new" className="flex-1">
                <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 btn-glow">
                  Start New Interview
                </Button>
              </Link>
              <Link href="/dashboard" className="flex-1">
                <Button variant="outline" className="w-full border-border bg-transparent text-foreground hover:bg-card">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
