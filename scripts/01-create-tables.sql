-- Create interviews table
CREATE TABLE IF NOT EXISTS public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_role VARCHAR(255) NOT NULL,
  experience_level VARCHAR(50) NOT NULL,
  ai_model VARCHAR(100) NOT NULL,
  num_questions INTEGER NOT NULL DEFAULT 10,
  status VARCHAR(50) NOT NULL DEFAULT 'in_progress',
  overall_score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create questions table
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create answers table
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  answer_text TEXT,
  audio_url VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create feedback table
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interview_id UUID NOT NULL UNIQUE REFERENCES public.interviews(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL,
  strengths TEXT[] NOT NULL,
  weaknesses TEXT[] NOT NULL,
  suggestions TEXT[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_interviews_user_id ON public.interviews(user_id);
CREATE INDEX IF NOT EXISTS idx_interviews_created_at ON public.interviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_interview_id ON public.questions(interview_id);
CREATE INDEX IF NOT EXISTS idx_answers_question_id ON public.answers(question_id);
CREATE INDEX IF NOT EXISTS idx_feedback_interview_id ON public.feedback(interview_id);

-- Enable Row Level Security
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for interviews
CREATE POLICY "Users can view their own interviews" ON public.interviews
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create interviews" ON public.interviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own interviews" ON public.interviews
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own interviews" ON public.interviews
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for questions
CREATE POLICY "Users can view questions from their interviews" ON public.questions
  FOR SELECT USING (
    interview_id IN (
      SELECT id FROM public.interviews WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create questions for their interviews" ON public.questions
  FOR INSERT WITH CHECK (
    interview_id IN (
      SELECT id FROM public.interviews WHERE user_id = auth.uid()
    )
  );

-- Create RLS policies for answers
CREATE POLICY "Users can view answers from their interviews" ON public.answers
  FOR SELECT USING (
    question_id IN (
      SELECT id FROM public.questions 
      WHERE interview_id IN (
        SELECT id FROM public.interviews WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create answers for their interviews" ON public.answers
  FOR INSERT WITH CHECK (
    question_id IN (
      SELECT id FROM public.questions 
      WHERE interview_id IN (
        SELECT id FROM public.interviews WHERE user_id = auth.uid()
      )
    )
  );

-- Create RLS policies for feedback
CREATE POLICY "Users can view feedback from their interviews" ON public.feedback
  FOR SELECT USING (
    interview_id IN (
      SELECT id FROM public.interviews WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create feedback for their interviews" ON public.feedback
  FOR INSERT WITH CHECK (
    interview_id IN (
      SELECT id FROM public.interviews WHERE user_id = auth.uid()
    )
  );
