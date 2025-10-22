import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { jobRole, experienceLevel, numQuestions } = await request.json()

    if (!jobRole || !experienceLevel || !numQuestions) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 })
    }

    const prompt = `Generate exactly ${numQuestions} realistic interview questions for a ${experienceLevel} level ${jobRole} position. 
    
    Format the response as a JSON array with this structure:
    [
      {
        "question": "question text here",
        "type": "behavioral|technical|situational"
      }
    ]
    
    Make sure the questions are:
    - Realistic and commonly asked in interviews
    - Appropriate for the ${experienceLevel} experience level
    - Mix of behavioral, technical, and situational questions
    - Challenging but fair
    
    Return ONLY the JSON array, no other text.`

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
      throw new Error(error.error?.message || "Failed to generate questions")
    }

    const data = await response.json()
    const text = data.candidates[0].content.parts[0].text

    let jsonText = text
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (jsonMatch) {
      jsonText = jsonMatch[1].trim()
    }

    // Parse the JSON response
    const questions = JSON.parse(jsonText)

    return NextResponse.json({ questions })
  } catch (error: any) {
    console.error("Error generating questions:", error)
    return NextResponse.json({ error: error.message || "Failed to generate questions" }, { status: 500 })
  }
}
