import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Clean existing data
  await prisma.$transaction([
    prisma.compensation.deleteMany(),
    prisma.forecastRevenue.deleteMany(),
    prisma.forecastExpense.deleteMany(),
    prisma.bankTransfer.deleteMany(),
    prisma.reason.deleteMany(),
    prisma.category.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.athleteGroupSeason.deleteMany(),
    prisma.staffGroupAssignment.deleteMany(),
    prisma.consent.deleteMany(),
    prisma.appAccount.deleteMany(),
    prisma.document.deleteMany(),
    prisma.receipt.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.enrollForm.deleteMany(),
    prisma.event.deleteMany(),
    prisma.priceListItem.deleteMany(),
    prisma.group.deleteMany(),
    prisma.season.deleteMany(),
    prisma.athlete.deleteMany(),
    prisma.staffMember.deleteMany(),
    prisma.wallet.deleteMany(),
    prisma.partner.deleteMany(),
    prisma.post.deleteMany(),
    prisma.member.deleteMany(),
    prisma.volunteer.deleteMany(),
    prisma.assembly.deleteMany(),
    prisma.federation.deleteMany(),
    prisma.sponsor.deleteMany(),
    prisma.user.deleteMany(),
    prisma.organization.deleteMany(),
  ])

  // Organization
  const org = await prisma.organization.create({
    data: {
      ragioneSociale: 'Città di Opera S.S.D. A R.L.',
      tipoSocieta: 'SSD',
      colorePrimario: '#1e40af',
      coloreSecondario: '#1e293b',
      denominazione: 'Città di Opera',
      annoFondazione: 1985,
      sportPraticati: ['Calcio'],
      codiceFiscale: '97123456789',
      partitaIva: '12345678901',
      sedeLegale: 'Via Roma 1, 20090 Opera (MI)',
      sedeOperativa: 'Centro Sportivo Comunale, Via dello Sport 5, Opera (MI)',
      email: 'info@cittadiopera.it',
      telefono: '+39 02 1234567',
    },
  })

  // Manager user
  const hashedPassword = await bcrypt.hash('password123', 10)
  await prisma.user.create({
    data: {
      email: 'admin@clara-sport.it',
      password: hashedPassword,
      role: 'MANAGER',
      organizationId: org.id,
    },
  })

  // Seasons
  const season2024 = await prisma.season.create({
    data: {
      nome: '2024/25',
      dataInizio: new Date('2024-09-01'),
      dataFine: new Date('2025-06-30'),
      isCurrent: false,
      organizationId: org.id,
    },
  })

  const season2025 = await prisma.season.create({
    data: {
      nome: '2025/26',
      dataInizio: new Date('2025-09-01'),
      dataFine: new Date('2026-06-30'),
      isCurrent: true,
      organizationId: org.id,
    },
  })

  // Groups
  const groupNames = [
    { nome: 'Piccoli Amici', tipo: 'Scuola Calcio' },
    { nome: 'Primi Calci', tipo: 'Scuola Calcio' },
    { nome: 'Pulcini', tipo: 'Scuola Calcio' },
    { nome: 'Esordienti', tipo: 'Settore Giovanile' },
    { nome: 'Giovanissimi', tipo: 'Settore Giovanile' },
    { nome: 'Allievi', tipo: 'Settore Giovanile' },
    { nome: 'Juniores', tipo: 'Settore Giovanile' },
    { nome: 'Prima Squadra', tipo: 'Prima Squadra' },
    { nome: 'Femminile', tipo: 'Femminile' },
    { nome: 'Amatori Over 35', tipo: 'Amatori' },
  ]

  const groups = await Promise.all(
    groupNames.map((g) =>
      prisma.group.create({
        data: { ...g, seasonId: season2025.id, organizationId: org.id },
      })
    )
  )

  // Staff Members
  const staffData = [
    { nome: 'Roberto', cognome: 'Colombo', ruolo: 'PRESIDENTE' as const, email: 'presidente@cittadiopera.it' },
    { nome: 'Laura', cognome: 'Bianchi', ruolo: 'SEGRETARIO' as const, email: 'segreteria@cittadiopera.it' },
    { nome: 'Marco', cognome: 'Rossi', ruolo: 'TESORIERE' as const, email: 'tesoriere@cittadiopera.it' },
    { nome: 'Giuseppe', cognome: 'Verdi', ruolo: 'ALLENATORE' as const, email: 'verdi@cittadiopera.it' },
    { nome: 'Andrea', cognome: 'Ferrari', ruolo: 'ALLENATORE' as const, email: 'ferrari@cittadiopera.it' },
    { nome: 'Luca', cognome: 'Romano', ruolo: 'ALLENATORE' as const, email: 'romano@cittadiopera.it' },
    { nome: 'Paolo', cognome: 'Conti', ruolo: 'PREPARATORE' as const, email: 'conti@cittadiopera.it' },
    { nome: 'Stefano', cognome: 'Ricci', ruolo: 'DIRIGENTE' as const, email: 'ricci@cittadiopera.it' },
  ]

  const staffMembers = await Promise.all(
    staffData.map((s) =>
      prisma.staffMember.create({
        data: { ...s, organizationId: org.id, dataNascita: new Date('1975-03-15') },
      })
    )
  )

  // Assign coaches to groups
  await prisma.staffGroupAssignment.createMany({
    data: [
      { staffId: staffMembers[3].id, groupId: groups[2].id }, // Verdi -> Pulcini
      { staffId: staffMembers[3].id, groupId: groups[3].id }, // Verdi -> Esordienti
      { staffId: staffMembers[4].id, groupId: groups[4].id }, // Ferrari -> Giovanissimi
      { staffId: staffMembers[4].id, groupId: groups[5].id }, // Ferrari -> Allievi
      { staffId: staffMembers[5].id, groupId: groups[6].id }, // Romano -> Juniores
      { staffId: staffMembers[5].id, groupId: groups[7].id }, // Romano -> Prima Squadra
    ],
  })

  // Athletes
  const athleteData = [
    { nome: 'Alessandro', cognome: 'Martini', dataNascita: new Date('2015-03-12') },
    { nome: 'Matteo', cognome: 'Galli', dataNascita: new Date('2015-07-22') },
    { nome: 'Lorenzo', cognome: 'Costa', dataNascita: new Date('2014-01-05') },
    { nome: 'Federico', cognome: 'Greco', dataNascita: new Date('2014-11-18') },
    { nome: 'Davide', cognome: 'Bruno', dataNascita: new Date('2013-06-30') },
    { nome: 'Simone', cognome: 'Rizzo', dataNascita: new Date('2013-02-14') },
    { nome: 'Luca', cognome: 'Moretti', dataNascita: new Date('2012-09-08') },
    { nome: 'Marco', cognome: 'Barbieri', dataNascita: new Date('2012-04-25') },
    { nome: 'Andrea', cognome: 'Fontana', dataNascita: new Date('2011-12-03') },
    { nome: 'Gabriele', cognome: 'Pellegrini', dataNascita: new Date('2011-08-17') },
    { nome: 'Nicola', cognome: 'Marchetti', dataNascita: new Date('2010-05-21') },
    { nome: 'Tommaso', cognome: 'Rinaldi', dataNascita: new Date('2010-10-09') },
    { nome: 'Riccardo', cognome: 'Caruso', dataNascita: new Date('2009-01-30') },
    { nome: 'Giovanni', cognome: 'Ferrara', dataNascita: new Date('2009-07-14') },
    { nome: 'Pietro', cognome: 'Santoro', dataNascita: new Date('2008-03-28') },
    { nome: 'Filippo', cognome: 'Mariani', dataNascita: new Date('2008-11-06') },
    { nome: 'Emanuele', cognome: 'Leone', dataNascita: new Date('2007-06-19') },
    { nome: 'Giacomo', cognome: 'Longo', dataNascita: new Date('2007-02-02') },
    { nome: 'Stefano', cognome: 'Gentile', dataNascita: new Date('2000-09-15') },
    { nome: 'Christian', cognome: 'Vitale', dataNascita: new Date('1999-04-08') },
    { nome: 'Roberto', cognome: 'De Luca', dataNascita: new Date('1998-12-20') },
    { nome: 'Daniele', cognome: 'Mancini', dataNascita: new Date('2001-07-11') },
    { nome: 'Francesco', cognome: 'Gatto', dataNascita: new Date('2002-05-03') },
    { nome: 'Antonio', cognome: 'Serra', dataNascita: new Date('1997-08-27') },
  ]

  const athletes = await Promise.all(
    athleteData.map((a) =>
      prisma.athlete.create({
        data: {
          ...a,
          organizationId: org.id,
          codiceFiscale: `CF${a.cognome.toUpperCase().slice(0, 3)}${a.nome.toUpperCase().slice(0, 3)}`,
          email: `${a.nome.toLowerCase()}.${a.cognome.toLowerCase()}@email.it`,
        },
      })
    )
  )

  // Assign athletes to groups (spread across groups)
  const groupAssignments = [
    // Pulcini (2014-2015)
    { athleteId: athletes[0].id, groupId: groups[2].id, seasonId: season2025.id },
    { athleteId: athletes[1].id, groupId: groups[2].id, seasonId: season2025.id },
    { athleteId: athletes[2].id, groupId: groups[2].id, seasonId: season2025.id },
    { athleteId: athletes[3].id, groupId: groups[2].id, seasonId: season2025.id },
    // Esordienti (2013)
    { athleteId: athletes[4].id, groupId: groups[3].id, seasonId: season2025.id },
    { athleteId: athletes[5].id, groupId: groups[3].id, seasonId: season2025.id },
    // Giovanissimi (2012)
    { athleteId: athletes[6].id, groupId: groups[4].id, seasonId: season2025.id },
    { athleteId: athletes[7].id, groupId: groups[4].id, seasonId: season2025.id },
    // Allievi (2011)
    { athleteId: athletes[8].id, groupId: groups[5].id, seasonId: season2025.id },
    { athleteId: athletes[9].id, groupId: groups[5].id, seasonId: season2025.id },
    // Juniores (2010-2009)
    { athleteId: athletes[10].id, groupId: groups[6].id, seasonId: season2025.id },
    { athleteId: athletes[11].id, groupId: groups[6].id, seasonId: season2025.id },
    { athleteId: athletes[12].id, groupId: groups[6].id, seasonId: season2025.id },
    { athleteId: athletes[13].id, groupId: groups[6].id, seasonId: season2025.id },
    // Prima Squadra (2008+)
    { athleteId: athletes[14].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[15].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[16].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[17].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[18].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[19].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[20].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[21].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[22].id, groupId: groups[7].id, seasonId: season2025.id },
    { athleteId: athletes[23].id, groupId: groups[7].id, seasonId: season2025.id },
  ]

  await prisma.athleteGroupSeason.createMany({ data: groupAssignments })

  // Wallets
  const walletCassa = await prisma.wallet.create({
    data: { nome: 'Cassa', tipo: 'CONTANTI', saldoIniziale: 500, organizationId: org.id },
  })

  const walletBanca = await prisma.wallet.create({
    data: { nome: 'Banca Intesa', tipo: 'BANCA', saldoIniziale: 15000, iban: 'IT60X0542811101000000123456', organizationId: org.id },
  })

  // Partners
  const partner1 = await prisma.partner.create({
    data: { nome: 'Sport Equipment Srl', tipo: 'FORNITORE', partitaIva: '09876543210', email: 'info@sportequipment.it', organizationId: org.id },
  })

  const partner2 = await prisma.partner.create({
    data: { nome: 'Comune di Opera', tipo: 'CLIENTE', email: 'sport@comune.opera.mi.it', organizationId: org.id },
  })

  // Transactions
  const transactionsData = [
    { importo: 350, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Martini Alessandro', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id, athleteId: athletes[0].id },
    { importo: 350, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Galli Matteo', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id, athleteId: athletes[1].id },
    { importo: 350, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Costa Lorenzo', metodoPagamento: 'CONTANTI' as const, walletId: walletCassa.id, athleteId: athletes[2].id },
    { importo: 400, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Greco Federico', metodoPagamento: 'POS' as const, walletId: walletBanca.id, athleteId: athletes[3].id },
    { importo: 400, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Bruno Davide', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id, athleteId: athletes[4].id },
    { importo: 500, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Moretti Luca', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id, athleteId: athletes[6].id },
    { importo: 500, tipo: 'ENTRATA' as const, causale: 'Quota iscrizione - Fontana Andrea', metodoPagamento: 'CONTANTI' as const, walletId: walletCassa.id, athleteId: athletes[8].id },
    { importo: 2500, tipo: 'ENTRATA' as const, causale: 'Contributo comunale stagione 2025/26', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id },
    { importo: 1200, tipo: 'USCITA' as const, causale: 'Acquisto divise Prima Squadra', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id },
    { importo: 800, tipo: 'USCITA' as const, causale: 'Acquisto palloni e materiale tecnico', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id },
    { importo: 450, tipo: 'USCITA' as const, causale: 'Affitto campo sintetico', metodoPagamento: 'BONIFICO' as const, walletId: walletBanca.id },
    { importo: 150, tipo: 'USCITA' as const, causale: 'Spese arbitrali', metodoPagamento: 'CONTANTI' as const, walletId: walletCassa.id },
  ]

  await Promise.all(
    transactionsData.map((t) =>
      prisma.transaction.create({
        data: {
          ...t,
          organizationId: org.id,
          data: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000), // random date within last 90 days
        },
      })
    )
  )

  // Events
  const eventsData = [
    { titolo: 'Allenamento Pulcini', tipo: 'ALLENAMENTO', dataOra: new Date('2026-03-03T17:00:00'), dataFine: new Date('2026-03-03T18:30:00'), luogo: 'Campo A', groupId: groups[2].id, responsabileId: staffMembers[3].id },
    { titolo: 'Allenamento Esordienti', tipo: 'ALLENAMENTO', dataOra: new Date('2026-03-03T17:30:00'), dataFine: new Date('2026-03-03T19:00:00'), luogo: 'Campo B', groupId: groups[3].id, responsabileId: staffMembers[3].id },
    { titolo: 'Allenamento Prima Squadra', tipo: 'ALLENAMENTO', dataOra: new Date('2026-03-04T20:00:00'), dataFine: new Date('2026-03-04T22:00:00'), luogo: 'Campo Principale', groupId: groups[7].id, responsabileId: staffMembers[5].id },
    { titolo: 'Partita Pulcini vs Rozzano', tipo: 'PARTITA', dataOra: new Date('2026-03-08T10:00:00'), dataFine: new Date('2026-03-08T11:30:00'), luogo: 'Campo Comunale', groupId: groups[2].id, responsabileId: staffMembers[3].id },
    { titolo: 'Partita Prima Squadra vs Locate', tipo: 'PARTITA', dataOra: new Date('2026-03-09T15:00:00'), dataFine: new Date('2026-03-09T17:00:00'), luogo: 'Stadio Comunale', groupId: groups[7].id, responsabileId: staffMembers[5].id },
    { titolo: 'Riunione Staff Tecnico', tipo: 'RIUNIONE', dataOra: new Date('2026-03-05T19:00:00'), luogo: 'Sede Sociale', responsabileId: staffMembers[0].id },
    { titolo: 'Torneo di Primavera', tipo: 'TORNEO', dataOra: new Date('2026-04-12T09:00:00'), dataFine: new Date('2026-04-12T18:00:00'), luogo: 'Centro Sportivo', descrizione: 'Torneo con 8 squadre del settore giovanile' },
  ]

  await Promise.all(
    eventsData.map((e) =>
      prisma.event.create({ data: { ...e, organizationId: org.id } })
    )
  )

  // Posts
  await prisma.post.createMany({
    data: [
      { titolo: 'Benvenuti nella nuova stagione 2025/26!', contenuto: 'Siamo lieti di annunciare l\'inizio della nuova stagione sportiva. Tante novità vi aspettano!', stato: 'PUBBLICATO', pubblicatoIl: new Date('2025-09-01'), organizationId: org.id },
      { titolo: 'Risultati weekend', contenuto: 'Ottimi risultati per le nostre squadre giovanili nel weekend appena trascorso.', stato: 'PUBBLICATO', pubblicatoIl: new Date('2026-02-25'), organizationId: org.id },
      { titolo: 'Torneo di Primavera - Iscrizioni aperte', contenuto: 'Aperte le iscrizioni per il torneo di primavera. Per info contattare la segreteria.', stato: 'BOZZA', organizationId: org.id },
    ],
  })

  // Members (soci)
  await prisma.member.createMany({
    data: [
      { nome: 'Roberto', cognome: 'Colombo', email: 'presidente@cittadiopera.it', quotaAssociativa: 50, pagato: true, organizationId: org.id },
      { nome: 'Laura', cognome: 'Bianchi', email: 'segreteria@cittadiopera.it', quotaAssociativa: 50, pagato: true, organizationId: org.id },
      { nome: 'Franco', cognome: 'Neri', email: 'neri@email.it', quotaAssociativa: 50, pagato: true, organizationId: org.id },
      { nome: 'Elena', cognome: 'Sala', email: 'sala@email.it', quotaAssociativa: 50, pagato: false, organizationId: org.id },
      { nome: 'Giorgio', cognome: 'Villa', email: 'villa@email.it', quotaAssociativa: 50, pagato: true, organizationId: org.id },
    ],
  })

  // Volunteers
  await prisma.volunteer.createMany({
    data: [
      { nome: 'Mario', cognome: 'Fumagalli', attivita: 'Gestione campo', dataInizio: new Date('2025-09-01'), oreSvolte: 45, organizationId: org.id },
      { nome: 'Anna', cognome: 'Cattaneo', attivita: 'Punto ristoro', dataInizio: new Date('2025-09-01'), oreSvolte: 30, organizationId: org.id },
    ],
  })

  // Federation
  await prisma.federation.create({
    data: { nome: 'FIGC - Federazione Italiana Giuoco Calcio', sigla: 'FIGC', numeroAffiliazione: '123456', stagione: '2025/26', organizationId: org.id },
  })

  // Sponsor
  await prisma.sponsor.createMany({
    data: [
      { nome: 'Bar Sport Opera', logo: '', link: '', organizationId: org.id },
      { nome: 'Pizzeria Da Giovanni', logo: '', link: '', organizationId: org.id },
    ],
  })

  // Price list items
  await prisma.priceListItem.createMany({
    data: [
      { nome: 'Quota Scuola Calcio', tipo: 'TARIFFA', importo: 350, periodicita: 'ANNUALE', organizationId: org.id, groupId: groups[2].id },
      { nome: 'Quota Settore Giovanile', tipo: 'TARIFFA', importo: 400, periodicita: 'ANNUALE', organizationId: org.id },
      { nome: 'Quota Prima Squadra', tipo: 'TARIFFA', importo: 500, periodicita: 'ANNUALE', organizationId: org.id, groupId: groups[7].id },
      { nome: 'Quota Associativa', tipo: 'TARIFFA', importo: 50, periodicita: 'ANNUALE', organizationId: org.id },
      { nome: 'Sconto fratelli', tipo: 'SCONTO', importo: 50, organizationId: org.id },
    ],
  })

  // Consents (5 types for 3 athletes)
  const consentTypes = ['Privacy', 'Immagini', 'Trattamento Dati', 'Comunicazioni', 'Regolamento']
  for (let i = 0; i < 3; i++) {
    for (const tipo of consentTypes) {
      await prisma.consent.create({
        data: {
          tipo,
          descrizione: `Consenso ${tipo} per l'atleta`,
          obbligatorio: tipo === 'Privacy' || tipo === 'Regolamento',
          athleteId: athletes[i].id,
          accettato: Math.random() > 0.3,
          dataAccettazione: Math.random() > 0.3 ? new Date() : null,
        },
      })
    }
  }

  // AppAccounts (10 attivi, 5 invitati)
  for (let i = 0; i < 15; i++) {
    await prisma.appAccount.create({
      data: {
        athleteId: athletes[i].id,
        email: `${athleteData[i].nome.toLowerCase()}.${athleteData[i].cognome.toLowerCase()}@email.it`,
        stato: i < 10 ? 'ATTIVO' : 'INVITATO',
        ruolo: 'ATLETA',
        inviatoIl: new Date(),
        attivatoIl: i < 10 ? new Date() : null,
      },
    })
  }

  // EnrollForms (2 moduli)
  await prisma.enrollForm.createMany({
    data: [
      { nome: 'Iscrizione Scuola Calcio 2025/26', stato: 'APERTO', groupId: groups[2].id, stagione: '2025/26', numRichieste: 12 },
      { nome: 'Iscrizione Settore Giovanile 2025/26', stato: 'APERTO', groupId: groups[3].id, stagione: '2025/26', numRichieste: 8 },
    ],
  })

  // Invoices (3 fatture attive)
  await prisma.invoice.createMany({
    data: [
      { numero: 'FA-2026-001', tipo: 'ATTIVA', importo: 2500, data: new Date('2026-01-15'), stato: 'EMESSA', partnerId: partner2.id },
      { numero: 'FA-2026-002', tipo: 'PASSIVA', importo: 1200, data: new Date('2026-01-20'), stato: 'PAGATA', partnerId: partner1.id },
      { numero: 'FA-2026-003', tipo: 'ATTIVA', importo: 800, data: new Date('2026-02-10'), stato: 'EMESSA', partnerId: partner2.id },
    ],
  })

  // Receipts (5 ricevute)
  await prisma.receipt.createMany({
    data: [
      { numero: 'RIC-2026-001', tipo: 'ENTRATA', importo: 350, data: new Date('2026-01-10') },
      { numero: 'RIC-2026-002', tipo: 'ENTRATA', importo: 350, data: new Date('2026-01-12') },
      { numero: 'RIC-2026-003', tipo: 'ENTRATA', importo: 400, data: new Date('2026-01-15') },
      { numero: 'RIC-2026-004', tipo: 'USCITA', importo: 150, data: new Date('2026-02-01'), firmaPresidente: true },
      { numero: 'RIC-2026-005', tipo: 'ENTRATA', importo: 500, data: new Date('2026-02-15') },
    ],
  })

  // Reasons (5 causali)
  await prisma.reason.createMany({
    data: [
      { name: 'Quota iscrizione', description: 'Quota annuale di iscrizione', type: 'ENTRATA', organizationId: org.id },
      { name: 'Contributo comunale', description: 'Contributo dal comune', type: 'ENTRATA', organizationId: org.id },
      { name: 'Acquisto materiale', description: 'Acquisto materiale sportivo', type: 'USCITA', organizationId: org.id },
      { name: 'Affitto strutture', description: 'Affitto campi e strutture', type: 'USCITA', organizationId: org.id },
      { name: 'Sponsorizzazione', description: 'Entrate da sponsor', type: 'ENTRAMBI', organizationId: org.id },
    ],
  })

  // Categories (4 categorie)
  await prisma.category.createMany({
    data: [
      { name: 'Quote associative', description: 'Entrate da quote soci e iscrizioni', organizationId: org.id },
      { name: 'Materiale sportivo', description: 'Spese per attrezzature e divise', organizationId: org.id },
      { name: 'Strutture', description: 'Affitti e manutenzione impianti', organizationId: org.id },
      { name: 'Sponsorizzazioni', description: 'Entrate da sponsor e partner', organizationId: org.id },
    ],
  })

  // ForecastRevenues (8 entrate previste)
  await prisma.forecastRevenue.createMany({
    data: [
      { description: 'Quota Martini Alessandro', amount: 350, dueDate: new Date('2026-03-01'), status: 'DA_PAGARE', athleteId: athletes[0].id, organizationId: org.id },
      { description: 'Quota Galli Matteo', amount: 350, dueDate: new Date('2026-03-01'), status: 'DA_PAGARE', athleteId: athletes[1].id, organizationId: org.id },
      { description: 'Quota Costa Lorenzo', amount: 350, dueDate: new Date('2026-03-15'), status: 'PAGATO', athleteId: athletes[2].id, organizationId: org.id },
      { description: 'Quota Greco Federico', amount: 400, dueDate: new Date('2026-04-01'), status: 'DA_PAGARE', athleteId: athletes[3].id, organizationId: org.id },
      { description: 'Quota Bruno Davide', amount: 400, dueDate: new Date('2026-04-01'), status: 'PARZIALE', athleteId: athletes[4].id, organizationId: org.id },
      { description: 'Contributo comunale Q2', amount: 2500, dueDate: new Date('2026-06-01'), status: 'DA_PAGARE', organizationId: org.id },
      { description: 'Sponsor Bar Sport', amount: 1000, dueDate: new Date('2026-05-01'), status: 'DA_PAGARE', organizationId: org.id },
      { description: 'Quota Moretti Luca', amount: 500, dueDate: new Date('2026-03-15'), status: 'PAGATO', athleteId: athletes[6].id, organizationId: org.id },
    ],
  })

  // ForecastExpenses (4 uscite previste)
  await prisma.forecastExpense.createMany({
    data: [
      { description: 'Acquisto divise estive', amount: 1500, dueDate: new Date('2026-04-01'), status: 'DA_PAGARE', partnerId: partner1.id, organizationId: org.id },
      { description: 'Affitto campo marzo', amount: 450, dueDate: new Date('2026-03-01'), status: 'PAGATO', organizationId: org.id },
      { description: 'Affitto campo aprile', amount: 450, dueDate: new Date('2026-04-01'), status: 'DA_PAGARE', organizationId: org.id },
      { description: 'Materiale allenamento', amount: 800, dueDate: new Date('2026-03-15'), status: 'DA_PAGARE', partnerId: partner1.id, organizationId: org.id },
    ],
  })

  // Compensations (2 compensi staff)
  await prisma.compensation.createMany({
    data: [
      { staffId: staffMembers[3].id, amount: 500, period: 'MENSILE', date: new Date('2026-03-01'), status: 'BOZZA', description: 'Compenso allenatore Verdi - Marzo', organizationId: org.id },
      { staffId: staffMembers[4].id, amount: 450, period: 'MENSILE', date: new Date('2026-03-01'), status: 'BOZZA', description: 'Compenso allenatore Ferrari - Marzo', organizationId: org.id },
    ],
  })

  // BankTransfer (sample)
  await prisma.bankTransfer.create({
    data: { walletFromId: walletBanca.id, walletToId: walletCassa.id, amount: 500, date: new Date('2026-02-15'), notes: 'Rifornimento cassa', organizationId: org.id },
  })

  // Assembly
  await prisma.assembly.create({
    data: {
      tipo: 'ORDINARIA',
      data: new Date('2025-12-15T18:00:00'),
      luogo: 'Sede Sociale',
      ordineGiorno: '1. Approvazione bilancio\n2. Rinnovo cariche sociali\n3. Varie ed eventuali',
      verbale: 'Assemblea regolarmente costituita con 25 soci presenti su 40 aventi diritto.',
      presenze: 25,
      organizationId: org.id,
    },
  })

  console.log('Seed completed successfully!')
  console.log(`  - Organization: ${org.ragioneSociale}`)
  console.log(`  - User: admin@clara-sport.it / password123`)
  console.log(`  - Seasons: 2`)
  console.log(`  - Groups: ${groups.length}`)
  console.log(`  - Athletes: ${athletes.length}`)
  console.log(`  - Staff: ${staffMembers.length}`)
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
