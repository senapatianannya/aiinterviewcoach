"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import VoiceRecorder from "@/components/voice-recorder"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, ArrowRight, Mic, Type } from "lucide-react"

interface Interview {
  id: string
  job_role: string
  experience_level: string
  ai_model: string
  num_questions: number
}

interface Question {
  id: string
  interview_id: string
  question_number: number
  question_text: string
}

export default function QuestionPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const interviewId = params.id as string
  const questionNum = Number.parseInt(params.questionNum as string)

  const [interview, setInterview] = useState<Interview | null>(null)
  const [question, setQuestion] = useState<Question | null>(null)
  const [answer, setAnswer] = useState("")
  const [recordedAnswer, setRecordedAnswer] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [answerMode, setAnswerMode] = useState<"text" | "voice">("text")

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

        // Fetch question
        const { data: questionData, error: questionError } = await supabase
          .from("questions")
          .select("*")
          .eq("interview_id", interviewId)
          .eq("question_number", questionNum)
          .single()

        if (questionError) throw questionError
        setQuestion(questionData)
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
  }, [interviewId, questionNum, supabase, router, toast])

  const handleSubmitAnswer = async () => {
    if (!answer && !recordedAnswer) {
      toast({
        title: "Error",
        description: "Please provide an answer",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.from("answers").insert({
        question_id: question?.id,
        answer_text: answer || null,
        audio_url: recordedAnswer || null,
      })

      if (error) throw error

      if (interview && questionNum < interview.num_questions) {
        setAnswer("")
        setRecordedAnswer(null)
        router.push(`/interview/${interviewId}/question/${questionNum + 1}`)
      } else {
        router.push(`/interview/${interviewId}/feedback`)
      }
    } catch (error: any) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading question...</p>
          </div>
        </div>
        <MobileNav />
      </>
    )
  }

  if (!interview || !question) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <p className="text-muted-foreground">Question not found</p>
        </div>
        <MobileNav />
      </>
    )
  }

  const progressPercent = (questionNum / interview.num_questions) * 100

  return (
    <>
      <Sidebar />
      <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 pb-20 md:pb-0">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-16 md:top-0 z-40">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-lg sm:text-xl font-bold text-foreground">
                Question {questionNum} of {interview.num_questions}
              </h1>
              <span className="text-sm text-muted-foreground">{interview.job_role}</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Question Card */}
            <Card className="p-6 sm:p-8 border-border bg-card">
              <h2 className="text-xl sm:text-2xl font-semibold text-foreground text-balance leading-relaxed">
                {question.question_text}
              </h2>
            </Card>

            {/* Answer Mode Selector */}
            <div className="flex gap-2 sm:gap-4">
              <Button
                variant={answerMode === "text" ? "default" : "outline"}
                onClick={() => {
                  setAnswerMode("text")
                  setRecordedAnswer(null)
                }}
                className={`flex-1 gap-2 ${
                  answerMode === "text"
                    ? "bg-primary text-primary-foreground"
                    : "border-border bg-transparent text-foreground hover:bg-card"
                }`}
              >
                <Type className="w-4 h-4" />
                <span className="hidden sm:inline">Type Answer</span>
                <span className="sm:hidden">Type</span>
              </Button>
              <Button
                variant={answerMode === "voice" ? "default" : "outline"}
                onClick={() => {
                  setAnswerMode("voice")
                  setAnswer("")
                }}
                className={`flex-1 gap-2 ${
                  answerMode === "voice"
                    ? "bg-primary text-primary-foreground"
                    : "border-border bg-transparent text-foreground hover:bg-card"
                }`}
              >
                <Mic className="w-4 h-4" />
                <span className="hidden sm:inline">Record Answer</span>
                <span className="sm:hidden">Record</span>
              </Button>
            </div>

            {/* Answer Input */}
            {answerMode === "text" ? (
              <Card className="p-6 border-border bg-card">
                <Textarea
                  placeholder="Type your answer here... Be detailed and thoughtful in your response."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="min-h-40 sm:min-h-48 bg-input border-border text-foreground placeholder:text-muted-foreground resize-none"
                />
                <p className="text-xs text-muted-foreground mt-2">{answer.length} characters</p>
              </Card>
            ) : (
              <Card className="p-6 border-border bg-card">
                <VoiceRecorder
                  onRecordingComplete={(audioUrl) => setRecordedAnswer(audioUrl)}
                  isRecorded={!!recordedAnswer}
                />
              </Card>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 pt-4">
              {questionNum > 1 && (
                <Button
                  variant="outline"
                  onClick={() => router.push(`/interview/${interviewId}/question/${questionNum - 1}`)}
                  className="flex-1 border-border bg-transparent text-foreground hover:bg-card gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>
              )}
              <Button
                onClick={handleSubmitAnswer}
                disabled={submitting || (!answer && !recordedAnswer)}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 btn-glow gap-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
                    <span className="hidden sm:inline">Saving...</span>
                  </>
                ) : questionNum === interview.num_questions ? (
                  <>
                    <span className="hidden sm:inline">Finish Interview</span>
                    <span className="sm:hidden">Finish</span>
                  </>
                ) : (
                  <>
                    <span className="hidden sm:inline">Next Question</span>
                    <span className="sm:hidden">Next</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
