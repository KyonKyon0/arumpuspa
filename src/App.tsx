import { Toaster } from "./components/ui/Toaster"
import { AppRouter } from "./router"

export function App() {
  return (
    <>
      <AppRouter />
      <Toaster />
    </>
  )
}

export default App
