# Arquitectura

## Visão geral

```mermaid
flowchart LR
  subgraph Browser["Browser (telemóvel / computador)"]
    UI["Páginas React\n(Server + Client Components)"]
  end

  subgraph Vercel["Vercel — região fra1 (Node.js)"]
    PX["proxy.ts\n(redireccionamento optimista por perfil)"]
    RSC["Server Components\n(páginas públicas estáticas/ISR,\náreas privadas dinâmicas)"]
    SA["Server Actions\n(sessão → Zod → serviço)"]
    RH["Route Handlers\n/api/auth · /api/propostas/:id/pdf\n/api/relatorios/:tipo · /api/cron/lembretes"]
    AUTH["Better Auth\n(sessões, perfis, rate limit)"]
    SVC["Serviços de negócio\n(src/server/services)"]
    PDF["@react-pdf/renderer · exceljs"]
    CRON["Vercel Cron\n07:00 UTC"]
  end

  subgraph Neon["Neon — PostgreSQL 16 (eu-central-1)"]
    DB[("Tabelas + EXCLUSION CONSTRAINT\n+ contador de propostas\n+ rate_limit")]
  end

  GH["GitHub Actions\nCI · deploy (migrations) · backup cifrado"]

  UI -- "HTTPS" --> PX --> RSC
  UI -- "formulários / acções" --> SA
  UI -- "PDF / Excel / login" --> RH
  RSC --> SVC
  SA --> SVC
  RH --> AUTH
  RH --> SVC
  RH --> PDF
  SA --> AUTH
  CRON -- "Bearer CRON_SECRET" --> RH
  SVC -- "Drizzle ORM\n(postgres.js, prepare:false, pooler)" --> DB
  AUTH --> DB
  GH -- "drizzle-kit migrate\n(ligação directa)" --> DB
```

## Camadas

```mermaid
flowchart TB
  A["src/app — rotas e páginas"] --> B["src/components — UI (shadcn/ui)"]
  A --> C["src/server/actions — Server Actions"]
  A --> D["src/app/api — Route Handlers"]
  C --> E["src/server/services — regras de negócio"]
  D --> E
  C & D --> F["src/server/auth — requireRole · requireClient · requireStaff"]
  E --> G["src/server/db — schema Drizzle + cliente"]
  B & C & E --> H["src/lib — validações Zod, datas, dinheiro, perfis"]
```

## Fluxo de uma marcação (RF05)

```mermaid
sequenceDiagram
  actor C as Cliente
  participant W as Assistente (browser)
  participant A as Server Action
  participant S as Serviço de marcações
  participant DB as PostgreSQL

  C->>W: escolhe serviço, consultor e dia
  W->>A: getSlotsAction(serviço, consultor, dia)
  A->>S: getFreeSlots (disponibilidade − marcações)
  S->>DB: SELECT disponibilidade e marcações do dia
  S-->>W: horários livres (ou próxima data com vagas)
  C->>W: escolhe horário e confirma
  W->>A: createAppointmentAction
  A->>A: requireClient() — clientId vem da sessão
  A->>S: createAppointment (volta a verificar o horário)
  S->>DB: INSERT (estado = pendente)
  alt horário ocupado entretanto
    DB-->>S: 23P01 exclusion_violation (ou 40P01 → repete)
    S-->>W: "Este horário acabou de ser ocupado"
  else livre
    DB-->>S: marcação gravada
    S->>DB: notificação ao consultor
    S-->>W: "Marcação registada" (pendente)
  end
```

## Modelo de dados (resumo)

```mermaid
erDiagram
  user ||--o| clients : "1:1"
  user ||--o| consultants : "1:1"
  consultants ||--o{ availabilities : tem
  clients ||--o{ appointments : marca
  consultants ||--o{ appointments : atende
  services ||--o{ appointments : de
  appointments ||--o| feedback : avaliada
  clients ||--o{ service_requests : pede
  service_requests ||--o{ service_request_events : historico
  clients ||--o{ proposals : recebe
  consultants ||--o{ proposals : elabora
  proposals ||--|{ proposal_items : contem
  services ||--o{ proposal_items : referencia
  clients ||--o{ conversations : participa
  conversations ||--o{ messages : contem
  user ||--o{ notifications : recebe
  consultants }o--o| media : "fotografia"
  site_settings }o--o{ media : "banner / fundos"
```
