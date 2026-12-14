import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "leaflet/dist/leaflet.css";
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'
import { WniDataProvider } from './context/WniDataContext.jsx'
import ToastContainer from './components/common/ToastContainer.jsx'
import { queryClient } from './utils/queryClient.js'

import { QueryClientProvider } from "@tanstack/react-query";
// pasang provider global dulu supaya halaman bisa pakai sesi, bahasa, cache, dan notifikasi.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <WniDataProvider>
              <App />
              <ToastContainer />
            </WniDataProvider>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </StrictMode>,
)


