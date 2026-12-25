import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './theme.css'   // ← load once, globally, before any page-level CSS

ReactDOM.createRoot(document.getElementById('app')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
