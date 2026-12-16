import { useEffect } from 'react'
import { useLang } from './i18n'

type Meta = {
  title: string
  description: string
  path?: string
}

const SITE_URL = 'https://konnach-tn.vercel.app'

function setMeta(selector: string, attribute: 'content' | 'href', value: string) {
  let element = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector)
  if (!element) {
    element = selector.includes('link') ? document.createElement('link') : document.createElement('meta')
    if (selector.includes('property=')) {
      element.setAttribute('property', selector.split('"')[1] ?? '')
    } else if (selector.includes('name=')) {
      element.setAttribute('name', selector.split('"')[1] ?? '')
    } else {
      element.setAttribute('rel', 'canonical')
    }
    document.head.appendChild(element)
  }
  element.setAttribute(attribute, value)
}

/** Keeps title, description, Open Graph and canonical in sync with the route. */
export function usePageMeta({ title, description, path = '/' }: Meta) {
  const { lang } = useLang()

  useEffect(() => {
    document.title = title
    const url = `${SITE_URL}${path}`

    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:title"]', 'content', title)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:url"]', 'content', url)
    setMeta('meta[property="og:locale"]', 'content', lang === 'ar' ? 'ar_TN' : 'fr_TN')
    setMeta('link[rel="canonical"]', 'href', url)
  }, [title, description, path, lang])
}
