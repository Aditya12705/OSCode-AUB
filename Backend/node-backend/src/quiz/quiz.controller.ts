import { Body, Controller, Get, Param, Post, ParseUUIDPipe } from '@nestjs/common';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { AppException } from '../common/exceptions.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Choice = { label:string; image?:string };
type Question = { prompt:string; options:Choice[]; correct:number };
type Quiz = { id:string; title:string; position:number; phase:string; revision:number; questions:Question[]; deadline:Date|null };
const fail = (message:string, status=400):never => { throw new AppException(status,'QUIZ_ERROR',message); };
function clean(value:unknown,max:number) {
  if(typeof value !== 'string' || value.length>max || value.includes('\0')) return fail('Check text length.');
  return value.trim();
}
function validate(body:Quiz) {
  const title=clean(body?.title,120);
  if(!title || !Array.isArray(body.questions) || !body.questions.length || body.questions.length>30) return fail('Add a title and 1–30 questions.');
  const questions=body.questions.map(q=>{
    const prompt=clean(q?.prompt,500);
    if(!prompt || !Array.isArray(q.options) || q.options.length<2 || q.options.length>6 || !Number.isInteger(q.correct) || !q.options[q.correct]) return fail('Each question needs 2–6 choices and a correct answer.');
    const options=q.options.map(o=>{
      const label=clean(o?.label,180);
      const image=clean(o?.image??'',90000);
      if(!label && !image) return fail('Complete every option.');
      if(image && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(image)) return fail('Use the picture upload control.');
      return { label, image };
    });
    return {prompt,options,correct:q.correct};
  });
  const data=JSON.stringify(questions);
  if(Buffer.byteLength(data)>2800000) return fail('Too many pictures. Split this quiz into two rounds.');
  return {title,data};
}

// Advance on any live/admin poll. A fixed database-clock deadline keeps every
// participant synchronized, survives cold starts, and never needs a scheduler.
async function advanceExpired(db:PrismaService){
  await db.$executeRaw`
    UPDATE public.quizzes SET
      position=least(jsonb_array_length(questions)-1,
        position+floor(extract(epoch FROM (statement_timestamp()-opened_at))/60)::int),
      phase=CASE WHEN position+floor(extract(epoch FROM (statement_timestamp()-opened_at))/60)::int
        >=jsonb_array_length(questions) THEN 'ended' ELSE 'open' END,
      revision=revision+floor(extract(epoch FROM (statement_timestamp()-opened_at))/60)::int,
      opened_at=opened_at+floor(extract(epoch FROM (statement_timestamp()-opened_at))/60)*interval '60 seconds'
    WHERE phase IN ('open','locked') AND opened_at IS NOT NULL
      AND opened_at+interval '60 seconds'<=statement_timestamp()`;
}

