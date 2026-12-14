import {useEffect, useMemo, useState} from 'react'
import {TrashIcon} from '@sanity/icons/Trash'
import {useToast} from '@sanity/ui/toast'
import {useClient, type DocumentActionComponent} from 'sanity'
import {loadPlan, toBatches, type CascadeType, type Plan} from './cascadePlan'

/**
 * Replaces "Delete" on crafts and workshops.
 *   workshop → the workshop and all its products
 *   craft    → the craft, all its workshops and all their products
 * Everything goes in ONE transaction (see toBatches), so a failure leaves the data exactly as it was.
 */
export const cascadeDelete: DocumentActionComponent = ({id, type, onComplete}) => {
  const base = useClient({apiVersion: '2024-01-01'})
  const client = useMemo(() => base.withConfig({perspective: 'raw'}), [base]) // raw = sees drafts and release versions too
  const toast = useToast()
  const kind = type as CascadeType
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [failed, setFailed] = useState(false)

  const read = useMemo(
    () =>
      <T,>(query: string, params: Record<string, unknown>) =>
        client.fetch<T>(query, params),
    [client],
  )

  // count what will be deleted while the confirmation is open
  useEffect(() => {
    if (!open) return
    let alive = true
    setPlan(null)
    setFailed(false)
    loadPlan(read, kind, id)
      .then((p) => alive && setPlan(p))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [open, read, kind, id])

  const close = () => {
    setOpen(false)
    onComplete()
  }

  const run = async () => {
    setBusy(true)
    try {
      // read again right before deleting: anything added since the dialog opened is included, so nothing is orphaned
      const fresh = await loadPlan(read, kind, id)
      for (const batch of toBatches(fresh)) {
        const tx = client.transaction()
        batch.forEach((docId) => tx.delete(docId))
        await tx.commit()
      }
      const {startups, products} = fresh.counts
      toast.push({
        status: 'success',
        title: kind === 'craft' ? 'Craft deleted' : 'Workshop deleted',
        description: kind === 'craft' ? `${startups} workshop(s) and ${products} product(s) were deleted too.` : `${products} product(s) were deleted too.`,
      })
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Nothing was deleted',
        description: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        closable: true,
        duration: 12000,
      })
    } finally {
      setBusy(false)
      close()
    }
  }

  const what = plan
    ? kind === 'craft'
      ? `${plan.counts.startups} workshop(s) and ${plan.counts.products} product(s)`
      : `${plan.counts.products} product(s)`
    : ''

  return {
    label: kind === 'craft' ? 'Delete craft + workshops + products' : 'Delete workshop + products',
    icon: TrashIcon,
    tone: 'critical',
    disabled: busy,
    onHandle: () => setOpen(true),
    dialog:
      open &&
      (plan
        ? {
            type: 'confirm' as const,
            tone: 'critical' as const,
            message: `This permanently deletes this ${kind} and its ${what}, including unpublished drafts. It cannot be undone.`,
            onCancel: close,
            onConfirm: run,
          }
        : {
            type: 'dialog' as const,
            header: failed ? 'Could not check what would be deleted' : 'Checking…',
            content: failed ? 'Please close this and try again.' : 'Counting the workshops and products that belong to it.',
            onClose: close,
          }),
  }
}
