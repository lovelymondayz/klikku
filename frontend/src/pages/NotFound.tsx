import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-5xl font-bold">404</h1>
      <p className="text-gray-500">This page does not exist.</p>
      <Link to="/" className="underline">Back to home</Link>
    </main>
  )
}
