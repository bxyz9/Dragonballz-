import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

document.addEventListener('touchstart', e => {
  if (e.target.closest('#root')) e.preventDefault()
}, { passive: false })
document.addEventListener('touchmove', e => {
  e.preventDefault()
}, { passive: false })

ReactDOM.createRoot(document.getElementById('root')).render(<App />)
