import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './toastContext'
import './ToastProvider.css'

// Small message at the bottom of the screen, like the design's toast().
//   const toast = useToast()
//   toast('Account suspended.', 'ok')   // 'ok' = green, 'err' = red, none = maroon
export function ToastProvider({ children }) {
  const [item, setItem] = useState(null)
  const timer = useRef(null)

  const toast = useCallback((message, type = '') => {
    clearTimeout(timer.current)
    setItem({ message, type, id: Date.now() })
    timer.current = setTimeout(() => setItem(null), 3800)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {item && (
        <div
          key={item.id}
          className={`toast ${item.type}`}
          role={item.type === 'err' ? 'alert' : 'status'}
        >
          {item.message}
        </div>
      )}
    </ToastContext.Provider>
  )
}