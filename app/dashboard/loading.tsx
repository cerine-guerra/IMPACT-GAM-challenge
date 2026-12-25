export default function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#F4F6F2] flex items-center justify-center">
      <div className="text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#176B3A] border-t-transparent mx-auto mb-4" />
        <p className="text-[#174B2D] font-medium">
          Chargement de votre espace client...
        </p>
      </div>
    </main>
  )
}