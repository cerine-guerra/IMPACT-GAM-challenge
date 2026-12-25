import { NextResponse } from 'next/server'

export async function GET() {
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Impact GAM — Shared M2 ↔ M1 / Call Center / CRM Integration API',
      version: '1.0.0-prototype',
      description:
        'Contrat d’interface partagé entre l’Espace Client Web (M2), le module M1, le Call Center et le CRM GAM Assurance. Toutes les routes métier exigent une authentification staff ou une clé d’intégration serveur validée par GAM.',
    },
    servers: [{ url: '/api/v1/m1', description: 'M2 Shared Integration Gateway' }],
    security: [
      { StaffSessionCookie: [] },
      { IntegrationApiKey: [] },
    ],
    components: {
      securitySchemes: {
        StaffSessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'sb-access-token',
          description: 'Session Supabase authentifiée avec rôle staff/admin (public.is_staff()).',
        },
        IntegrationApiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'x-gam-integration-key',
          description: 'Clé serveur dédiée M1 / CRM configurée via M1_INTEGRATION_API_KEY.',
        },
      },
    },
    paths: {
      '/spec': {
        get: {
          summary: 'OpenAPI 3.1 contract for M1 / Call Center / CRM integration',
          responses: {
            '200': { description: 'OpenAPI specification JSON' },
          },
        },
      },
      '/summary': {
        get: {
          summary: 'Aggregated platform KPIs, data quality anomalies, and operational counts',
          description:
            'Retourne uniquement des indicateurs agrégés et anonymisés (aucune donnée personnelle client exposée) pour synchronisation avec le pilotage M1/GAM.',
          responses: {
            '200': { description: 'Aggregated metrics JSON' },
            '401': { description: 'Authentication required' },
            '403': { description: 'Staff or integration key required' },
          },
        },
      },
    },
    planned_m1_webhooks: [
      {
        event: 'pre_declaration.created',
        direction: 'M2 → M1 / GAMIA',
        payload: 'declaration_id, policy_number, incident_date, agency_name, documents_count',
      },
      {
        event: 'quote.requested',
        direction: 'M2 → Call Center / CRM',
        payload: 'quote_number, contract_type, budget_dzd, selected_pack, status',
      },
      {
        event: 'policy.sync_batch',
        direction: 'GAM Excel / ProAssur → M2',
        payload: 'batch_id, rows_added, rows_updated, data_quality_flags',
      },
    ],
  }

  return NextResponse.json(spec)
}
