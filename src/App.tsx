import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom'
import { AppHeader } from './components/AppHeader'
import { SoundBanner } from './components/SoundBanner'
import { Toasts } from './components/Toasts'
import { DailyPage } from './pages/DailyPage'
import { JourneyPage } from './pages/JourneyPage'
import { LessonPage } from './pages/LessonPage'
import { PlaygroundPage } from './pages/PlaygroundPage'
import { ProgressPage } from './pages/ProgressPage'

// remount the lesson when moving between levels so no state carries over
function LessonRoute() {
  const { id } = useParams()
  return <LessonPage key={id} />
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppHeader />
      <main className="mx-auto max-w-[1240px] px-5 pb-32 pt-12 sm:px-8">
        <Routes>
          <Route path="/" element={<JourneyPage />} />
          <Route path="/lesson/:id" element={<LessonRoute />} />
          <Route path="/playground" element={<PlaygroundPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/daily" element={<DailyPage />} />
          <Route path="*" element={<JourneyPage />} />
        </Routes>
      </main>
      <Toasts />
      <SoundBanner />
    </BrowserRouter>
  )
}
