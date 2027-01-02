import { Outlet, ScrollRestoration } from 'react-router-dom'
import { SkipLink } from './SkipLink'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'
import { useSectionSurfaceTransitions } from '../../hooks/useSectionSurfaceTransitions'
import { usePageTransitions } from '../../hooks/usePageTransitions'
import { useEdgeFlare } from '../../features/edge-flare/useEdgeFlare'
/** `academy` is the layout at the Academy's own address, whose page ends with its own footer. */
export function SiteLayout({ academy = false }: { academy?: boolean }) {
  usePageTransitions()
  useEdgeFlare()
  const surfaceRef = useSectionSurfaceTransitions()
  return <div ref={surfaceRef} id="top" className="site-shell"><SkipLink/><SiteHeader academy={academy}/><main id="main-content" tabIndex={-1}><Outlet/></main>{!academy && <SiteFooter/>}<ScrollRestoration/></div>
}
