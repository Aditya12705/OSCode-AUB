import type { NextRequest } from "next/server";
import { proxyBackendRequest } from "@/lib/backend-proxy";
async function forward(req: NextRequest, ctx: {params:Promise<{parts:string[]}>}){
  const path=(await ctx.params).parts.join("/");
  if(req.method==="GET" && (path==="live" || /^round\/[a-f0-9-]{36}\/\d+$/.test(path))){
    const result=await fetch(process.env.API_BASE_URL+"/api/quiz/"+path,{cache:"no-store"});
    return new Response(result.body,{status:result.status,headers:{
      "Content-Type":"application/json","Cache-Control":result.ok?"public, max-age=0, s-maxage="+(path==="live"?1:3):"no-store"
    }});
  }
  if(!/^mine\/[a-f0-9-]{36}$/.test(path) && path!=="answer") return new Response(null,{status:404});
  return proxyBackendRequest(req,"/api/quiz/"+path);
}
export {forward as GET,forward as POST};
