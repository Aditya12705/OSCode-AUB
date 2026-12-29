-- Replace Civil Engineering and Mechanical Engineering with Biotechnology and
-- an "Other" branch on B.Tech. Picking "Other" lets the student type their
-- own department name, which the API then stores as a department row.

INSERT INTO public.departments (course_id, name)
SELECT course.course_id, seed.name
FROM (VALUES ('Biotechnology'), ('Other')) AS seed(name)
JOIN public.courses AS course ON course.name = 'B.Tech'
ON CONFLICT (course_id, name) DO NOTHING;

-- Keep anyone who was on a removed branch: move them to the new "Other"
-- option before the two rows are deleted.
UPDATE public.profiles AS profile
SET department_id = replacement.department_id
FROM public.departments AS replacement
JOIN public.courses AS course
  ON course.course_id = replacement.course_id AND course.name = 'B.Tech'
WHERE replacement.name = 'Other'
  AND profile.department_id IN (
    SELECT department_id
    FROM public.departments
    WHERE name IN ('Civil Engineering', 'Mechanical Engineering')
  );

DELETE FROM public.departments
WHERE name IN ('Civil Engineering', 'Mechanical Engineering')
  AND course_id = (SELECT course_id FROM public.courses WHERE name = 'B.Tech');
