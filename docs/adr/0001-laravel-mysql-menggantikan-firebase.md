# Laravel dan MySQL menggantikan Firebase

Proposal dan PRD v2.1 memakai Firebase (Auth, Firestore, Cloud Functions). Kami memakai Laravel, Inertia, dan MySQL karena starter kit dan hosting hPanel sudah tersedia, dan hak akses dapat ditegakkan di satu server.

## Consequences

- Aturan akses di PRD yang ditulis sebagai Firestore Security Rules diterapkan sebagai policy Laravel.
- Pembaruan data memakai polling, bukan WebSocket.
- Slide arsitektur pada proposal perlu disesuaikan sebelum presentasi.
