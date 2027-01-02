# Pinloom onboarding v2 - demo assets

Recorded locally against the real app (Cloud paywall mode) for the onboarding PR.

## Walkthrough

- [Watch the MP4](onboarding-demo.mp4) - 27 seconds, 1440x900, H.264 Main + AAC, suitable for X
- [WebM fallback](onboarding-demo.webm)
- [Animated GIF preview](onboarding-demo.gif)

## Flow captured

1. Sign up and verify email OTP
2. Optional profile questions, including "How did you hear about Pinloom?"
3. Studio workspace setup (name + optional first site)
4. Provisional API key + MCP client snippets (Claude Code, Cursor, Codex)
5. Plan choice: $19 one-time or $5/month, 7-day full refund policy
6. Server-verified payment activation
7. Automatic first project creation and project setup screen
8. Locked workspace state after a simulated refund/churn
9. Mobile layout of the first onboarding step

All surfaces use Pinloom's light Warm Stone + Pin Vermilion design tokens. There are no dark theme surfaces in the flow.

## Screenshots

| Screen | Image |
| --- | --- |
| Signup | [01-signup.png](01-signup.png) |
| Questions | [02-questions.png](02-questions.png) |
| Questions answered | [03-questions-answered.png](03-questions-answered.png) |
| Workspace setup | [04-workspace.png](04-workspace.png) |
| Provisional agent key | [05-agent-key.png](05-agent-key.png) |
| Plan choice | [06-plan.png](06-plan.png) |
| Payment verification | [07-verifying.png](07-verifying.png) |
| Workspace unlocked | [08-complete.png](08-complete.png) |
| First project ready | [09-project-ready.png](09-project-ready.png) |
| Churned / locked state | [10-locked-workspace.png](10-locked-workspace.png) |
| Mobile | [11-mobile-questions.png](11-mobile-questions.png) |

The checkout redirect and payment confirmation were simulated locally for the recording; the paywall enforcement, provisional-token blocking, onboarding persistence, project creation, and locked states are the real server behavior.
