import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/features',
  '/how-it-works',
  '/ai-vs-agency',
  '/vs-scheduling-tools',
  '/case-studies',
  '/integrations',
  '/for-coaches',
  '/for-consultants',
  '/blog(.*)',
  '/about',
  '/careers',
  '/contact',
  '/pricing',
  '/voix',
  '/api/voix/pilot',
  '/api/voix/call-me',
  '/voix/call',
  // Retell signs its webhooks (x-retell-signature); verified in the route.
  '/api/voix/retell(.*)',
  // Voix dashboard handles its own sign-in redirect (to /voix/sign-in, not the Maya sign-in).
  '/voix/app(.*)',
  '/voix/sign-in(.*)',
  '/voix/sign-up(.*)',
  '/privacy',
  '/terms',
  '/security',
  '/data-deletion',
  '/api/data-deletion/request',
  '/agents',
  '/use-cases(.*)',
  '/lab(.*)',
  '/lab1(.*)',
  '/lab2(.*)',
  '/lab3(.*)',
  '/lab-use-cases(.*)',
  '/design-concept(.*)',
  '/api/webhooks(.*)',
  // Vercel cron sends Authorization: Bearer CRON_SECRET (not a Clerk JWT).
  // auth.protect() rewrites those to 404 (protect-rewrite, token-invalid).
  '/api/cron(.*)',
  // Morning-digest cron POSTs here with the same cron bearer.
  '/api/digest/generate',
  '/api/analytics/ga-callback(.*)',
  '/api/integrations/zernio/callback(.*)',
  '/api/marketing/chat(.*)',
  '/api/team/accept(.*)',
  '/api/unsplash/image',
  '/robots.txt',
  '/sitemap.xml',
  '/opengraph-image(.*)',
  '/twitter-image(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|xml|txt|mp4|webm|mov)).*)',
    '/(api|trpc)(.*)',
  ],
}
