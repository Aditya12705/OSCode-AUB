-- Sync the B.Tech branch list and specialisations in an existing database.
-- Name-agnostic (branches are matched by pattern) and safe to run more than
-- once, so it can be pasted into the production Supabase SQL editor.

-- 1. Branches: Biotechnology, Embedded System & VLSI, Electrical & Electronics
--    Engineering, plus "Other" so a student can type a branch not listed.
INSERT INTO public.departments (course_id, name)
SELECT course.course_id, seed.name
FROM (
  VALUES
    ('Biotechnology'),
    ('Embedded System & VLSI'),
    ('Electrical & Electronics Engineering'),
    ('Other')
) AS seed(name)
JOIN public.courses AS course ON course.name = 'B.Tech'
ON CONFLICT (course_id, name) DO NOTHING;

-- 2. Specialisations under Computer Science and Electrical & Electronics.
WITH target AS (
  SELECT
    (SELECT department.department_id
       FROM public.departments AS department
       JOIN public.courses AS course
         ON course.course_id = department.course_id AND course.name = 'B.Tech'
      WHERE department.name ILIKE 'Computer Science%Engineer%'
      ORDER BY department.department_id
      LIMIT 1) AS cse_id,
    (SELECT department.department_id
       FROM public.departments AS department
       JOIN public.courses AS course
         ON course.course_id = department.course_id AND course.name = 'B.Tech'
      WHERE department.name ILIKE 'Electrical%Electronics%'
      ORDER BY department.department_id
      LIMIT 1) AS eee_id
),
seed AS (
  SELECT target.cse_id AS department_id, specialization.name
  FROM target
  CROSS JOIN (
    VALUES
      ('Artificial Intelligence & Machine Learning'),
      ('Cloud Computing'),
      ('Data Analytics'),
      ('DevOps'),
      ('Full Stack Development'),
      ('Internet of Things'),
      ('Robotics')
  ) AS specialization(name)
  WHERE target.cse_id IS NOT NULL
  UNION ALL
  SELECT target.eee_id, 'Electric Vehicle Technology'
  FROM target
  WHERE target.eee_id IS NOT NULL
)
INSERT INTO public.specializations (department_id, name)
SELECT department_id, name FROM seed
ON CONFLICT (department_id, name) DO NOTHING;

-- 3. Drop an Electric Vehicle Technology specialisation that was placed under
--    Computer Science, when no profile uses it.
DELETE FROM public.specializations AS specialization
USING public.departments AS department, public.courses AS course
WHERE course.name = 'B.Tech'
  AND department.course_id = course.course_id
  AND department.name ILIKE 'Computer Science%Engineer%'
  AND specialization.department_id = department.department_id
  AND specialization.name = 'Electric Vehicle Technology'
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles AS profile
    WHERE profile.specialization_id = specialization.specialization_id
  );

-- 4. Drop a stray department that is really a specialisation, when unused.
DELETE FROM public.departments AS department
USING public.courses AS course
WHERE course.name = 'B.Tech'
  AND department.course_id = course.course_id
  AND department.name = 'Artificial Intelligence & Machine Learning'
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles AS profile
    WHERE profile.department_id = department.department_id
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.specializations AS specialization
    WHERE specialization.department_id = department.department_id
  );

-- 5. Remove Civil and Mechanical Engineering; move anyone still on them to the
--    new "Other" B.Tech branch first so no profile is lost.
UPDATE public.profiles AS profile
SET department_id = replacement.department_id
FROM public.departments AS replacement
JOIN public.courses AS course
  ON course.course_id = replacement.course_id AND course.name = 'B.Tech'
WHERE replacement.name = 'Other'
  AND profile.department_id IN (
    SELECT department_id FROM public.departments
    WHERE name IN ('Civil Engineering', 'Mechanical Engineering')
  );

DELETE FROM public.departments
WHERE name IN ('Civil Engineering', 'Mechanical Engineering')
  AND course_id = (SELECT course_id FROM public.courses WHERE name = 'B.Tech');