@Controller('api/quiz')
export class QuizController {
 constructor(private db:PrismaService){}
 @Get('live')
 async live(){
   await advanceExpired(this.db);
   const [current]=await this.db.$queryRaw<Quiz[]>`SELECT id,title,phase,position,revision,
     CASE WHEN phase IN ('open','locked') THEN opened_at+interval '60 seconds' END AS deadline,
     jsonb_array_length(questions) AS total FROM public.quizzes
     WHERE phase IN ('lobby','open','locked','ended')
     ORDER BY (phase IN ('lobby','open','locked')) DESC, opened_at DESC NULLS LAST, created_at DESC LIMIT 1`;
   return {quiz:current&&current.phase!=='ended'?current:null,result:current?.phase==='ended'?current:null,serverTime:new Date().toISOString()};
 }
 @Get('round/:id/:revision')
 async round(@Param('id',ParseUUIDPipe) id:string,@Param('revision') rev:string){
   if(!/^\d{1,8}$/.test(rev)) return fail('Invalid revision.');
   const [row]=await this.db.$queryRaw<{question:Question}[]>`SELECT questions->position AS question FROM public.quizzes
     WHERE id=${id}::uuid AND revision=${Number(rev)} AND phase IN ('open','locked') AND opened_at+interval '60 seconds'>statement_timestamp()`;
   if(!row) return fail('Round changed.',409);
   const {prompt,options}=row.question;
   return {prompt,options};
 }
 @Roles('USER','ADMIN')
 @Post('answer')
 async answer(@CurrentAuth() auth:AuthContext,@Body() body:{id:string;position:number;choice:number}){
   if(typeof body?.id!=='string'|| !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.id) || !Number.isInteger(body.position) || body.position<0 || body.position>29 || !Number.isInteger(body.choice)|| body.choice<0 || body.choice>5) return fail('Invalid answer.');
   const {id,position,choice}=body;
   const rows=await this.db.$queryRaw<{choice:number}[]>`
     WITH current_round AS (
       SELECT q.id,q.position,q.questions->q.position AS question,q.opened_at
       FROM public.quizzes q JOIN public.profiles p ON p.id=${auth.userId}::uuid
       WHERE q.id=${id}::uuid AND q.phase='open' AND q.position=${position}
         AND q.opened_at+interval '60 seconds'>clock_timestamp()
         AND btrim(p.enrollment_number)<>'' AND btrim(p.full_name)<>'' FOR SHARE OF q
     ), saved AS (
       INSERT INTO public.quiz_answers(quiz_id,student,position,choice,correct,elapsed_ms)
       SELECT id,${auth.userId}::uuid,position,${choice},(question->>'correct')::int=${choice},
         greatest(0,least(2147483647,extract(epoch from (clock_timestamp()-opened_at))*1000))::int
       FROM current_round WHERE ${choice}<jsonb_array_length(question->'options')
         AND opened_at+interval '60 seconds'>clock_timestamp()
       ON CONFLICT (quiz_id,position,student) DO UPDATE SET
         choice=EXCLUDED.choice, correct=EXCLUDED.correct,
         elapsed_ms=CASE WHEN quiz_answers.choice=EXCLUDED.choice THEN quiz_answers.elapsed_ms ELSE EXCLUDED.elapsed_ms END,
         received_at=CASE WHEN quiz_answers.choice=EXCLUDED.choice THEN quiz_answers.received_at ELSE EXCLUDED.received_at END
       RETURNING choice
     ) SELECT choice FROM saved`;
   if(!rows.length) return fail('Round closed or profile missing. Refresh and check your answer.',409);
   return rows[0];
 }
 @Roles('USER','ADMIN')
 @Get('results/:id')
 async results(@Param('id',ParseUUIDPipe) id:string){
   await advanceExpired(this.db);
   return this.db.$queryRaw`
     WITH totals AS (
       SELECT a.student,count(*) FILTER(WHERE a.correct)::int AS score,
         coalesce(sum(a.elapsed_ms) FILTER(WHERE a.correct),0)::float8 AS ms
       FROM public.quiz_answers a JOIN public.quizzes q ON q.id=a.quiz_id
       WHERE q.id=${id}::uuid AND q.phase='ended' GROUP BY a.student
     ), ranked AS (
       SELECT rank() OVER(ORDER BY score DESC,ms ASC)::int AS rank,
         split_part(btrim(p.full_name),' ',1) || CASE WHEN strpos(btrim(p.full_name),' ')>0
           THEN ' ' || left(reverse(split_part(reverse(btrim(p.full_name)),' ',1)),1) || '.' ELSE '' END AS name,
         score,ms,student
       FROM totals JOIN public.profiles p ON p.id=student
     )
     SELECT rank,name,score,ms FROM ranked WHERE rank<=10 ORDER BY rank,name,student`;
 }
 @Roles('USER','ADMIN')
 @Get('mine/:id')
 async mine(@CurrentAuth() auth:AuthContext,@Param('id',ParseUUIDPipe) id:string){
    return this.db.$queryRaw`SELECT position,choice FROM public.quiz_answers WHERE quiz_id=${id}::uuid AND student=${auth.userId}::uuid`;
 }
}

