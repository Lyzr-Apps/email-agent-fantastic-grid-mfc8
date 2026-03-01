'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiMail, FiLoader, FiCheck, FiCheckCircle, FiAlertCircle, FiUser, FiAtSign, FiFileText, FiList, FiSend, FiRefreshCw } from 'react-icons/fi'

const AGENT_ID = '69a43211b36e375da0325e8b'

const EMAIL_TYPES = ['Meeting Request', 'Update', 'Proposal', 'Follow-up', 'General'] as const

interface EmailDraft {
  email_to: string
  email_subject: string
  email_body: string
  status: string
  message: string
}

interface FormData {
  recipientName: string
  recipientEmail: string
  subject: string
  keyPoints: string
}

const SAMPLE_FORM: FormData = {
  recipientName: 'Sarah Johnson',
  recipientEmail: 'sarah@company.com',
  subject: 'Q3 Budget Review Meeting',
  keyPoints: 'Discuss timeline for Q3 deliverables, confirm attendees from marketing and finance, attach updated agenda, review last quarter performance metrics',
}

const SAMPLE_DRAFT: EmailDraft = {
  email_to: 'sarah@company.com',
  email_subject: 'Q3 Budget Review Meeting - Schedule Confirmation',
  email_body: 'Dear Sarah,\n\nI hope this message finds you well. I am writing to schedule a meeting to review our Q3 budget and discuss the timeline for upcoming deliverables.\n\nI would like to cover the following items during our discussion:\n\n- Timeline for Q3 deliverables\n- Confirmation of attendees from marketing and finance teams\n- Review of the updated agenda\n- Analysis of last quarter performance metrics\n\nCould you please let me know your availability this week or next? I will ensure the relevant documents are shared ahead of time.\n\nThank you for your time, and I look forward to our discussion.\n\nBest regards',
  status: 'success',
  message: 'Email draft has been saved to your Gmail drafts folder.',
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function HeaderBar() {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center shadow-md">
          <FiMail className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold font-serif text-foreground tracking-tight">Email Draft Assistant</h1>
          <p className="text-xs text-muted-foreground">Compose professional emails in seconds</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-50 border border-green-200">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        <span className="text-xs font-medium text-green-700">Connected</span>
      </div>
    </div>
  )
}

