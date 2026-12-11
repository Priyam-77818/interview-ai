import { useEffect } from "react"
import { RouterProvider } from "react-router"
import { router } from "./app.routes.jsx"
import { AuthProvider } from "./features/auth/auth.context.jsx"
import { InterviewProvider } from "./features/interview/interview.context.jsx"
import { ToastProvider } from "./components/Toast.jsx"
import { pingBackend } from "./features/interview/services/interview.api.js"

function App() {
  useEffect(() => {
    // Wake the Render backend as early as possible so it's ready by the time
    // the user navigates to a page that needs data.
    pingBackend()
  }, [])

  return (
    <ToastProvider>
      <AuthProvider>
        <InterviewProvider>
          <RouterProvider router={router} />
        </InterviewProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
