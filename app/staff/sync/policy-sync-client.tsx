'use client'

import { useState, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Upload,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/lib/i18n'
import { getDateLocale, type Locale } from '@/lib/translations'

export type SyncImportRecord = {
  id: string
  file_name: string
  rows_processed: number
  rows_inserted: number
  rows_updated: number
  anomalies_detected: number
  status: 'applied' | 'rolled_back'
  rolled_back_at: string | null
  created_at: string
  actor_name: string
}

type ParsedPolicyRow = {
  policy_number: string
  client_name: string
  phone?: string
  agency_name?: string
  start_date?: string
  expiry_date?: string
  contract_type?: string
  insurance_pack?: string
  contract_status?: string
  premium_dzd?: string
  vehicle_make?: string
  vehicle_model?: string
  vehicle_registration?: string
}

type ValidationIssue = {
  row: number
  policyNumber: string
  reason: string
}

const COPY: Record<
  Locale,
  {
    uploadTitle: string
    uploadDesc: string
    expectedCols: string
    selectFile: string
    previewTitle: string
    rowsReady: (n: number) => string
    anomaliesCount: (n: number) => string
    confirmCheck: string
    applyBtn: string
    applying: string
    clearBtn: string
    applySuccess: (ins: number, upd: number) => string
    historyTitle: string
    emptyHistory: string
    rollbackBtn: string
    rollingBack: string
    rolledBackBadge: string
    appliedBadge: string
    rollbackSuccess: string
    badHeaderErr: string
    duplicatePolicy: string
    expiredActiveWarn: string
    nonAutoVehicleWarn: string
  }
> = {
  fr: {
    uploadTitle: 'Importer une mise à jour CSV de contrats GAM',
    uploadDesc:
      'Chargez un fichier CSV normalisé (export Excel) pour valider les colonnes, détecter les anomalies et prévisualiser les modifications avant application transactionnelle.',
    expectedCols:
      'Colonnes reconnues : policy_number (obligatoire), client_name, phone, agency_name, start_date, expiry_date, contract_type, insurance_pack, contract_status, premium_dzd, vehicle_make, vehicle_model, vehicle_registration.',
    selectFile: 'Sélectionner un fichier .csv',
    previewTitle: 'Aperçu & Contrôle qualité avant application',
    rowsReady: (n) => `${n} ligne(s) prête(s)`,
    anomaliesCount: (n) => `${n} anomalie(s) détectée(s)`,
    confirmCheck:
      'Je confirme avoir vérifié cet aperçu et souhaite appliquer cette mise à jour en base de données.',
    applyBtn: 'Appliquer la synchronisation',
    applying: 'Application...',
    clearBtn: 'Annuler l’aperçu',
    applySuccess: (ins, upd) =>
      `Synchronisation appliquée : ${ins} contrat(s) ajouté(s), ${upd} contrat(s) mis à jour.`,
    historyTitle: 'Historique des imports & Rollback',
    emptyHistory: 'Aucun import de synchronisation enregistré pour le moment.',
    rollbackBtn: 'Annuler cet import (Rollback)',
    rollingBack: 'Annulation...',
    rolledBackBadge: 'Annulé',
    appliedBadge: 'Appliqué',
    rollbackSuccess: 'Import annulé et valeurs précédentes restaurées.',
    badHeaderErr:
      'En-tête CSV invalide : la colonne obligatoire policy_number est introuvable.',
    duplicatePolicy: 'Numéro de police dupliqué dans le fichier',
    expiredActiveWarn: 'Statut « Actif » avec date d’expiration dépassée',
    nonAutoVehicleWarn: 'Données véhicule présentes sur contrat non-Automobile',
  },
  en: {
    uploadTitle: 'Import a GAM policy CSV update',
    uploadDesc:
      'Upload a normalized CSV export (from Excel) to validate columns, flag data-quality anomalies, and preview changes before transactional apply.',
    expectedCols:
      'Recognized columns: policy_number (required), client_name, phone, agency_name, start_date, expiry_date, contract_type, insurance_pack, contract_status, premium_dzd, vehicle_make, vehicle_model, vehicle_registration.',
    selectFile: 'Select a .csv file',
    previewTitle: 'Validation & Diff Preview before apply',
    rowsReady: (n) => `${n} row(s) ready`,
    anomaliesCount: (n) => `${n} anomaly/anomalies detected`,
    confirmCheck:
      'I confirm I reviewed this preview and want to apply this batch transactionally.',
    applyBtn: 'Apply policy sync',
    applying: 'Applying...',
    clearBtn: 'Discard preview',
    applySuccess: (ins, upd) =>
      `Sync applied: ${ins} policy(ies) inserted, ${upd} policy(ies) updated.`,
    historyTitle: 'Import History & Rollback',
    emptyHistory: 'No policy sync imports recorded yet.',
    rollbackBtn: 'Rollback this import',
    rollingBack: 'Rolling back...',
    rolledBackBadge: 'Rolled back',
    appliedBadge: 'Applied',
    rollbackSuccess: 'Import rolled back and previous values restored.',
    badHeaderErr:
      'Invalid CSV header: required column policy_number was not found.',
    duplicatePolicy: 'Duplicate policy number in file',
    expiredActiveWarn: 'Status "Actif" with expiry date in the past',
    nonAutoVehicleWarn: 'Vehicle details present on non-Auto contract',
  },
  ar: {
    uploadTitle: 'استيراد تحديث ملف CSV لعقود GAM',
    uploadDesc:
      'ارفع ملف CSV (مُصدّر من Excel) للتحقق من الأعمدة، اكتشاف التناقضات ومعاينة التعديلات قبل التطبيق الآمن.',
    expectedCols:
      'الأعمدة المعتمدة: policy_number (إلزامي)، client_name، phone، agency_name، start_date، expiry_date، contract_type، insurance_pack، contract_status، premium_dzd، vehicle_make، vehicle_model، vehicle_registration.',
    selectFile: 'اختر ملف .csv',
    previewTitle: 'المعاينة ومراقبة الجودة قبل التطبيق',
    rowsReady: (n) => `${n} سطر جاهز`,
    anomaliesCount: (n) => `${n} ملاحظة جودة مكتشفة`,
    confirmCheck: 'أؤكد مراجعتي لهذه المعاينة وأرغب في تطبيق هذا التحديث.',
    applyBtn: 'تطبيق المزامنة',
    applying: 'جاري التطبيق...',
    clearBtn: 'إلغاء المعاينة',
    applySuccess: (ins, upd) =>
      `تمت المزامنة: إضافة ${ins} عقد، تحديث ${upd} عقد.`,
    historyTitle: 'سجل الاستيراد والتراجع (Rollback)',
    emptyHistory: 'لا توجد عمليات استيراد مسجلة حتى الآن.',
    rollbackBtn: 'التراجع عن هذا الاستيراد',
    rollingBack: 'جاري التراجع...',
    rolledBackBadge: 'تم التراجع',
    appliedBadge: 'مُطبّق',
    rollbackSuccess: 'تم التراجع عن الاستيراد واستعادة القيم السابقة.',
    badHeaderErr: 'ترويسة CSV غير صالحة: العمود الإلزامي policy_number غير موجود.',
    duplicatePolicy: 'رقم عقد مكرر داخل الملف',
    expiredActiveWarn: 'حالة «نشط» مع تاريخ انتهاء منقضٍ',
    nonAutoVehicleWarn: 'بيانات مركبة موجودة على عقد غير سيارات',
  },
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

export default function PolicySyncClient({
  initialImports,
}: {
  initialImports: SyncImportRecord[]
}) {
  const router = useRouter()
  const { locale } = useLanguage()
  const c = COPY[locale]
  const dateLocale = getDateLocale(locale)

  const [imports, setImports] = useState(initialImports)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<ParsedPolicyRow[]>([])
  const [issues, setIssues] = useState<ValidationIssue[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [applying, setApplying] = useState(false)
  const [rollingBackId, setRollingBackId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError('')
    setSuccess('')
    setConfirmed(false)
    const file = e.target.files?.[0]
    if (!file) return

    const text = await file.text()
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length < 2) {
      setError(c.badHeaderErr)
      return
    }

    const delimiter = lines[0].includes(';') ? ';' : ','
    const headers = parseCsvLine(lines[0], delimiter).map((h) =>
      h.toLowerCase().replace(/[^a-z0-9_]/g, '')
    )

    const pIdx = headers.indexOf('policy_number')
    if (pIdx === -1) {
      setError(c.badHeaderErr)
      return
    }

    const getVal = (cols: string[], name: string) => {
      const idx = headers.indexOf(name)
      return idx >= 0 ? cols[idx] || '' : ''
    }

    const parsed: ParsedPolicyRow[] = []
    const foundIssues: ValidationIssue[] = []
    const seen = new Set<string>()
    const todayIso = new Date().toISOString().slice(0, 10)

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i], delimiter)
      const pnum = cols[pIdx] || ''
      if (!pnum) continue

      if (seen.has(pnum)) {
        foundIssues.push({
          row: i + 1,
          policyNumber: pnum,
          reason: c.duplicatePolicy,
        })
        continue
      }
      seen.add(pnum)

      const row: ParsedPolicyRow = {
        policy_number: pnum,
        client_name: getVal(cols, 'client_name'),
        phone: getVal(cols, 'phone'),
        agency_name: getVal(cols, 'agency_name'),
        start_date: getVal(cols, 'start_date'),
        expiry_date: getVal(cols, 'expiry_date'),
        contract_type: getVal(cols, 'contract_type'),
        insurance_pack: getVal(cols, 'insurance_pack'),
        contract_status: getVal(cols, 'contract_status'),
        premium_dzd: getVal(cols, 'premium_dzd'),
        vehicle_make: getVal(cols, 'vehicle_make'),
        vehicle_model: getVal(cols, 'vehicle_model'),
        vehicle_registration: getVal(cols, 'vehicle_registration'),
      }

      if (
        row.contract_status === 'Actif' &&
        row.expiry_date &&
        row.expiry_date < todayIso
      ) {
        foundIssues.push({
          row: i + 1,
          policyNumber: pnum,
          reason: c.expiredActiveWarn,
        })
      }

      if (
        row.contract_type &&
        row.contract_type.toLowerCase() !== 'automobile' &&
        (row.vehicle_make || row.vehicle_registration)
      ) {
        foundIssues.push({
          row: i + 1,
          policyNumber: pnum,
          reason: c.nonAutoVehicleWarn,
        })
      }

      parsed.push(row)
    }

    setFileName(file.name)
    setRows(parsed)
    setIssues(foundIssues)
  }

  async function applyBatch() {
    if (!confirmed || rows.length === 0) return
    setApplying(true)
    setError('')
    setSuccess('')

    const supabase = createClient()
    const { data, error: rpcError } = await supabase.rpc(
      'apply_policy_sync_batch',
      {
        p_file_name: fileName,
        p_rows: rows,
        p_anomalies_count: issues.length,
      }
    )

    setApplying(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }

    const res = data as { rows_inserted: number; rows_updated: number }
    setSuccess(c.applySuccess(res.rows_inserted, res.rows_updated))
    setRows([])
    setIssues([])
    setFileName('')
    setConfirmed(false)

    const { data: refreshed } = await supabase.rpc('get_policy_sync_imports')
    if (Array.isArray(refreshed)) {
      setImports(refreshed as SyncImportRecord[])
    }
    router.refresh()
  }

  async function handleRollback(importId: string) {
    setRollingBackId(importId)
    setError('')
    setSuccess('')
    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc(
      'rollback_policy_sync_import',
      { p_import_id: importId }
    )
    setRollingBackId(null)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    setSuccess(c.rollbackSuccess)
    setImports((prev) =>
      prev.map((item) =>
        item.id === importId
          ? {
              ...item,
              status: 'rolled_back',
              rolled_back_at: new Date().toISOString(),
            }
          : item
      )
    )
    router.refresh()
  }

  return (
    <div className="space-y-8">
      <section className="border border-[#DCE4DC] bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#EFF7ED] text-[#176B3A]">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#174B2D]">
              {c.uploadTitle}
            </h2>
            <p className="mt-1 text-sm text-[#59685E]">{c.uploadDesc}</p>
            <p className="mt-2 text-xs text-[#718075]">{c.expectedCols}</p>
          </div>
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold uppercase text-[#59685E]">
            {c.selectFile}
          </label>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="mt-2 w-full border border-[#D5DED6] bg-white p-3 text-sm file:me-4 file:border-0 file:bg-[#EDF5EE] file:px-4 file:py-2 file:font-semibold file:text-[#176B3A]"
          />
        </div>

        {error && (
          <div className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-center gap-2 border border-[#D5E6D5] bg-[#EFF7ED] px-4 py-3 text-sm text-[#176B3A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        {rows.length > 0 && (
          <div className="mt-6 space-y-4 border-t border-[#E5EBE5] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-[#174B2D]">{c.previewTitle}</h3>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="border border-[#D5E6D5] bg-[#EFF7ED] px-2.5 py-1 text-[#176B3A]">
                  {c.rowsReady(rows.length)}
                </span>
                <span className="border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-800">
                  {c.anomaliesCount(issues.length)}
                </span>
              </div>
            </div>

            {issues.length > 0 && (
              <div className="border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <ul className="space-y-1">
                  {issues.slice(0, 8).map((iss, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Row {iss.row} ({iss.policyNumber}): {iss.reason}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="overflow-x-auto border border-[#E5EBE5]">
              <table className="w-full text-start text-xs">
                <thead className="bg-[#FAFBF9] text-[#59685E]">
                  <tr>
                    <th className="px-3 py-2 text-start">policy_number</th>
                    <th className="px-3 py-2 text-start">client_name</th>
                    <th className="px-3 py-2 text-start">contract_type</th>
                    <th className="px-3 py-2 text-start">contract_status</th>
                    <th className="px-3 py-2 text-start">expiry_date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EBE5]">
                  {rows.slice(0, 10).map((r) => (
                    <tr key={r.policy_number}>
                      <td className="px-3 py-2 font-semibold text-[#176B3A]">
                        {r.policy_number}
                      </td>
                      <td className="px-3 py-2">{r.client_name}</td>
                      <td className="px-3 py-2">{r.contract_type}</td>
                      <td className="px-3 py-2">{r.contract_status}</td>
                      <td className="px-3 py-2">{r.expiry_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-[#174B2D]">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#176B3A]"
              />
              <span>{c.confirmCheck}</span>
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={!confirmed || applying}
                onClick={applyBatch}
                className="min-h-[42px] bg-[#176B3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#174B2D] disabled:opacity-50"
              >
                {applying ? c.applying : c.applyBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRows([])
                  setIssues([])
                  setFileName('')
                  setConfirmed(false)
                }}
                className="min-h-[42px] border border-[#D5DED6] bg-white px-4 py-2.5 text-xs font-semibold text-[#59685E]"
              >
                {c.clearBtn}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="border border-[#DCE4DC] bg-white p-6">
        <h2 className="text-lg font-bold text-[#174B2D]">{c.historyTitle}</h2>
        {imports.length === 0 ? (
          <p className="mt-3 text-sm text-[#718075]">{c.emptyHistory}</p>
        ) : (
          <div className="mt-4 space-y-3">
            {imports.map((imp) => (
              <div
                key={imp.id}
                className="flex flex-wrap items-center justify-between gap-3 border border-[#E5EBE5] bg-[#FAFBF9] p-4"
              >
                <div>
                  <p className="text-sm font-bold text-[#174B2D]">
                    {imp.file_name}
                  </p>
                  <p className="mt-1 text-xs text-[#718075]">
                    {imp.actor_name} · +{imp.rows_inserted} / ~{imp.rows_updated}{' '}
                    ({imp.rows_processed}) ·{' '}
                    {new Date(imp.created_at).toLocaleString(dateLocale)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`border px-2.5 py-1 text-xs font-semibold ${
                      imp.status === 'applied'
                        ? 'border-[#D5E6D5] bg-[#EFF7ED] text-[#176B3A]'
                        : 'border-gray-200 bg-gray-100 text-gray-600'
                    }`}
                  >
                    {imp.status === 'applied'
                      ? c.appliedBadge
                      : c.rolledBackBadge}
                  </span>
                  {imp.status === 'applied' && (
                    <button
                      type="button"
                      disabled={rollingBackId === imp.id}
                      onClick={() => handleRollback(imp.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {rollingBackId === imp.id
                          ? c.rollingBack
                          : c.rollbackBtn}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
