"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, Eye, Trash2, Plus } from "lucide-react"

interface Interview {
  id: string
  job_role: string
  experience_level: string
  ai_model: string
  created_at: string
  status: string
  overall_score?: number
}

export default function InterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  useEffect(() => {
    const fetchInterviews = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          router.push("/")
          return
        }

        const { data, error } = await supabase
          .from("interviews")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })

        if (error) throw error
        setInterviews(data || [])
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

    fetchInterviews()
  }, [supabase, router, toast])

  const handleDeleteInterview = async (id: string) => {
    if (!confirm("Are you sure you want to delete this interview? This action cannot be undone.")) return

    setDeleting(id)

    try {
      // Delete answers
      const { data: questions } = await supabase.from("questions").select("id").eq("interview_id", id)

      if (questions) {
        for (const q of questions) {
          await supabase.from("answers").delete().eq("question_id", q.id)
        }
      }

      // Delete questions
      await supabase.from("questions").delete().eq("interview_id", id)

      // Delete feedback
      await supabase.from("feedback").delete().eq("interview_id", id)

      // Delete interview
      const { error } = await supabase.from("interviews").delete().eq("id", id)

      if (error) throw error

      setInterviews(interviews.filter((i) => i.id !== id))
      toast({
        title: "Success",
        description: "Interview deleted successfully",
      })
    } catch (error: any) {
      console.error("Error:", error)
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setDeleting(null)
    }
  }

  if (loading) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading interviews...</p>
          </div>
        </div>
        <MobileNav />
      </>
    )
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
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Previous Interviews</h1>
            <Link href="/interview/new">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 btn-glow gap-2 hidden sm:inline-flex">
                <Plus className="w-4 h-4" />
                New
              </Button>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-4xl mx-auto">
            {interviews.length === 0 ? (
              <Card className="p-12 border-border bg-card text-center">
                <p className="text-muted-foreground mb-4">No interviews yet</p>
                <Link href="/interview/new">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90 btn-glow gap-2">
                    <Plus className="w-4 h-4" />
                    Create Your First Interview
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="space-y-4">
                {interviews.map((interview) => (
                  <Card
                    key={interview.id}
                    className="p-4 sm:p-6 border-border bg-card hover:border-primary/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-foreground">{interview.job_role}</h3>
                          {interview.overall_score && (
                            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                              {interview.overall_score}%
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 sm:gap-4 text-sm text-muted-foreground">
                          <span>Level: {interview.experience_level}</span>
                          <span>Model: {interview.ai_model}</span>
                          <span>{new Date(interview.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-col sm:flex-row">
                        <Link href={`/interview/${interview.id}/feedback`} className="flex-1 sm:flex-none">
                          <Button
                            variant="outline"
                            className="w-full border-border bg-transparent text-foreground hover:bg-card gap-2"
                          >
                            <Eye className="w-4 h-4" />
                            <span className="hidden sm:inline">View</span>
                          </Button>
                        </Link>
                        <Button
                          onClick={() => handleDeleteInterview(interview.id)}
                          disabled={deleting === interview.id}
                          variant="destructive"
                          className="flex-1 sm:flex-none gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="hidden sm:inline">
                            {deleting === interview.id ? "Deleting..." : "Delete"}
                          </span>
                          <span className="sm:hidden">{deleting === interview.id ? "..." : "Delete"}</span>
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
