// Verifies the Cloudflare Access token. Anything unexpected means "not signed in".
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const json=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
export const configured=env=>!!(env.DB&&env.TEAM_DOMAIN&&env.POLICY_AUD);
export async function userEmail(request,env,fetcher=fetch){try{
const [h,p,sig]=(request.headers.get('Cf-Access-Jwt-Assertion')||'').split('.');const header=json(h),claims=json(p),team=env.TEAM_DOMAIN.replace(/\/+$/,''),now=Date.now()/1000;
if(header.alg!=='RS256'||claims.iss!==team||![claims.aud].flat().includes(env.POLICY_AUD)||!(claims.exp>now)||claims.nbf>now+60||typeof claims.email!=='string')return null;
const {keys}=await (await fetcher(team+'/cdn-cgi/access/certs')).json();const jwk=keys.find(k=>k.kid===header.kid);if(!jwk)return null;
const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),new TextEncoder().encode(h+'.'+p))?claims.email.toLowerCase():null
}catch{return null}}
