CREATE TABLE IF NOT EXISTS public.quizzes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL,
 questions jsonb NOT NULL CHECK(jsonb_array_length(questions) BETWEEN 1 AND 30),
 phase text NOT NULL DEFAULT 'draft' CHECK(phase IN ('draft','lobby','open','locked','ended')),
 position integer NOT NULL DEFAULT 0,
 revision integer NOT NULL DEFAULT 0,
 opened_at timestamptz,
 created_by uuid NOT NULL REFERENCES public.users(id),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_hosted_quiz ON public.quizzes ((true))
 WHERE phase IN ('lobby','open','locked');
CREATE TABLE IF NOT EXISTS public.quiz_answers (
 quiz_id uuid REFERENCES public.quizzes(id),
 student uuid REFERENCES public.users(id),
 position integer NOT NULL,
 choice integer NOT NULL CHECK(choice BETWEEN 0 AND 5),
 correct boolean NOT NULL,
 elapsed_ms integer NOT NULL CHECK(elapsed_ms>=0),
 received_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(quiz_id,position,student)
);
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.quizzes,public.quiz_answers FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.quizzes TO oscode_api;
GRANT SELECT,INSERT ON public.quiz_answers TO oscode_api;
GRANT UPDATE (choice, correct, elapsed_ms, received_at) ON public.quiz_answers TO oscode_api;
DROP POLICY IF EXISTS quiz_backend ON public.quizzes;
CREATE POLICY quiz_backend ON public.quizzes TO oscode_api USING(true) WITH CHECK(true);
DROP POLICY IF EXISTS answer_backend ON public.quiz_answers;
CREATE POLICY answer_backend ON public.quiz_answers TO oscode_api USING(true) WITH CHECK(true);
