// Cloudflare Access shows its sign-in page before this runs, then we return to the app.
export const onRequestGet=({request})=>Response.redirect(new URL('/',request.url).href,302);
