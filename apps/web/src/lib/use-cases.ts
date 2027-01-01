export type UseCaseCategory = 'teams' | 'platforms'

type UseCaseStep = {
  name: string
  text: string
}

type UseCaseBenefit = {
  title: string
  body: string
}

type UseCaseFaq = {
  q: string
  a: string
}

export type UseCase = {
  slug: string
  category: UseCaseCategory
  badge: string
  name: string
  shortTitle: string
  title: string
  metaTitle: string
  metaDescription: string
  lede: string
  answerSummary: string
  installTitle: string
  installNote: string
  installCode: string
  steps: Array<UseCaseStep>
  benefits: Array<UseCaseBenefit>
  faqs: Array<UseCaseFaq>
  relatedCompareSlugs: Array<string>
  relatedUseCaseSlugs: Array<string>
}

export const useCaseCategories: Array<{ id: 'all' | UseCaseCategory; label: string }> = [
  { id: 'all', label: 'All guides' },
  { id: 'teams', label: 'Teams & workflows' },
  { id: 'platforms', label: 'Platforms & stacks' },
]

export const useCases: Array<UseCase> = [
  {
    slug: 'web-agencies',
    category: 'teams',
    badge: 'Teams & workflows',
    name: 'Web agencies',
    shortTitle: 'Web agencies & studios',
    title: 'Client website feedback for web agencies & studios',
    metaTitle: 'Client Website Feedback Tool for Web Agencies · Pinloom',
    metaDescription:
      'Run faster client review rounds across every agency site with a 15.2 KB script, zero client logins, team inbox, and $19 one-time or $5/month Pro pricing.',
    lede: 'Manage launch rounds across dozens of client builds without paying per-seat pricing or grooming another kanban board. One tiny script gives every client a calm review link and drops structured pins straight into your studio inbox.',
    answerSummary:
      'Pinloom gives web agencies visual feedback on live client sites through a 15.2 KB Shadow DOM widget with zero client logins. Use Pinloom Cloud Pro at $19 one-time or $5/month (7-day full refund policy) or self-host free under MIT with one curl command or on Cloudflare for unlimited sites, team members, and screenshots. Pinloom is MIT open source and turns pins into fix packets or MCP tasks.',
    installTitle: 'Drop one script across your staging builds',
    installNote:
      'Create a project per client site inside Pinloom, copy its unique project key, and paste the deferred script into your shared layout or staging template. Normal visitors never see the widget.',
    installCode: `<!-- Place inside <head> or before </body> on each client site -->
<script
  src="https://pinloom.morrowoodstudio.dev/widget.js"
  data-pinloom-key="pk_live_your_key"
  defer
></script>`,
    steps: [
      {
        name: 'Create a project for each client site',
        text: 'Add every staging or production URL in your Pinloom studio workspace and paste the single deferred widget script into the site template.',
      },
      {
        name: 'Share a private review link per round',
        text: 'Send clients a single review link with no account or browser extension needed. Reviewers click exact elements on the live page and submit plain-language notes.',
      },
      {
        name: 'Triage together and ship fixes fast',
        text: 'Review all open pins in the shared team inbox, route round summaries to Slack, Google Chat, or Email, and copy markdown fix packets or resolve notes via MCP.',
      },
    ],
    benefits: [
      {
        title: 'Flat $19 one-time or $5/month instead of per-seat fees',
        body: 'Per-seat QA suites multiply fast as your studio adds designers, devs, and contractors. Pinloom Pro ($19 one-time or $5/month) includes unlimited sites, notes, screenshots, and studio teammates.',
      },
      {
        title: 'Zero client onboarding calls',
        body: 'Stakeholders open one private link, click the heading or button they mean, and type a note. No passwords, invites, or Chrome extensions to troubleshoot before launch day.',
      },
      {
        title: 'Shared studio inbox, zero board bloat',
        body: 'Filter open and resolved notes per client site, post studio replies directly onto the shared link, and notify Slack, Google Chat, or Gmail with one tidy summary per round.',
      },
      {
        title: 'Built for AI-assisted agency delivery',
        body: 'Every pin captures the exact CSS selector, URL, viewport, and note text. Copy markdown fix packets into any coding agent or connect the remote MCP server at /api/mcp on Pro.',
      },
    ],
    faqs: [
      {
        q: 'How many client sites and teammates are included on Pro?',
        a: 'Pro ($19 one-time or $5/month) includes unlimited client sites, unlimited notes, automatic page screenshots, unlimited client reviewers, and unlimited studio team members with no per-seat fee.',
      },
      {
        q: 'Do agency clients need accounts to leave or view feedback?',
        a: 'No. Every private review link works without a login. Clients click elements to pin notes, read your team’s replies, and verify which items are marked resolved on the same link.',
      },
      {
        q: 'Can we connect Pinloom to our coding agents across projects?',
        a: 'Yes. On Pro, connect Claude Code, Cursor, or Codex to the remote MCP endpoint at /api/mcp with a workspace token. Your agent can run list_projects, list_notes, get_fix_packet, reply_to_note, and resolve_note.',
      },
      {
        q: 'Can our agency self-host Pinloom for strict client NDAs?',
        a: 'Yes. Pinloom is MIT open source and deploys directly to your own Cloudflare account (Workers, D1, R2, and KV), giving your agency complete control over client notes and screenshots.',
      },
    ],
    relatedCompareSlugs: ['pastel', 'bugherd', 'marker-io', 'feedbucket'],
    relatedUseCaseSlugs: ['freelancers', 'webflow', 'nextjs'],
  },
  {
    slug: 'freelancers',
    category: 'teams',
    badge: 'Teams & workflows',
    name: 'Freelancers',
    shortTitle: 'Freelance designers & devs',
    title: 'Simple client feedback for freelance web designers & devs',
    metaTitle: 'Simple Client Website Feedback for Freelancers · Pinloom',
    metaDescription:
      'Replace scattered Loom videos and email threads with pinned feedback on live sites. $19 one-time or $5/month Cloud Pro (7-day refund) or $0 MIT self-host, zero logins.',
    lede: 'Stop scrubbing through 9-minute Loom recordings and chasing feedback across WhatsApp, email, and cropped screenshots. Give every client one clean review link and wrap up revisions in half the time.',
    answerSummary:
      'Pinloom lets freelancers collect exact on-page feedback on client websites using a 15.2 KB Shadow DOM widget with zero client logins. Cloud Pro is $19 one-time or $5/month (7-day full refund policy) with unlimited sites and notes - or self-host our MIT codebase free forever with one curl command or on Cloudflare. Pinloom is MIT open source and supports remote MCP handoffs.',
    installTitle: 'Add one snippet before handoff',
    installNote:
      'Paste this deferred tag into any client build - static HTML, Webflow, Shopify, WordPress, or Next.js. The widget stays completely invisible to normal visitors until someone opens your review link.',
    installCode: `<!-- Paste right before </body> on your client's site -->
<script
  src="https://pinloom.morrowoodstudio.dev/widget.js"
  data-pinloom-key="pk_live_your_key"
  defer
></script>`,
    steps: [
      {
        name: 'Wire up your active client site',
        text: 'Start on Pinloom Cloud Pro (or deploy free under MIT), register your client’s staging or live URL, and drop the single deferred script into the page layout.',
      },
      {
        name: 'Send one review link instead of asking for a Loom',
        text: 'Share the generated private link via email or chat. Your client clicks headings, images, or buttons directly on desktop or mobile and writes quick notes without signing up.',
      },
      {
        name: 'Fix everything in one calm pass',
        text: 'Work down the checklist with exact CSS selectors and viewports attached, copy a markdown fix packet into your editor, and send one clean update when notes are resolved.',
      },
    ],
    benefits: [
      {
        title: 'Free forever when self-hosted (MIT)',
        body: 'Deploy Pinloom with one curl command or on your own Cloudflare account for $0 with every Pro feature unlocked - unlimited sites, notes, screenshots, integrations, and MCP. Or use managed Cloud Pro ($19 one-time or $5/month, 7-day refund).',
      },
      {
        title: 'End “which button do you mean?” emails',
        body: 'Every pin attaches the exact page URL, viewport dimensions, and CSS selector. You spend time polishing the site instead of decoding cropped screenshots.',
      },
      {
        title: 'Keep scope creep visible and calm',
        body: 'All open and resolved notes stay on the same private link, giving you and your client a single shared record of what changed during the revision round.',
      },
      {
        title: 'Ship faster with solo AI workflows',
        body: 'Copy structured markdown fix packets and connect Claude Code, Cursor, or Codex over live MCP on Cloud Pro ($19 one-time or $5/month, 7-day refund) or $0 self-hosted MIT.',
      },
    ],
    faqs: [
      {
        q: 'Can freelancers use Pinloom for free?',
        a: 'Yes - Pinloom is MIT open source and free forever when self-hosted with one curl command or on Cloudflare with every Pro feature unlocked. Managed Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day full refund policy.',
      },
      {
        q: 'How does Pinloom replace Loom videos and email threads?',
        a: 'Instead of recording screen shares or pasting PNGs into “Homepage v3 final” emails, clients click the exact spot on the live site. You get structured notes with selectors, viewports, and live resolved status.',
      },
      {
        q: 'Can I upgrade only when juggling multiple clients?',
        a: 'Yes. Move to Pro ($19 one-time or $5/month) whenever you run multiple active client projects simultaneously and want unlimited sites, automatic page screenshots, and remote MCP access.',
      },
      {
        q: 'Do I have to uninstall the widget after launch?',
        a: 'No, though you can remove it anytime. Normal visitors never see the 15.2 KB widget - it stays dormant unless someone visits through your private review link.',
      },
    ],
    relatedCompareSlugs: ['loom-and-email', 'pastel', 'markup-io'],
    relatedUseCaseSlugs: ['web-agencies', 'webflow', 'shopify'],
  },
  {
    slug: 'webflow',
    category: 'platforms',
    badge: 'Webflow',
    name: 'Webflow',
    shortTitle: 'Webflow client feedback',
    title: 'How to collect client feedback on Webflow sites',
    metaTitle: 'Webflow Client Feedback Tool · Pin On-Page Notes | Pinloom',
    metaDescription:
      'Add visual feedback to Webflow staging and custom domains via Custom Code. 15.2 KB script, zero client logins, $19 one-time or $5/month Cloud Pro or $0 MIT self-host.',
    lede: 'Collect pinned notes right on your published .webflow.io staging site or live custom domain - without giving clients Designer access or dealing with proxy overlays that break Webflow interactions.',
    answerSummary:
      'Pinloom collects visual client feedback on Webflow sites with a 15.2 KB Shadow DOM widget pasted into Site Settings Custom Code. Reviewers leave pins on .webflow.io staging or custom domains with zero client logins. Cloud Pro is $19 one-time or $5/month (7-day refund) or $0 MIT self-hosted. Pinloom is MIT open source with fix packets and MCP.',
    installTitle: 'Paste into Webflow Custom Code',
    installNote:
      'Open Webflow → Site settings → Custom code → Head code, paste the snippet below, save, and publish to staging. The widget renders inside a Shadow DOM so Webflow classes, fonts, and GSAP/Interactions stay untouched.',
    installCode: `<!-- Webflow: Site settings -> Custom code -> Head code -->
<script
  src="https://pinloom.morrowoodstudio.dev/widget.js"
  data-pinloom-key="pk_live_your_key"
  defer
></script>`,
    steps: [
      {
        name: 'Add the script in Site Settings',
        text: 'Create a project for your Webflow build in Pinloom, copy the project key, and paste the deferred script into Custom code → Head code in Webflow Site settings.',
      },
      {
        name: 'Publish to your staging or custom domain',
        text: 'Hit Publish in Webflow for your .webflow.io staging URL (or custom domain). Pinloom stays completely invisible to public visitors and loads asynchronously.',
      },
      {
        name: 'Share the review link and clear notes fast',
        text: 'Send clients the private Pinloom link to pin copy, spacing, or responsive tweaks on real breakpoints. Review notes with exact selectors and mark them resolved as you republish.',
      },
    ],
    benefits: [
      {
        title: 'Interactions and CMS pages work natively',
        body: 'Unlike fragile proxy review tools, Pinloom loads directly on your real published Webflow page. Scroll animations, tabs, CMS collections, and custom fonts behave exactly as shipped.',
      },
      {
        title: 'Zero risk of accidental Designer edits',
        body: 'Clients review on the live browser page instead of entering Webflow Designer or Editor mode - no broken grid columns, altered symbols, or stray CMS drafts.',
      },
      {
        title: 'Exact class and breakpoint context',
        body: 'Every pin records the viewport width and exact CSS selector generated by Webflow, so you know immediately whether a spacing note happened on tablet, mobile, or desktop.',
      },
      {
        title: 'Works from staging through post-launch',
        body: 'Test on .webflow.io before launch, keep it active for post-launch QA on the custom domain, and toggle or revoke client review links anytime from Pinloom.',
      },
    ],
    faqs: [
      {
        q: 'Does Pinloom work on Webflow staging (.webflow.io) domains?',
        a: 'Yes. Paste the snippet into Site settings → Custom code → Head code and publish to your .webflow.io staging domain. The exact same script works when you connect a custom domain.',
      },
      {
        q: 'Will the Pinloom widget slow down my Webflow Lighthouse score?',
        a: 'The widget is 15.2 KB gzipped with zero external dependencies and loads with the defer attribute. It stays dormant and mounts no review UI for normal visitors.',
      },
      {
        q: 'Do Webflow CMS items and password-protected pages work?',
        a: 'Yes. Because Pinloom runs inside the visitor’s real browser session rather than an external screenshot proxy, password-protected staging pages and dynamic CMS pages review normally.',
      },
      {
        q: 'Does Pinloom interfere with Webflow CSS or Interactions?',
        a: 'No. The review toolbar and pin markers render inside an isolated Shadow DOM container so none of your Webflow utility classes, resets, or animations conflict with the widget.',
      },
    ],
    relatedCompareSlugs: ['pastel', 'markup-io', 'ruttl'],
    relatedUseCaseSlugs: ['web-agencies', 'freelancers', 'shopify'],
  },
  {
    slug: 'shopify',
    category: 'platforms',
    badge: 'Shopify',
    name: 'Shopify',
    shortTitle: 'Shopify theme feedback',
    title: 'How to collect client feedback on Shopify themes',
    metaTitle: 'Shopify Client Feedback for Preview & Live Themes · Pinloom',
    metaDescription:
      'Collect pinned feedback on Shopify preview and live themes with one deferred script in layout/theme.liquid. Checkout-safe, zero slowdown, zero client logins.',
    lede: 'Let merchants review draft preview themes, product pages, collections, and cart drawers directly on the real storefront - without risking checkout scripts, installing heavy apps, or slowing down conversions.',
    answerSummary:
      'Pinloom adds visual feedback to Shopify preview and live themes via a single 15.2 KB Shadow DOM script in layout/theme.liquid. Merchants pin notes across product, collection, and cart pages with zero client logins. Cloud Pro is $19 one-time or $5/month (7-day refund) or $0 MIT self-hosted. MIT open source with fix packets and MCP.',
    installTitle: 'Add one Liquid-safe tag to layout/theme.liquid',
    installNote:
      'Paste this right before </body> in your draft or live theme’s layout/theme.liquid file. Guarding with request.design_mode keeps the Shopify Theme Editor clean, and Shopify checkout pages stay untouched.',
    installCode: `{%- comment -%} Shopify: layout/theme.liquid (right before </body>) {%- endcomment -%}
{% unless request.design_mode %}
  <script
    src="https://pinloom.morrowoodstudio.dev/widget.js"
    data-pinloom-key="pk_live_your_key"
    defer
  ></script>
{% endunless %}`,
    steps: [
      {
        name: 'Edit layout/theme.liquid in your preview theme',
        text: 'Open Online Store → Themes → Edit code on the draft theme you want reviewed, and paste the deferred snippet right before the closing </body> tag.',
      },
      {
        name: 'Share a Pinloom review link for the storefront',
        text: 'Send merchants your private Pinloom link. They click product cards, swatches, sticky add-to-cart bars, or mobile menus to pin clear notes with no account required.',
      },
      {
        name: 'Patch Liquid sections and close the round',
        text: 'Copy the markdown fix packet into your local theme workflow (or pull notes via MCP on Pro), push updates via Shopify CLI, and resolve notes live for merchant sign-off.',
      },
    ],
    benefits: [
      {
        title: 'Storefront-safe and checkout-safe',
        body: 'Because the script lives in layout/theme.liquid, it stays strictly on storefront templates and never touches Shopify checkout flows or sensitive payment surfaces.',
      },
      {
        title: 'Zero Shopify app bloat or monthly app tax',
        body: 'No App Store embed bundle injecting megabytes of tracking code or inflating merchant monthly app bills. Just one 15.2 KB deferred script you control in version control.',
      },
      {
        title: 'Reviews dynamic states like cart drawers',
        body: 'Merchants can open variant selectors, predictive search, and slide-out cart drawers on the real store and drop pins directly on the exact state they want adjusted.',
      },
      {
        title: 'Pairs cleanly with Shopify CLI & Git',
        body: 'Keep the snippet in your theme repo (or guard it by theme role), pull client notes directly into Claude Code or Cursor over /api/mcp, and resolve items after pushing.',
      },
    ],
    faqs: [
      {
        q: 'Does Pinloom work on unpublished Shopify preview themes?',
        a: 'Yes. Add the snippet to your draft theme’s layout/theme.liquid before </body>. Open the preview URL alongside your private Pinloom review link so merchants review the unpublished build directly.',
      },
      {
        q: 'Does the script load on Shopify checkout pages?',
        a: 'No. Standard storefront layout/theme.liquid code never runs inside Shopify checkout pages, so payment and checkout flows remain completely untouched and compliant.',
      },
      {
        q: 'Will it hurt Shopify Online Store speed scores?',
        a: 'Pinloom is 15.2 KB gzipped, zero-dependency, and loaded with defer. Normal shoppers never load the review interface unless a private review link activates it.',
      },
      {
        q: 'Why wrap the script in unless request.design_mode?',
        a: 'The Liquid request.design_mode guard prevents the script from running inside the Shopify Theme Editor preview iframe, keeping your section customizer fast and uncluttered.',
      },
    ],
    relatedCompareSlugs: ['bugherd', 'pastel', 'feedbucket'],
    relatedUseCaseSlugs: ['webflow', 'wordpress', 'web-agencies'],
  },
  {
    slug: 'wordpress',
    category: 'platforms',
    badge: 'WordPress',
    name: 'WordPress',
    shortTitle: 'WordPress client feedback',
    title: 'WordPress client feedback without heavy plugins',
    metaTitle: 'WordPress Client Feedback Without Heavy Plugins · Pinloom',
    metaDescription:
      'Add visual client feedback to WordPress, Elementor, or Gutenberg with one wp_enqueue_script snippet. No bloated plugin, 15.2 KB widget, zero client logins.',
    lede: 'Skip database-heavy feedback plugins that add admin tables, cron jobs, and styling conflicts. Enqueue one 15.2 KB deferred script in your theme or child theme and review Elementor, Gutenberg, Divi, or custom builds cleanly.',
    answerSummary:
      'Pinloom collects visual client feedback on WordPress sites without installing a heavy plugin, using a 15.2 KB Shadow DOM widget loaded via wp_enqueue_script. Clients leave pinned notes with zero client logins on Elementor, Gutenberg, or classic themes. Cloud Pro is $19 one-time or $5/month (7-day refund) or $0 MIT self-hosted with one curl command or on Cloudflare with fix packets and MCP.',
    installTitle: 'Enqueue cleanly inside functions.php',
    installNote:
      'Add this snippet inside your child theme’s existing functions.php (without adding a second <?php opening tag), or place it in a new wp-content/mu-plugins/pinloom.php file starting with <?php so theme updates never overwrite it. It skips wp-admin and loads deferred in the footer on front-end pages.',
    installCode: `// Add inside your child theme's functions.php (prefix with <?php in a new mu-plugin file)
add_action( 'wp_enqueue_scripts', function () {
  if ( is_admin() || is_customize_preview() ) return;
  wp_enqueue_script(
    'pinloom-widget',
    'https://pinloom.morrowoodstudio.dev/widget.js',
    [],
    null,
    [ 'in_footer' => true, 'strategy' => 'defer' ]
  );
} );

add_filter( 'script_loader_tag', function ( $tag, $handle ) {
  if ( $handle !== 'pinloom-widget' ) return $tag;
  return str_replace( ' src=', ' data-pinloom-key="pk_live_your_key" src=', $tag );
}, 10, 2 );`,
    steps: [
      {
        name: 'Enqueue the Pinloom script in your theme',
        text: 'Create a project for the WordPress site in Pinloom, then add the wp_enqueue_scripts snippet to your child theme’s functions.php or a small mu-plugin.',
      },
      {
        name: 'Clear page caches and open your review link',
        text: 'Purge any caching plugin or CDN cache (Cloudflare, WP Rocket, LiteSpeed), then share the private Pinloom review link with your client - no WordPress login needed.',
      },
      {
        name: 'Update blocks or templates and mark resolved',
        text: 'Read client pins alongside exact selectors and URLs in your studio inbox, edit Gutenberg blocks, Elementor sections, or PHP templates, and resolve notes live.',
      },
    ],
    benefits: [
      {
        title: 'No bloated feedback plugin in wp-admin',
        body: 'Avoid heavy plugins that create extra database tables, hijack the admin bar, or conflict with WooCommerce and security plugins. Just one clean deferred script enqueue.',
      },
      {
        title: 'Works with every WordPress builder',
        body: 'Because the UI sits in an isolated Shadow DOM, it works identically on Gutenberg block themes, Elementor, Divi, Bricks, Beaver Builder, and custom ACF themes.',
      },
      {
        title: 'No WordPress user accounts for clients',
        body: 'Skip creating temporary subscriber or editor accounts just to gather feedback. Reviewers click the private Pinloom link, pin issues, and never touch wp-login.php.',
      },
      {
        title: 'Safe with caching and self-hostable',
        body: 'Normal visitors see nothing even when pages are aggressively cached. And because Pinloom is MIT open source, agencies can self-host the entire backend with one curl command or on Cloudflare.',
      },
    ],
    faqs: [
      {
        q: 'Does Pinloom work with Elementor, Divi, and Gutenberg block themes?',
        a: 'Yes. Pinloom runs in a standard front-end Shadow DOM outside your page builder markup, so it works reliably across Gutenberg, Elementor, Divi, Bricks, and classic PHP themes.',
      },
      {
        q: 'Will caching plugins like WP Rocket or Cloudflare break it?',
        a: 'No. Static page caches serve the deferred <script> tag normally while Pinloom’s review mode activates only from the private review link. Purge cache once after first adding the snippet.',
      },
      {
        q: 'Do clients need a WordPress account to leave notes?',
        a: 'No. Client reviewers never need a WordPress login or Pinloom account. You can keep wp-admin locked down while gathering full visual feedback on staging or live URLs.',
      },
      {
        q: 'What if we prefer a simple wp_footer hook instead of wp_enqueue_script?',
        a: 'That works too. You can echo the deferred <script> tag inside add_action(\'wp_footer\', ...) behind if ( ! is_admin() ). Using wp_enqueue_script is just cleaner for plugin and theme compatibility.',
      },
    ],
    relatedCompareSlugs: ['bugherd', 'marker-io', 'feedbucket', 'usersnap'],
    relatedUseCaseSlugs: ['shopify', 'webflow', 'web-agencies'],
  },
  {
    slug: 'nextjs',
    category: 'platforms',
    badge: 'Next.js',
    name: 'Next.js',
    shortTitle: 'Next.js staging feedback',
    title: 'Client feedback on Next.js staging & preview deployments',
    metaTitle: 'Next.js Staging Feedback Widget & MCP Workflow · Pinloom',
    metaDescription:
      'Drop Pinloom into Next.js app/layout.tsx with next/script. Hydration-safe Shadow DOM widget for Vercel previews plus MCP handoff to Claude Code & Cursor.',
    lede: 'Collect pinned client feedback on every Vercel preview deployment with zero hydration warnings, then pull structured notes with selectors and viewports straight into Claude Code, Cursor, or Codex over MCP.',
    answerSummary:
      'Pinloom integrates into Next.js via next/script in app/layout.tsx with a hydration-safe 15.2 KB Shadow DOM widget and zero client logins. Review Vercel previews directly, then send fix packets or connect Claude Code, Cursor, and Codex over /api/mcp. Cloud Pro is $19 one-time or $5/month (7-day refund) or $0 MIT self-hosted.',
    installTitle: 'Load safely with next/script in app/layout.tsx',
    installNote:
      'Use strategy="afterInteractive" so React hydration completes cleanly with zero mismatches. To keep production completely script-free, conditionally render the entire <Script> element (for example, checking process.env.NEXT_PUBLIC_VERCEL_ENV !== "production").',
    installCode: `// app/layout.tsx
import type { ReactNode } from 'react'
import Script from 'next/script'

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script
          src="https://pinloom.morrowoodstudio.dev/widget.js"
          data-pinloom-key="pk_live_your_key"
          strategy="afterInteractive"
        />
      </body>
    </html>
  )
}`,
    steps: [
      {
        name: 'Add <Script> to your root layout',
        text: 'Drop the Pinloom next/script tag into app/layout.tsx (or pages/_app.tsx) with strategy="afterInteractive" and deploy your preview branch.',
      },
      {
        name: 'Send reviewers one private link for the preview URL',
        text: 'Share the Pinloom link pointing at your Vercel preview or staging domain. Clients pin UI, copy, and responsive issues across client-side routes without creating an account.',
      },
      {
        name: 'Fix directly in Claude Code, Cursor, or Codex',
        text: 'Copy a markdown fix packet or connect /api/mcp on Cloud Pro (or $0 self-hosted MIT) so your agent calls list_notes, get_fix_packet, reply_to_note, and resolve_note right from your repo.',
      },
    ],
    benefits: [
      {
        title: 'Hydration-safe Shadow DOM mounting',
        body: 'Loading with afterInteractive keeps SSR HTML identical to client HTML, and mounting inside an isolated Shadow DOM avoids Tailwind v4 or CSS Module collisions.',
      },
      {
        title: 'Made for App Router & Vercel previews',
        body: 'Pins follow reviewers across soft App Router navigations and record the exact route URL, viewport size, and DOM selector on every preview deployment.',
      },
      {
        title: 'Closed-loop MCP agent workflow',
        body: 'On Pro, connect /api/mcp with a scoped workspace token so Claude Code, Cursor, or Codex reads open client pins, patches components, calls reply_to_note, and calls resolve_note.',
      },
      {
        title: 'Zero bundle bloat & MIT open source',
        body: 'Pinloom loads outside your Next.js JS bundle as a 15.2 KB deferred script. Audit the full source or self-host with one curl command or on Cloudflare anytime.',
      },
    ],
    faqs: [
      {
        q: 'Will Pinloom cause React hydration errors in Next.js App Router?',
        a: 'No. Because next/script with strategy="afterInteractive" injects the script after hydration finishes, SSR and initial client markup match identically. Pinloom also renders strictly inside its own Shadow DOM.',
      },
      {
        q: 'Can I restrict Pinloom to Vercel preview or staging environments?',
        a: 'Yes. Conditionally render the entire <Script> element - for example, wrapping it in process.env.NEXT_PUBLIC_VERCEL_ENV !== "production" (or checking a staging-only env flag before rendering <Script>) - so widget.js is never loaded in production.',
      },
      {
        q: 'How does the Next.js + MCP coding agent workflow work?',
        a: 'On Pro, generate a scoped token in Settings → API keys and add https://pinloom.morrowoodstudio.dev/api/mcp to Claude Code, Cursor, or Codex. Your agent uses list_projects, list_notes, get_fix_packet, reply_to_note, and resolve_note.',
      },
      {
        q: 'Does Pinloom replace local developer toolbars like Agentation?',
        a: 'They complement each other well. Use a local dev toolbar when annotating localhost for yourself; use Pinloom when sending live preview deployments to clients and collecting feedback in a shared studio inbox.',
      },
    ],
    relatedCompareSlugs: ['agentation', 'marker-io', 'userback', 'usersnap'],
    relatedUseCaseSlugs: ['web-agencies', 'freelancers', 'webflow'],
  },
]

export function getUseCase(slug: string): UseCase | undefined {
  return useCases.find((item) => item.slug === slug)
}
