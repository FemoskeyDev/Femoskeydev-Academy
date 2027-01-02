import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppLoader } from '../components/ui/AppLoader'
import { AcademyLoader } from '../pages/AcademyPage/AcademyLoader'
import { academyRoutes, routeConfig } from './routeConfig'

const isAcademy = window.location.hostname.startsWith('academy.')
const router = createBrowserRouter(isAcademy ? academyRoutes : routeConfig)
export function AppRouter() {
  const [showLoader, setShowLoader] = useState(true)
  // The Academy's loader uncovers the page while its mascot is still moving into place.
  const [covered, setCovered] = useState(true)
  const dismiss = () => { setCovered(false); setShowLoader(false) }
  return <><div inert={covered} aria-hidden={covered}><RouterProvider router={router}/></div>
    {showLoader && (isAcademy ? <AcademyLoader onReveal={() => setCovered(false)} onDismiss={dismiss}/> : <AppLoader onDismiss={dismiss}/>)}</>
}
