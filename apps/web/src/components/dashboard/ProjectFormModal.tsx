import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'

import {
  ApiError,
  createProject,
  errorMessage,
  updateProject,
  type ProjectSummary,
} from '../../lib/dashboard-client'
import { normalizeSiteUrl, validateSiteUrl } from './format'
import { ActionButton, Field, InlineNotice, Modal } from './ui'

type ProjectFormModalProps = {
  open: boolean
  mode: 'create' | 'edit'
  project?: Pick<ProjectSummary, 'id' | 'name' | 'siteUrl'> | null
  onClose: () => void
  onSaved: (project: ProjectSummary) => void
}

export function ProjectFormModal(props: ProjectFormModalProps) {
  if (!props.open) return null
  return (
    <ProjectFormModalInner
      key={`${props.mode}:${props.project?.id ?? 'new'}`}
      mode={props.mode}
      project={props.project}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  )
}

function ProjectFormModalInner({
  mode,
  project,
  onClose,
  onSaved,
}: Omit<ProjectFormModalProps, 'open'>) {
  const formId = useId()
  const nameId = useId()
  const urlId = useId()
  const [name, setName] = useState(() => (mode === 'edit' ? (project?.name ?? '') : ''))
  const [siteUrl, setSiteUrl] = useState(() => (mode === 'edit' ? (project?.siteUrl ?? '') : ''))
  const [nameError, setNameError] = useState<string | null>(null)
  const [urlError, setUrlError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [upgrade, setUpgrade] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const cleanName = name.trim()
    const cleanUrl = normalizeSiteUrl(siteUrl)
    const nextNameError = cleanName.length < 2 ? 'Give the project a short name.' : null
    const nextUrlError = validateSiteUrl(siteUrl)
    setNameError(nextNameError)
    setUrlError(nextUrlError)
    setFormError(null)
    setUpgrade(false)
    if (nextNameError || nextUrlError) return

    setSaving(true)
    try {
      const saved =
        mode === 'edit' && project
          ? await updateProject(project.id, { name: cleanName, siteUrl: cleanUrl })
          : await createProject({ name: cleanName, siteUrl: cleanUrl })
      onSaved(saved)
    } catch (error) {
      const isLimit = error instanceof ApiError && (error.status === 402 || error.upgrade)
      setUpgrade(isLimit)
      setFormError(
        isLimit
          ? errorMessage(error, 'You have reached the project limit on your plan.')
          : errorMessage(error, 'We could not save the project. Try again.'),
      )
    } finally {
      setSaving(false)
    }
  }

  const isEdit = mode === 'edit'

  return (
    <Modal
      open
      onClose={() => {
        if (!saving) onClose()
      }}
      title={isEdit ? 'Edit project' : 'New project'}
      description={
        isEdit
          ? 'Update the name or site URL. Allowed origins follow the site URL until you customize them.'
          : 'Add the site you want to review with a client. You can change these later.'
      }
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" form={formId} variant="primary" loading={saving}>
            {isEdit ? 'Save changes' : 'Create project'}
          </ActionButton>
        </>
      }
    >
      <form id={formId} className="d-form" onSubmit={handleSubmit} noValidate>
        <Field label="Project name" htmlFor={nameId} error={nameError} hint="Your team sees this. Clients never do.">
          <input
            id={nameId}
            className="d-input"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (nameError) setNameError(null)
            }}
            placeholder="Acme Studio site"
            autoComplete="off"
            maxLength={80}
            disabled={saving}
            data-autofocus
            aria-invalid={nameError ? true : undefined}
          />
        </Field>

        <Field
          label="Site URL"
          htmlFor={urlId}
          error={urlError}
          hint="The live site where you will paste the Pinloom script."
        >
          <input
            id={urlId}
            className="d-input"
            type="url"
            inputMode="url"
            value={siteUrl}
            onChange={(event) => {
              setSiteUrl(event.target.value)
              if (urlError) setUrlError(null)
            }}
            placeholder="https://acme.com"
            autoComplete="url"
            disabled={saving}
            aria-invalid={urlError ? true : undefined}
          />
        </Field>

        {formError ? (
          upgrade ? (
            <InlineNotice
              tone="upgrade"
              title="Project limit reached"
              action={
                <Link to="/app/settings" search={{ tab: 'billing' }} className="d-btn d-btn-primary d-btn-sm">
                  See plans
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              }
            >
              {formError} Upgrade your plan to add more sites.
            </InlineNotice>
          ) : (
            <InlineNotice tone="error">{formError}</InlineNotice>
          )
        ) : null}
      </form>
    </Modal>
  )
}
