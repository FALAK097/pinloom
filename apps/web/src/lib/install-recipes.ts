export type PlatformRecipe = {
  id: string
  label: string
  where: string
  steps: string[]
}

export const PLATFORM_RECIPES: PlatformRecipe[] = [
  {
    id: 'wordpress',
    label: 'WordPress',
    where: 'WPCode Header & Footer (or child theme)',
    steps: [
      'Install the free WPCode plugin, then open Code Snippets → Header & Footer.',
      'Paste the snippet into the Footer box and save. WPCode prints the script tag as-is.',
      'Purge your page cache and exclude widget.js from “Delay JavaScript execution” or JS combine/minify.',
    ],
  },
  {
    id: 'webflow',
    label: 'Webflow',
    where: 'Site settings → Custom code → Footer code',
    steps: [
      'Open Site settings → Custom code and paste the snippet into Footer code (before </body>).',
      'Save changes, then publish the site - custom code does not run in the Designer canvas.',
      'Test the published URL in a private window and make sure your plan allows custom code.',
    ],
  },
  {
    id: 'framer',
    label: 'Framer',
    where: 'Project Settings → Custom Code → End of body',
    steps: [
      'Open Project Settings → Custom Code, add a script named Pinloom, and paste the snippet.',
      'Choose placement “End of body” and apply it to all pages.',
      'Publish, then open the live site in a private window - Custom Code does not run in preview.',
    ],
  },
  {
    id: 'shopify',
    label: 'Shopify',
    where: 'Online Store → Themes → Edit code → theme.liquid',
    steps: [
      'Duplicate your theme first, then open Edit code → Layout → theme.liquid.',
      'Paste the snippet right before </body> and save. Checkout pages are not editable this way.',
      'Test the storefront in a private window; theme updates can overwrite manual code edits.',
    ],
  },
  {
    id: 'squarespace',
    label: 'Squarespace',
    where: 'Code Injection → Footer',
    steps: [
      'Open Pages → Custom Code → Code Injection (requires Core, Plus, Advanced, or legacy Business).',
      'Paste the snippet into the Footer field and save.',
      'Test at least two live pages in a private window; checkout pages do not support code injection.',
    ],
  },
  {
    id: 'wix',
    label: 'Wix',
    where: 'Settings → Development & integrations → Custom Code',
    steps: [
      'Open Custom Code → Add Custom Code, paste the snippet, and choose All pages.',
      'Place it in Body - end, apply, and publish the site (custom code does not run in the editor).',
      'Test the connected live domain in a private window.',
    ],
  },
  {
    id: 'nextjs',
    label: 'Next.js',
    where: 'app/layout.tsx with next/script',
    steps: [
      'Import Script from “next/script” and render it inside the root layout body with strategy="afterInteractive".',
      'Pass src and data-pinloom-key, and keep it in the root layout so it persists across route changes.',
      'Allow the Pinloom script origin in your CSP and test on a production or preview build.',
    ],
  },
  {
    id: 'custom',
    label: 'HTML / other',
    where: 'Before the closing </body> tag',
    steps: [
      'Paste the snippet immediately before </body> on every page you want reviewed.',
      'Publish or deploy the site, then reload the live page.',
      'If the script is in a template partial, confirm it is included on all pages.',
    ],
  },
]

export function recipeForPlatform(platform: string): PlatformRecipe {
  return PLATFORM_RECIPES.find((recipe) => recipe.id === platform) ?? PLATFORM_RECIPES[PLATFORM_RECIPES.length - 1]!
}