function EmailTypeSelector({ selected, onSelect, disabled }: { selected: string; onSelect: (t: string) => void; disabled: boolean }) {
  return (
    <div className="mb-5">
      <label className="block text-sm font-medium text-foreground mb-2">Email Type</label>
      <div className="flex flex-wrap gap-2">
        {EMAIL_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(type)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border ${selected === type ? 'bg-primary text-primary-foreground border-primary shadow-md' : 'bg-secondary text-secondary-foreground border-border hover:bg-muted'} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  )
}

function FormField({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="flex items-center gap-1.5 text-sm font-medium text-foreground mb-1.5">
        <span className="text-muted-foreground">{icon}</span>
        {label}
      </label>
      {children}
    </div>
  )
}

function DraftPreview({ draft, onReset }: { draft: EmailDraft; onReset: () => void }) {
  return (
    <div className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-lg border border-border bg-card shadow-md overflow-hidden">
        <div className="px-5 py-3 bg-secondary/60 border-b border-border flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">Draft Preview</span>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 border border-green-200">
            <FiCheckCircle className="w-3.5 h-3.5 text-green-600" />
            <span className="text-xs font-medium text-green-700">Saved to Drafts</span>
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide min-w-[60px] pt-0.5">To:</span>
            <span className="text-sm text-foreground">{draft?.email_to ?? ''}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide min-w-[60px] pt-0.5">Subject:</span>
            <span className="text-sm font-medium text-foreground">{draft?.email_subject ?? ''}</span>
          </div>
          <div className="border-t border-border pt-3">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide block mb-2">Body:</span>
            <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap bg-background/50 rounded-lg p-4 border border-border/50">
              {draft?.email_body ?? ''}
            </div>
          </div>
          {draft?.message && (
            <div className="flex items-center gap-2 pt-2 text-sm text-muted-foreground">
              <FiCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
              <span>{draft.message}</span>
            </div>
          )}
        </div>
      </div>
      <button
        onClick={onReset}
        className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-secondary text-secondary-foreground text-sm font-medium hover:bg-muted transition-colors duration-200"
      >
        <FiRefreshCw className="w-4 h-4" />
        Draft Another Email
      </button>
    </div>
  )
}

function AgentStatus({ active }: { active: boolean }) {
  return (
    <div className="mt-6 rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FiMail className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Email Draft Agent</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${active ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
          <span className="text-xs text-muted-foreground">{active ? 'Processing...' : 'Ready'}</span>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  const [emailType, setEmailType] = useState('General')
  const [formData, setFormData] = useState<FormData>({ recipientName: '', recipientEmail: '', subject: '', keyPoints: '' })
  const [loading, setLoading] = useState(false)
  const [draft, setDraft] = useState<EmailDraft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)

  const handleToggleSample = () => {
    const next = !showSample
    setShowSample(next)
    if (next) {
      setFormData(SAMPLE_FORM)
      setEmailType('Meeting Request')
      setDraft(SAMPLE_DRAFT)
      setError(null)
    } else {
      setFormData({ recipientName: '', recipientEmail: '', subject: '', keyPoints: '' })
      setEmailType('General')
      setDraft(null)
      setError(null)
    }
  }

  const canSubmit = formData.recipientName.trim() && isValidEmail(formData.recipientEmail) && formData.subject.trim() && formData.keyPoints.trim() && !loading

  const handleSubmit = async () => {
    if (!canSubmit) return
    setLoading(true)
    setError(null)
    setDraft(null)

    try {
      const message = `Email Type: ${emailType}\nRecipient Name: ${formData.recipientName}\nRecipient Email: ${formData.recipientEmail}\nSubject/Purpose: ${formData.subject}\nKey Points: ${formData.keyPoints}`
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const data = result?.response?.result
        setDraft({
          email_to: data?.email_to ?? formData.recipientEmail,
          email_subject: data?.email_subject ?? formData.subject,
          email_body: data?.email_body ?? '',
          status: data?.status ?? 'success',
          message: data?.message ?? 'Draft created successfully.',
        })
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to create email draft. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFormData({ recipientName: '', recipientEmail: '', subject: '', keyPoints: '' })
    setEmailType('General')
    setDraft(null)
    setError(null)
    setShowSample(false)
  }

  const emailInvalid = formData.recipientEmail.length > 0 && !isValidEmail(formData.recipientEmail)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
          <div className="flex items-center justify-end mb-4">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span className="text-xs font-medium text-muted-foreground">Sample Data</span>
              <button
                type="button"
                role="switch"
                aria-checked={showSample}
                onClick={handleToggleSample}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${showSample ? 'bg-primary' : 'bg-muted'}`}
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${showSample ? 'translate-x-4.5' : 'translate-x-1'}`} />
              </button>
            </label>
          </div>

          <div className="rounded-lg border border-border bg-card shadow-md p-6 sm:p-8">
            <HeaderBar />

            <EmailTypeSelector selected={emailType} onSelect={setEmailType} disabled={loading} />

            <div className="space-y-0">
              <FormField label="Recipient Name" icon={<FiUser className="w-3.5 h-3.5" />}>
                <input
                  type="text"
                  disabled={loading}
                  placeholder="e.g. Sarah Johnson"
                  value={formData.recipientName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, recipientName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </FormField>

              <FormField label="Recipient Email" icon={<FiAtSign className="w-3.5 h-3.5" />}>
                <input
                  type="email"
                  disabled={loading}
                  placeholder="e.g. sarah@company.com"
                  value={formData.recipientEmail}
                  onChange={(e) => setFormData((prev) => ({ ...prev, recipientEmail: e.target.value }))}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${emailInvalid ? 'border-destructive bg-red-50/50 focus:border-destructive' : 'border-border bg-background text-foreground focus:border-primary'}`}
                />
                {emailInvalid && (
                  <p className="mt-1 text-xs text-destructive">Please enter a valid email address.</p>
                )}
              </FormField>

              <FormField label="Subject / Purpose" icon={<FiFileText className="w-3.5 h-3.5" />}>
                <input
                  type="text"
                  disabled={loading}
                  placeholder="e.g. Q3 Budget Review Meeting"
                  value={formData.subject}
                  onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </FormField>

              <FormField label="Key Points" icon={<FiList className="w-3.5 h-3.5" />}>
                <textarea
                  disabled={loading}
                  placeholder="e.g. Discuss timeline, confirm attendees, attach agenda"
                  rows={3}
                  value={formData.keyPoints}
                  onChange={(e) => setFormData((prev) => ({ ...prev, keyPoints: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary transition-colors resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </FormField>
            </div>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold shadow-md hover:opacity-90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <FiLoader className="w-4 h-4 animate-spin" />
                  Drafting...
                </>
              ) : (
                <>
                  <FiSend className="w-4 h-4" />
                  Draft Email
                </>
              )}
            </button>

            {error && (
              <div className="mt-4 flex items-start gap-3 p-4 rounded-lg border border-destructive/30 bg-red-50/60">
                <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-destructive font-medium">Failed to create draft</p>
                  <p className="text-xs text-destructive/80 mt-1">{error}</p>
                  <button
                    onClick={handleSubmit}
                    disabled={!canSubmit}
                    className="mt-2 px-3 py-1.5 text-xs font-medium rounded-md bg-destructive text-destructive-foreground hover:opacity-90 transition-colors disabled:opacity-50"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {draft && <DraftPreview draft={draft} onReset={handleReset} />}
          </div>

          <AgentStatus active={loading} />
        </div>
      </div>
    </ErrorBoundary>
  )
}
