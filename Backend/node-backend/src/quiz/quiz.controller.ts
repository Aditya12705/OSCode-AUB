import { Body, Controller, Get, Param, Post, ParseUUIDPipe } from '@nestjs/common';
import { CurrentAuth, Roles } from '../auth/decorators.js';
import type { AuthContext } from '../auth/auth.types.js';
import { AppException } from '../common/exceptions.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Choice = { label:string; image?:string };
type Question = { prompt:string; options:Choice[]; correct:number };
type Quiz = { id:string; title:string; position:number; phase:string; revision:number; questions:Question[] };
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

@Controller('api/quiz')
export class QuizController {
 constructor(private db:PrismaService){}
 @Get('live')
 async live(){
   const [quiz]=await this.db.$queryRaw`SELECT id,title,phase,position,revision,jsonb_array_length(questions) AS total
     FROM public.quizzes WHERE phase IN ('lobby','open','locked') LIMIT 1` as Quiz[];
   return {quiz:quiz??null};
 }
 @Get('round/:id/:revision')
 async round(@Param('id',ParseUUIDPipe) id:string,@Param('revision') rev:string){
   if(!/^\d{1,8}$/.test(rev)) return fail('Invalid revision.');
   const [row]=await this.db.$queryRaw<{question:Question}[]>`SELECT questions->position AS question FROM public.quizzes
     WHERE id=${id}::uuid AND revision=${Number(rev)} AND phase IN ('open','locked')`;
   if(!row) return fail('Round changed.',409);
   const {prompt,options}=row.question;
   return {prompt,options};
 }
 @Roles('USER')
 @Post('answer')
 async answer(@CurrentAuth() auth:AuthContext,@Body() body:{id:string;position:number;choice:number}){
   if(typeof body?.id!=='string'|| !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.id) || !Number.isInteger(body.position) || body.position<0 || body.position>29 || !Number.isInteger(body.choice)|| body.choice<0 || body.choice>5) return fail('Invalid answer.');
   const {id,position,choice}=body;
   const rows=await this.db.$queryRaw<{choice:number}[]>`
     WITH current_round AS (
       SELECT q.id,q.position,q.questions->q.position AS question,q.opened_at
       FROM public.quizzes q JOIN public.profiles p ON p.id=${auth.userId}::uuid
       WHERE q.id=${id}::uuid AND q.phase='open' AND q.position=${position}
         AND btrim(p.enrollment_number)<>'' AND btrim(p.full_name)<>'' FOR SHARE OF q
     ), saved AS (
       INSERT INTO public.quiz_answers(quiz_id,student,position,choice,correct,elapsed_ms)
       SELECT id,${auth.userId}::uuid,position,${choice},(question->>'correct')::int=${choice},
         greatest(0,least(2147483647,extract(epoch from (statement_timestamp()-opened_at))*1000))::int
       FROM current_round WHERE ${choice}<jsonb_array_length(question->'options')
       ON CONFLICT DO NOTHING RETURNING choice
     ) SELECT choice FROM saved UNION ALL SELECT choice FROM public.quiz_answers
       WHERE quiz_id=${id}::uuid AND position=${position} AND student=${auth.userId}::uuid LIMIT 1`;
   if(!rows.length) return fail('Round closed or profile missing. Refresh and check your answer.',409);
   return rows[0];
 }
 @Roles('USER')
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
 list(){
   return this.db.$queryRaw`SELECT id,title,phase,position,revision,jsonb_array_length(questions) AS total FROM public.quizzes ORDER BY created_at DESC`;
 }
 @Get(':id')
 async read(@Param('id',ParseUUIDPipe) id:string){
   const [quiz]=await this.db.$queryRaw<Quiz[]>`SELECT id,title,questions,phase,position,revision FROM public.quizzes WHERE id=${id}::uuid`;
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
   const action=body?.action;
   if(!['host','start','lock','next','end'].includes(action) || !Number.isInteger(body.revision)) return fail('Invalid action.');
   const phase=action==='host'?'lobby':action==='end'?'ended':action==='lock'?'locked':'open';
   try{
     const [row]=await this.db.$queryRaw<Quiz[]>`UPDATE public.quizzes SET phase=${phase}, revision=revision+1,
        position=position+${action==='next'?1:0}::int,
        opened_at=CASE WHEN ${phase}='open' THEN clock_timestamp() ELSE opened_at END
       WHERE id=${id}::uuid AND revision=${body.revision} AND
       ((${action}='host' AND phase='draft') OR (${action}='start' AND phase='lobby')
        OR (${action}='lock' AND phase='open') OR (${action}='next' AND phase='locked' AND position+1<jsonb_array_length(questions))
        OR (${action}='end' AND phase IN ('open','locked','lobby')))
       RETURNING phase,position,revision`;
     return row??fail('Quiz state changed. Reopen the quiz.',409);
   }catch(err){
     if((err as {meta?:{code?:string}}).meta?.code==='23505' || String(err).includes('one_hosted_quiz')) return fail('End the current live quiz before hosting another.',409);
     throw err;
   }
 }
 @Get(':id/scores')
 scores(@Param('id',ParseUUIDPipe) id:string){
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
