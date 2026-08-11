import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import UserContext from './context/UserContext.jsx'
import CaptianContext from './context/CaptianContext.jsx'
import SocketContext from './context/SocketContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SocketContext>
      <CaptianContext>
        <UserContext>
          <App />
        </UserContext>
      </CaptianContext>
    </SocketContext>
  </StrictMode>,
)
