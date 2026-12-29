-- B.Tech branches and their specialisations, as listed by the university.
-- "Other" stays available so a student can still type a branch that is not
-- listed here (see V21).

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

INSERT INTO public.specializations (department_id, name)
SELECT department.department_id, seed.name
FROM (
  VALUES
    ('Computer Science & Engineering', 'Artificial Intelligence & Machine Learning'),
    ('Computer Science & Engineering', 'Cloud Computing'),
    ('Computer Science & Engineering', 'Data Analytics'),
    ('Computer Science & Engineering', 'DevOps'),
    ('Computer Science & Engineering', 'Full Stack Development'),
    ('Computer Science & Engineering', 'Internet of Things'),
    ('Computer Science & Engineering', 'Robotics'),
    ('Electrical & Electronics Engineering', 'Electric Vehicle Technology')
) AS seed(department_name, name)
JOIN public.departments AS department ON department.name = seed.department_name
JOIN public.courses AS course
  ON course.course_id = department.course_id AND course.name = 'B.Tech'
ON CONFLICT (department_id, name) DO NOTHING;

-- Repair: Electric Vehicle Technology belongs to Electrical & Electronics
-- Engineering, not Computer Science. Drop the misplaced copy when it is not
-- in use (the correct row above is already in place).
DELETE FROM public.specializations AS specialization
USING public.departments AS wrong_department, public.courses AS course
WHERE course.name = 'B.Tech'
  AND wrong_department.course_id = course.course_id
  AND wrong_department.name = 'Computer Science & Engineering'
  AND specialization.department_id = wrong_department.department_id
  AND specialization.name = 'Electric Vehicle Technology'
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles AS profile
    WHERE profile.specialization_id = specialization.specialization_id
  );

-- Repair: a specialisation was once added as a B.Tech department. Remove it
-- only when nothing points at it.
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
