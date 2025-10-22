import { createServerSupabaseClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

const DUMMY_FEEDBACK = {
  strengths: [
    "Clear communication and articulation",
    "Good understanding of core concepts",
    "Demonstrated problem-solving approach",
  ],
  weaknesses: [
    "Could provide more specific examples",
    "Limited discussion of edge cases",
    "Could elaborate more on technical details",
  ],
  suggestions: [
    "Practice explaining complex concepts in simpler terms",
    "Prepare more concrete examples from your projects",
    "Study common edge cases in your domain",
    "Work on time management during responses",
  ],
  overall_score: 72,
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { interview_id, answers } = body

    // Verify interview belongs to user
    const { data: interview, error: interviewError } = await supabase
      .from("interviews")
      .select("*")
      .eq("id", interview_id)
      .eq("user_id", user.id)
      .single()

    if (interviewError) throw interviewError

    // Generate feedback (using dummy data for now)
    const feedback = DUMMY_FEEDBACK

    // Save feedback
    const { data, error } = await supabase
      .from("feedback")
      .insert({
        interview_id,
        feedback_data: feedback,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
