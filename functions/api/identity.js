import {configured,userEmail} from '../../server/access.js';
export async function onRequestGet({request,env}){const headers={'Cache-Control':'no-store'};if(!configured(env))return Response.json({error:'not-configured'},{status:503,headers});const user=await userEmail(request,env);return user?Response.json({user},{headers}):Response.json({error:'signed-out'},{status:401,headers})}
