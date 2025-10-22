import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { jobRole, experienceLevel, numQuestions } = await request.json()

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 })
    }

    const prompt = `Generate ${numQuestions} practice interview questions with suggested answers for a ${experienceLevel} level ${jobRole} position. 

For each question, provide:
1. A realistic interview question
2. A detailed suggested answer (2-3 sentences)
3. 2-3 tips for giving a better answer

Format the response as a JSON array with objects containing: question, suggestedAnswer, tips (array of strings).

Return ONLY valid JSON, no markdown formatting.`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2000 },
        }),
      },
    )

    if (!response.ok) {
      const error = await response.json()
      console.error("Gemini API error:", error)
      return NextResponse.json({ error: "Failed to generate questions" }, { status: response.status })
    }

    const data = await response.json()
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!content) {
      return NextResponse.json({ error: "No content generated" }, { status: 500 })
    }

    // Extract JSON from markdown code blocks if present
    let jsonContent = content
    const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/)
    if (jsonMatch) {
      jsonContent = jsonMatch[1]
    }

    const questions = JSON.parse(jsonContent)

    return NextResponse.json({ questions })
  } catch (error: any) {
    console.error("Error generating practice questions:", error)
    return NextResponse.json({ error: error.message || "Failed to generate practice questions" }, { status: 500 })
  }
}
