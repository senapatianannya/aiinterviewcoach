"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, Zap, Sparkles, Mic, BarChart3, Target } from "lucide-react"

export default function NewInterviewPage() {
  const [jobRole, setJobRole] = useState("")
  const [experienceLevel, setExperienceLevel] = useState("")
  const [aiModel, setAiModel] = useState("gemini-2.0-flash")
  const [numQuestions, setNumQuestions] = useState([10])
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!jobRole || !experienceLevel) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      })
      return
    }

    setLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push("/")
        return
      }

      // Create interview record
      const { data: interview, error: interviewError } = await supabase
        .from("interviews")
        .insert({
          user_id: user.id,
          job_role: jobRole,
          experience_level: experienceLevel,
          ai_model: aiModel,
          num_questions: numQuestions[0],
          status: "in_progress",
        })
        .select()
        .single()

      if (interviewError) throw interviewError

      // Generate questions using Gemini AI
      const generateResponse = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobRole,
          experienceLevel,
          numQuestions: numQuestions[0],
        }),
      })

      if (!generateResponse.ok) {
        throw new Error("Failed to generate questions")
      }

      const { questions } = await generateResponse.json()

      // Insert questions into database
      const questionsData = questions.map((q: any, index: number) => ({
        interview_id: interview.id,
        question_text: q.question,
        question_number: index + 1,
      }))

      const { error: questionsError } = await supabase.from("questions").insert(questionsData)

      if (questionsError) throw questionsError

      toast({
        title: "Success",
        description: "Interview created! Starting with question 1...",
      })

      router.push(`/interview/${interview.id}/question/1`)
    } catch (error: any) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to create interview",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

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
                Back
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">New Interview</h1>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card className="p-6 sm:p-8 border-border bg-card">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-primary" />
                    Create Your Interview
                  </h2>
                  <p className="text-muted-foreground mt-2">Configure your mock interview settings</p>
                </div>

                <form onSubmit={handleStartInterview} className="space-y-6">
                  {/* Job Role */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Job Role *</label>
                    <Input
                      placeholder="e.g., Frontend Developer, Product Manager, Data Scientist"
                      value={jobRole}
                      onChange={(e) => setJobRole(e.target.value)}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                      required
                    />
                    <p className="text-xs text-muted-foreground">The position you're interviewing for</p>
                  </div>

                  {/* Experience Level */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Experience Level *</label>
                    <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Select experience level" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="Intern">Intern / Entry Level</SelectItem>
                        <SelectItem value="Junior">Junior (1-3 years)</SelectItem>
                        <SelectItem value="Mid">Mid-Level (3-7 years)</SelectItem>
                        <SelectItem value="Senior">Senior (7+ years)</SelectItem>
                        <SelectItem value="Lead">Lead / Manager</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">Your experience level in this field</p>
                  </div>

                  {/* AI Model */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">AI Model</label>
                    <Select value={aiModel} onValueChange={setAiModel}>
                      <SelectTrigger className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Select AI model" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash (Recommended)</SelectItem>
                        <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">AI model for generating questions and feedback</p>
                  </div>

                  {/* Number of Questions */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-semibold text-foreground">Number of Questions</label>
                      <span className="text-lg font-bold text-primary">{numQuestions[0]}</span>
                    </div>
                    <Slider
                      value={numQuestions}
                      onValueChange={setNumQuestions}
                      min={5}
                      max={15}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">Between 5 and 15 questions (recommended: 10)</p>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 btn-glow h-12 text-base"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2"></div>
                        Generating Interview...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Start Interview
                      </>
                    )}
                  </Button>
                </form>
              </Card>
            </div>

            {/* Info Section */}
            <div className="lg:col-span-1">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">What to Expect</h3>
                <div className="space-y-3">
                  {[
                    { icon: Sparkles, title: "AI Questions", desc: "Tailored to your role" },
                    { icon: Mic, title: "Type or Record", desc: "Answer flexibly" },
                    { icon: BarChart3, title: "Real Feedback", desc: "Instant analysis" },
                    { icon: Target, title: "Practice Tips", desc: "Improvement suggestions" },
                  ].map((item, i) => {
                    const Icon = item.icon
                    return (
                      <div
                        key={i}
                        className="p-4 rounded-lg bg-card/50 border border-border/50 hover:border-primary/30 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <Icon className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-semibold text-foreground text-sm">{item.title}</h4>
                            <p className="text-xs text-muted-foreground">{item.desc}</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
