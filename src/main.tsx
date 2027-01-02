import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'
import './styles/brand.css'
import './styles/architecture.css'
import './styles/utilities.css'
import './styles/consistency.css'
import './styles/page-transitions.css'
import './styles/theme.css'

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
