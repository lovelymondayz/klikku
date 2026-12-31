import { Link } from 'react-router-dom'
import PhotoStrip from '../components/PhotoStrip'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-full max-w-xl flex-col items-center justify-center gap-6 p-8 text-center">
      <PhotoStrip frames={['4', '0', '4']} direction="row" className="w-60 text-3xl font-semibold" />
      <div>
        <h1 className="text-3xl font-semibold">This page does not exist</h1>
        <p className="mt-2 text-text-muted">The address may be mistyped. A booth opens at /photobooth/ followed by its device token.</p>
      </div>
      <Link to="/dashboard" className="btn-primary">
        Go to the dashboard
      </Link>
    </main>
  )
}
