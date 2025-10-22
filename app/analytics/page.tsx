"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import Sidebar from "@/components/sidebar"
import MobileNav from "@/components/mobile-nav"
import { ArrowLeft, TrendingUp, Target, Zap, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Analytics {
  totalInterviews: number
  averageScore: number
  bestScore: number
  worstScore: number
  totalTime: number
  interviewsByRole: Record<string, number>
  scoresByMonth: Record<string, number>
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()
  const { toast } = useToast()

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) {
          router.push("/")
          return
        }

        const { data: interviews, error } = await supabase.from("interviews").select("*").eq("user_id", user.id)

        if (error) throw error

        if (interviews && interviews.length > 0) {
          const scores = interviews.map((i) => i.overall_score || 0).filter((s) => s > 0)
          const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0

          // Group by role
          const interviewsByRole: Record<string, number> = {}
          interviews.forEach((i) => {
            interviewsByRole[i.job_role] = (interviewsByRole[i.job_role] || 0) + 1
          })

          setAnalytics({
            totalInterviews: interviews.length,
            averageScore: avgScore,
            bestScore: scores.length > 0 ? Math.max(...scores) : 0,
            worstScore: scores.length > 0 ? Math.min(...scores) : 0,
            totalTime: interviews.length * 15, // Estimate 15 mins per interview
            interviewsByRole,
            scoresByMonth: {},
          })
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

    fetchAnalytics()
  }, [supabase, router, toast])

  if (loading) {
    return (
      <>
        <Sidebar />
        <div className="min-h-screen bg-background md:ml-64 pt-16 md:pt-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading analytics...</p>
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
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Analytics</h1>
            <div className="w-10"></div>
          </div>
        </header>

        {/* Main Content */}
        <main className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {analytics ? (
              <>
                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="p-6 border-border bg-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Total Interviews</p>
                        <p className="text-3xl font-bold text-foreground">{analytics.totalInterviews}</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6 border-border bg-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Average Score</p>
                        <p className="text-3xl font-bold text-foreground">{analytics.averageScore}%</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center">
                        <Zap className="w-6 h-6 text-secondary" />
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6 border-border bg-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Best Score</p>
                        <p className="text-3xl font-bold text-primary">{analytics.bestScore}%</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <TrendingUp className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6 border-border bg-card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Worst Score</p>
                        <p className="text-3xl font-bold text-foreground">{analytics.worstScore}%</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-muted/10 flex items-center justify-center">
                        <Target className="w-6 h-6 text-muted-foreground" />
                      </div>
                    </div>
                  </Card>
                </div>

                {/* Interviews by Role */}
                {Object.keys(analytics.interviewsByRole).length > 0 && (
                  <Card className="p-6 sm:p-8 border-border bg-card">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Interviews by Role</h3>
                    <div className="space-y-3">
                      {Object.entries(analytics.interviewsByRole).map(([role, count]) => (
                        <div
                          key={role}
                          className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50"
                        >
                          <span className="text-foreground font-medium">{role}</span>
                          <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                            {count} interview{count !== 1 ? "s" : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Summary */}
                <Card className="p-6 sm:p-8 border-border bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/30">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Summary</h3>
                  <p className="text-foreground">
                    You've completed <span className="font-bold text-primary">{analytics.totalInterviews}</span>{" "}
                    interviews with an average score of{" "}
                    <span className="font-bold text-primary">{analytics.averageScore}%</span>. Keep practicing to
                    improve your interview skills!
                  </p>
                </Card>
              </>
            ) : (
              <Card className="p-12 border-border bg-card text-center">
                <p className="text-muted-foreground">No analytics data available yet. Start your first interview!</p>
              </Card>
            )}
          </div>
        </main>
      </div>
      <MobileNav />
    </>
  )
}
