import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Check, ChevronDown, ClipboardCopy } from 'lucide-react'
import { useState } from 'react'

import { askAiHref, askAiProviders, buildAskAiPrompt, type AskAiProvider } from '../lib/ask-ai'
import { SectionBand } from './Container'

export function AskAiSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const prompt = buildAskAiPrompt()

  function copyPrompt(message: string, id: string) {
    if (!navigator.clipboard?.writeText) {
      setStatus('Copy is not available in this browser. Select the question under “What will it ask?” to copy it.')
      return
    }
    navigator.clipboard
      .writeText(prompt)
      .then(() => {
        setCopiedId(id)
        setStatus(message)
        window.setTimeout(() => {
          setCopiedId((current) => (current === id ? null : current))
        }, 2400)
      })
      .catch(() => {
        setStatus('Could not copy automatically. Open “What will it ask?” and copy the question manually.')
      })
  }

  function handleProviderClick(provider: AskAiProvider) {
    if (provider.behavior !== 'copy') return
    copyPrompt(`Copied the question — paste it into ${provider.label}.`, provider.id)
  }

  return (
    <SectionBand id="ask-ai" className="ask-ai-section" aria-labelledby="ask-ai-title">
      <div className="ask-ai-grid">
        <div className="ask-ai-intro">
          <p className="ask-ai-eyebrow">An outside opinion</p>
          <h2 id="ask-ai-title" className="ask-ai-title">
            Don’t just take our word for it.
          </h2>
          <p className="ask-ai-lede">
            Ask the AI you already use if Pinloom fits your client feedback workflow. We’ll give it
            the facts, not a sales pitch.
          </p>
        </div>

        <div className="ask-ai-panel">
          <div className="ask-ai-links">
            {askAiProviders.map((provider) => {
              const isCopied = copiedId === provider.id
              return (
                <a
                  key={provider.id}
                  href={askAiHref(provider, prompt)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ask-ai-card"
                  aria-label={
                    provider.behavior === 'copy'
                      ? `Copy question and open ${provider.label} in a new tab`
                      : `Ask ${provider.label} about Pinloom (opens a new tab)`
                  }
                  onClick={() => handleProviderClick(provider)}
                >
                  <img src={provider.icon} alt="" width={32} height={32} aria-hidden="true" />
                  <span>{provider.label}</span>
                  {isCopied ? (
                    <Check size={19} strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={20} strokeWidth={1.8} aria-hidden="true" />
                  )}
                </a>
              )
            })}
          </div>

          <p className="ask-ai-note">
            ChatGPT and Perplexity open with the question. Claude and Gemini copy it for you to
            paste. Sign-in and prompt support vary.
          </p>

          <output className="ask-ai-copy-status" aria-live="polite">
            {status}
          </output>

          <details className="ask-ai-details">
            <summary>
              <span>What will it ask?</span>
              <ChevronDown size={18} strokeWidth={1.8} aria-hidden="true" />
            </summary>
            <p>{prompt}</p>
            <button
              type="button"
              className="ask-ai-copy-btn"
              onClick={() => copyPrompt('Copied the question to your clipboard.', 'details')}
            >
              {copiedId === 'details' ? (
                <Check size={14} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ClipboardCopy size={14} strokeWidth={2} aria-hidden="true" />
              )}
              {copiedId === 'details' ? 'Copied' : 'Copy question'}
            </button>
          </details>

          <p className="ask-ai-caveat">
            AI can get details wrong. Check the{' '}
            <Link to="/agents">current docs</Link> or{' '}
            <a href="/llms-full.txt">llms-full.txt</a> before deciding.
          </p>
        </div>
      </div>
    </SectionBand>
  )
}
