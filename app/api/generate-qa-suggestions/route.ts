import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { jobRole, experienceLevel } = await request.json()

    if (!jobRole || !experienceLevel) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: "API key not configured" }, { status: 500 })
    }

    const prompt = `Generate 5 unique and challenging interview questions with detailed suggested answers for a ${experienceLevel} level ${jobRole} position. 

Format the response as a JSON array with this exact structure:
[
  {
    "question": "Question text here",
    "answer": "Detailed answer suggestion here"
  }
]

Make the questions realistic, challenging, and specific to the role. Provide comprehensive answers that demonstrate expertise.`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2000,
          },
        }),
      },
    )

    if (!response.ok) {
      const error = await response.json()
      console.error("Gemini API error:", error)
      return NextResponse.json({ error: "Failed to generate suggestions" }, { status: 500 })
    }

    const data = await response.json()
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || ""

    // Extract JSON from markdown code blocks if present
    const jsonMatch = content.match(/```json\n([\s\S]*?)\n```/)
    const jsonString = jsonMatch ? jsonMatch[1] : content

    // Try to parse the JSON
    let suggestions = []
    try {
      suggestions = JSON.parse(jsonString)
    } catch {
      // If parsing fails, try to extract JSON array manually
      const arrayMatch = jsonString.match(/\[[\s\S]*\]/)
      if (arrayMatch) {
        suggestions = JSON.parse(arrayMatch[0])
      }
    }

    return NextResponse.json({ suggestions: Array.isArray(suggestions) ? suggestions : [] })
  } catch (error) {
    console.error("Error generating Q&A suggestions:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
