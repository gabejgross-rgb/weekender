import { createHmac, timingSafeEqual } from 'node:crypto';
export const cookieName='__Host-radar-session';
export function matchesCode(value,secret){if(!secret||typeof value!=='string')return false;const a=Buffer.from(value),b=Buffer.from(secret);return a.length===b.length&&timingSafeEqual(a,b)}
const sign=(value,secret)=>createHmac('sha256',secret).update('weekend-radar-session:'+value).digest('base64url');
export function issueSession(secret,now=Date.now()){const payload=Buffer.from(JSON.stringify({exp:now+30*86400000})).toString('base64url');return payload+'.'+sign(payload,secret)}
export function validSession(req,secret,now=Date.now()){if(!secret)return false;try{const token=(req.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);if(!token)return false;const [payload,signature,...extra]=token.split('.');if(extra.length||!matchesCode(signature,sign(payload,secret)))return false;const exp=JSON.parse(Buffer.from(payload,'base64url').toString()).exp;return Number.isFinite(exp)&&exp>now&&exp<=now+30*86400000}catch{return false}}
export function sameOrigin(req){const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin}
