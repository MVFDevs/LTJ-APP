import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { syncOutbox } from '@/lib/offline'

export function OutboxSync() {
  const queryClient = useQueryClient()

  useEffect(() => {
    let running = false
    let mounted = true

    async function run() {
      if (running || !navigator.onLine) return
      running = true

      try {
        const result = await syncOutbox()
        if (!mounted) return

        if (result.synced > 0) {
          toast.success(
            `${result.synced} report${result.synced === 1 ? '' : 's'} sincronizado${result.synced === 1 ? '' : 's'}`,
          )
          void queryClient.invalidateQueries({ queryKey: ['reports'] })
          void queryClient.invalidateQueries({ queryKey: ['reports-count'] })
        }

        if (result.conflicts > 0) {
          toast.warning(
            `${result.conflicts} report${result.conflicts === 1 ? '' : 's'} con conflicto de N° de boleta`,
            { description: 'Revisa los pendientes en Reports.' },
          )
        }
      } finally {
        running = false
      }
    }

    const handler = () => {
      void run()
    }

    window.addEventListener('online', handler)
    window.addEventListener('focus', handler)
    void run()

    return () => {
      mounted = false
      window.removeEventListener('online', handler)
      window.removeEventListener('focus', handler)
    }
  }, [queryClient])

  return null
}
