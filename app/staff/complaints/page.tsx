/* eslint-disable react/no-unescaped-entities */

import { redirect } from 'next/navigation'
import { io } from 'next/cache'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const instant = false

type Complaint = {
  id: string
  complaint_number: string
  customer_name: string
  category: string
  subject: string
  description: string
  status: string
  created_at: string
  policy_number: string | null
  messages: {
    id: string
    sender_type: string
    message: string
    created_at: string
  }[]
  attachments: {
    id: string
    file_name: string
    storage_path: string
    mime_type: string
    file_size_bytes: number
    created_at: string
  }[]
}

const statusLabels: Record<string, string> = {
  received: 'Reçue',
  under_review: 'En cours de traitement',
  awaiting_customer: 'En attente du client',
  resolved: 'Résolue',
  closed: 'Clôturée',
}

const categoryLabels: Record<string, string> = {
  contract: 'Contrat',
  claim: 'Sinistre',
  payment: 'Paiement',
  customer_service: 'Service client',
  other: 'Autre',
}

export default async function StaffComplaintsPage() {
  await io()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  const { data: isStaff, error: roleError } =
    await supabase.rpc('is_staff')

  if (roleError || !isStaff) {
    redirect('/dashboard')
  }

  const { data, error } =
    await supabase.rpc('get_staff_complaints')

  if (error) {
    console.error('Staff complaints error:', error.message)
  }

  const complaints = (data || []) as Complaint[]

  const counts = {
    total: complaints.length,
    received: complaints.filter(c => c.status === 'received').length,
    inProgress: complaints.filter(c =>
      ['under_review', 'awaiting_customer'].includes(c.status)
    ).length,
    resolved: complaints.filter(c =>
      ['resolved', 'closed'].includes(c.status)
    ).length,
  }

  return (
    <main className="min-h-screen bg-[#F4F6F2]">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-sm font-semibold text-[#176B3A]">
              GAM Assurance
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Gestion des réclamations
            </h1>
          </div>

          <Link
            href="/staff"
            className="text-sm font-medium text-[#176B3A] hover:underline"
          >
            ← Retour à l'espace personnel
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900">
            Toutes les réclamations
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Consultez et suivez les réclamations des clients GAM.
          </p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total', value: counts.total },
            { label: 'Nouvelles', value: counts.received },
            { label: 'En traitement', value: counts.inProgress },
            { label: 'Résolues / clôturées', value: counts.resolved },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-5"
            >
              <p className="text-sm text-gray-500">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#176B3A]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Impossible de charger les réclamations. Veuillez réessayer.
          </div>
        ) : complaints.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <h3 className="font-semibold text-gray-900">
              Aucune réclamation
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Les réclamations des clients apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Référence</th>
                    <th className="px-5 py-4">Client</th>
                    <th className="px-5 py-4">Objet</th>
                    <th className="px-5 py-4">Catégorie</th>
                    <th className="px-5 py-4">Statut</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {complaints.map((complaint) => (
                    <tr key={complaint.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-[#176B3A]">
                        {complaint.complaint_number}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {complaint.customer_name || 'Client'}
                      </td>
                      <td className="max-w-xs px-5 py-4 text-gray-900">
                        <p className="truncate font-medium">
                          {complaint.subject}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {complaint.policy_number || 'Sans contrat associé'}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {categoryLabels[complaint.category] || complaint.category}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                          {statusLabels[complaint.status] || complaint.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {new Date(complaint.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <Link
                          href={`/staff/complaints/${complaint.id}`}
                          className="font-semibold text-[#176B3A] hover:underline"
                        >
                          Consulter →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
