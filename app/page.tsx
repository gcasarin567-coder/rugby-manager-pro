import { redirect } from 'next/navigation'

// La root reindirizza alla dashboard (o al login se non autenticato)
export default function HomePage() {
  redirect('/dashboard')
}
