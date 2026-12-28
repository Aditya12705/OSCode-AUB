import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";
async function forward(req: NextRequest, ctx: {params:Promise<{parts?:string[]}>}){
  const path=(await ctx.params).parts?.join("/") || "";
  if(path && !/^[a-f0-9-]{36}(\/(control|scores))?$/.test(path)) return new Response(null,{status:404});
  return proxyBackendRequest(req,"/api/admin/quizzes"+(path?"/"+path:""));
}
export {forward as GET,forward as POST};
