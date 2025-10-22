import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { questions, answers, jobRole, experienceLevel } = await request.json()

    if (!questions || !answers || !jobRole) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 })
    }

    // Create a formatted Q&A string for analysis
    const qaContent = questions
      .map((q: any, i: number) => {
        const answer = answers.find((a: any) => a.question_id === q.id)
        const answerText = answer?.answer_text || answer?.audio_url || "[No answer provided]"
        return `Q${i + 1}: ${q.question_text}\nA${i + 1}: ${answerText}`
      })
      .join("\n\n")

    const prompt = `You are an expert interview coach. Analyze the following interview responses for a ${experienceLevel} level ${jobRole} position and provide detailed feedback.

Interview Q&A:
${qaContent}

Provide feedback in the following JSON format:
{
  "overall_score": <number 0-100>,
  "summary": "<brief overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>", "<weakness 3>"],
  "suggestions": ["<suggestion 1>", "<suggestion 2>", "<suggestion 3>", "<suggestion 4>"],
  "detailed_feedback": "<2-3 paragraph detailed analysis>"
}

Be constructive, specific, and actionable in your feedback. Return ONLY the JSON, no other text.`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        }),
      },
    )

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || "Failed to generate feedback")
    }

    const data = await response.json()
    const text = data.candidates[0].content.parts[0].text

    let jsonText = text
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      jsonText = jsonMatch[1].trim()
    }

    // Parse the JSON response
    const feedback = JSON.parse(jsonText)

    return NextResponse.json({ feedback })
  } catch (error: any) {
    console.error("Error generating feedback:", error)
    return NextResponse.json({ error: error.message || "Failed to generate feedback" }, { status: 500 })
  }
}
