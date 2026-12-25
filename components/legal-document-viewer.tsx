
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'

import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface LegalDocumentViewerProps {
  onReadingComplete: () => void
}

export default function LegalDocumentViewer({
  onReadingComplete,
}: LegalDocumentViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const [containerWidth, setContainerWidth] = useState(800)
  const [law18Pages, setLaw18Pages] = useState(0)
  const [law25Pages, setLaw25Pages] = useState(0)
  const [readingComplete, setReadingComplete] = useState(false)
  const [error, setError] = useState('')

  const bothDocumentsLoaded = law18Pages > 0 && law25Pages > 0

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (width) setContainerWidth(width)
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const checkScrollPosition = useCallback(() => {
    const element = containerRef.current
    if (!element || !bothDocumentsLoaded || readingComplete) return

    const reachedBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight <= 24

    if (reachedBottom) {
      setReadingComplete(true)
      onReadingComplete()
    }
  }, [bothDocumentsLoaded, readingComplete, onReadingComplete])

  useEffect(() => {
    checkScrollPosition()
  }, [checkScrollPosition, law18Pages, law25Pages])

  const pageWidth = Math.max(280, Math.min(containerWidth - 32, 760))

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#E7C85B] bg-[#FFFBEA] p-4">
        <p className="font-semibold text-[#174B2D]">
          Documents juridiques de référence
        </p>
        <p className="mt-1 text-sm text-gray-700">
          Ces documents sont utilisés temporairement pour le prototype.
          Ils ne constituent pas les conditions générales contractuelles
          officielles de GAM Assurance.
        </p>
      </div>

      <div
        ref={containerRef}
        onScroll={checkScrollPosition}
        className="h-[550px] overflow-y-auto rounded border border-[#D8DED7] bg-[#F4F6F2] p-4"
      >
        <section className="mb-8">
          <h3 className="mb-3 font-semibold text-[#174B2D]">
            1. Loi n° 18-07 relative à la protection des personnes physiques
            dans le traitement des données à caractère personnel
          </h3>

          <Document
            file="/documents/law-18-07.pdf"
            onLoadSuccess={({ numPages }) => setLaw18Pages(numPages)}
            onLoadError={() => setError('Impossible de charger la loi 18-07.')}
            loading={<p className="text-sm text-gray-600">Chargement du document...</p>}
          >
            {Array.from({ length: law18Pages }, (_, index) => (
              <div key={`law18-${index}`} className="mb-4 flex justify-center">
                <Page
                  pageNumber={index + 1}
                  width={pageWidth}
                  renderTextLayer
                  renderAnnotationLayer
                />
              </div>
            ))}
          </Document>
        </section>

        <section>
          <h3 className="mb-3 font-semibold text-[#174B2D]">
            2. Loi n° 25-11 du 24 juillet 2025 portant modification de la loi 18-07
          </h3>

          <Document
            file="/documents/law-25-11.pdf"
            onLoadSuccess={({ numPages }) => setLaw25Pages(numPages)}
            onLoadError={() => setError('Impossible de charger la loi 25-11.')}
            loading={<p className="text-sm text-gray-600">Chargement du document...</p>}
          >
            {Array.from({ length: law25Pages }, (_, index) => (
              <div key={`law25-${index}`} className="mb-4 flex justify-center">
                <Page
                  pageNumber={index + 1}
                  width={pageWidth}
                  renderTextLayer
                  renderAnnotationLayer
                />
              </div>
            ))}
          </Document>
        </section>

        {error && (
          <p className="mt-4 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          {bothDocumentsLoaded
            ? 'Veuillez consulter les deux documents jusqu’à la fin.'
            : 'Chargement des documents en cours...'}
        </span>

        <span
          className={
            readingComplete
              ? 'inline-flex items-center gap-1 font-semibold text-[#176B3A]'
              : 'text-gray-500'
          }
        >
          {readingComplete ? (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Lecture terminée</span>
            </>
          ) : (
            'Lecture en cours'
          )}
        </span>
      </div>
    </div>
  )
}
