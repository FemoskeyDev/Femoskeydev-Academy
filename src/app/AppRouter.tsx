import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { academy } from '../data/seo'
import { startTheme } from '../features/theme/theme'
import { AppLoader } from '../components/ui/AppLoader'
import { AcademyLoader } from '../pages/AcademyPage/AcademyLoader'
import { academyRoutes, routeConfig } from './routeConfig'

const { hostname, pathname } = window.location
const atAcademy = hostname.startsWith('academy.')
/** The staging site has one address, so the Academy is previewed there at /academy-home. */
const previewing = !atAcademy && !/^(www\.)?femoskeydev\.com$/.test(hostname) && pathname.startsWith(academy.file)
const isAcademy = atAcademy || previewing
if (isAcademy) startTheme()
const router = createBrowserRouter(isAcademy ? academyRoutes : routeConfig, previewing ? { basename: academy.file } : undefined)
export function AppRouter() {
  const [showLoader, setShowLoader] = useState(true)
  // The Academy's loader uncovers the page while its mascot is still moving into place.
  const [covered, setCovered] = useState(true)
  const dismiss = () => { setCovered(false); setShowLoader(false) }
  return <><div inert={covered} aria-hidden={covered}><RouterProvider router={router}/></div>
    {showLoader && (isAcademy ? <AcademyLoader onReveal={() => setCovered(false)} onDismiss={dismiss}/> : <AppLoader onDismiss={dismiss}/>)}</>
}
