import { useEffect } from 'react'

const PRODUCT_NAME = 'Load Studio'

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | ${PRODUCT_NAME}`
  }, [title])
}