@Roles('ADMIN')
@Controller('api/admin/quizzes')
export class QuizAdminController {
 constructor(private db:PrismaService){}
 @Get()
 async list(){
   await advanceExpired(this.db);
   return this.db.$queryRaw`SELECT id,title,phase,position,revision, CASE WHEN phase IN ('open','locked') THEN opened_at+interval '60 seconds' END AS deadline,jsonb_array_length(questions) AS total FROM public.quizzes ORDER BY created_at DESC`;
 }
 @Get(':id')
 async read(@Param('id',ParseUUIDPipe) id:string){
   await advanceExpired(this.db);
   const [quiz]=await this.db.$queryRaw<Quiz[]>`SELECT id,title,questions,phase,position,revision,CASE WHEN phase IN ('open','locked') THEN opened_at+interval '60 seconds' END AS deadline,jsonb_array_length(questions) AS total FROM public.quizzes WHERE id=${id}::uuid`;
   return quiz??fail('Quiz not found.',404);
 }
 @Post()
 async save(@CurrentAuth() auth:AuthContext,@Body() body:Quiz){
   const {title,data}=validate(body);
   const [row]=body.id ? await this.db.$queryRaw<Quiz[]>`UPDATE public.quizzes SET title=${title},questions=${data}::jsonb, revision=revision+1
    WHERE id=${body.id}::uuid AND phase='draft' AND revision=${body.revision} RETURNING id,revision`
    : await this.db.$queryRaw<Quiz[]>`INSERT INTO public.quizzes(title,questions,created_by) VALUES (${title},${data}::jsonb,${auth.userId}::uuid) RETURNING id,revision`;
   return row??fail('Draft changed. Reopen it before editing.',409);
 }
 @Post(':id/control')
 async control(@Param('id',ParseUUIDPipe) id:string,@Body() body:{action:string;revision:number}){
   await advanceExpired(this.db);
   const action=body?.action;
   if(!['host','start','end'].includes(action) || !Number.isInteger(body.revision)) return fail('Invalid action.');
   const phase=action==='host'?'lobby':action==='end'?'ended':'open';
   try{
     const [row]=await this.db.$queryRaw<Quiz[]>`UPDATE public.quizzes SET phase=${phase}, revision=revision+1,
        opened_at=CASE WHEN ${phase}='open' THEN clock_timestamp() ELSE opened_at END
       WHERE id=${id}::uuid AND revision=${body.revision} AND
       ((${action}='host' AND phase='draft') OR (${action}='start' AND phase='lobby')
        OR (${action}='end' AND phase IN ('open','locked','lobby')))
       RETURNING phase,position,revision,CASE WHEN phase='open' THEN opened_at+interval '60 seconds' END AS deadline`;
     return row??fail('Quiz state changed. Reopen the quiz.',409);
   }catch(err){
     if((err as {meta?:{code?:string}}).meta?.code==='23505' || String(err).includes('one_hosted_quiz')) return fail('End the current live quiz before hosting another.',409);
     throw err;
   }
 }
 @Get(':id/scores')
 async scores(@Param('id',ParseUUIDPipe) id:string){
   await advanceExpired(this.db);
   return this.db.$queryRaw`
     WITH totals AS (
      SELECT student, count(*)::int AS answered,count(*) FILTER(WHERE correct)::int AS score,
       coalesce(sum(elapsed_ms) FILTER(WHERE correct),0)::float8 AS ms,
       jsonb_object_agg(position,choice) AS picks
      FROM public.quiz_answers WHERE quiz_id=${id}::uuid GROUP BY student
     )
     SELECT rank() OVER (ORDER BY score DESC,ms ASC)::int AS rank,full_name AS name,
       enrollment_number AS enrollment,score,ms,answered,picks
     FROM totals JOIN public.profiles ON student=id ORDER BY rank,enrollment_number`;
 }
}
