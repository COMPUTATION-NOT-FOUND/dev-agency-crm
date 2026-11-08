// Writes SQL/seed.sql: demo data for a fictional software house, "Lumen Labs".
//   node scripts/generate-seed.mjs
// Every date is relative to SYSDATE, so the demo always looks current whenever it is loaded.
// Every account's password is "demo1234" (stored as a bcrypt hash).
import { writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'SQL', 'seed.sql')

// bcrypt hash of "demo1234" (cost 10). Fixed so the file does not change on every run.
const PASSWORD = '$2b$10$9WyxmRj/FHLRk92p2E4Fb.KFYzbj57uvAC3jeTiN9ga87UdQPQYoG'

// Small deterministic random generator, so the output is the same on every run.
let state = 20261108
const rand = () => ((state = (state * 1103515245 + 12345) % 2147483648) / 2147483648)
const pick = (list) => list[Math.floor(rand() * list.length)]

const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`)
// Multi-line text: joined with CHR(10) so every statement stays on one line.
const text = (lines) => lines.map(q).join(' || CHR(10) || ')
const day = (n) => (n === 0 ? 'TRUNC(SYSDATE)' : `TRUNC(SYSDATE) ${n > 0 ? '+' : '-'} ${Math.abs(n)}`)
const at = (n, hour = 10) => `${day(n)} + ${hour}/24`
const stamp = (n, hour = 10) => `CAST(${at(n, hour)} AS TIMESTAMP)`

const sql = []
const emit = (s) => sql.push(s)

// ---------------------------------------------------------------- people
const users = []
const addUser = (role, name, email, active = 1) => {
  const id = users.length + 1
  users.push({ id, role, name, email, active })
  return id
}

const admin = addUser('admin', 'Ayesha Siddiqui', 'ayesha@lumenlabs.test')

const pms = Object.fromEntries(
  [
    ['omar', 'Omar Farooq'],
    ['hira', 'Hira Malik'],
    ['daniel', 'Daniel Brooks'],
    ['sana', 'Sana Iqbal'],
  ].map(([key, name]) => [key, addUser('pm', name, `${key}@lumenlabs.test`)]),
)

const devs = Object.fromEntries(
  [
    ['bilal', 'Bilal Ahmed'],
    ['zainab', 'Zainab Raza'],
    ['hamza', 'Hamza Sheikh'],
    ['mariam', 'Mariam Qureshi'],
    ['ali', 'Ali Hassan'],
    ['fatima', 'Fatima Noor'],
    ['usman', 'Usman Tariq'],
    ['areeba', 'Areeba Khan'],
    ['saad', 'Saad Mirza'],
    ['laiba', 'Laiba Javed'],
    ['ethan', 'Ethan Cole'],
    ['priya', 'Priya Nair'],
    ['faris', 'Faris Haddad'],
    ['maya', 'Maya Lindqvist'],
  ].map(([key, name]) => [key, addUser('developer', name, `${key}@lumenlabs.test`)]),
)
// A former employee: kept for history, cannot sign in.
addUser('developer', 'Kamran Butt', 'kamran@lumenlabs.test', 0)

// Client companies. lastSeen = days since the last interaction (more than ~182 means inactive).
const companies = [
  { key: 'indus', company: 'Indus Freight Co.', domain: 'indusfreight.test', lastSeen: 1,
    contacts: [['Tariq Mehmood', 'tariq', '+92 300 111 2034'], ['Rabia Anwar', 'rabia', '+92 321 554 0912']] },
  { key: 'crescent', company: 'Crescent Textiles', domain: 'crescenttextiles.test', lastSeen: 3,
    contacts: [['Imran Qadir', 'imran', '+92 42 3577 1180'], ['Nadia Shah', 'nadia', '+92 333 410 7765'], ['Junaid Akhtar', 'junaid', '+92 300 845 2210']] },
  { key: 'medina', company: 'Medina Health Clinics', domain: 'medinahealth.test', lastSeen: 2,
    contacts: [['Dr. Sobia Rehman', 'sobia', '+92 51 2290 4417'], ['Kashif Ali', 'kashif', '+92 345 201 3398']] },
  { key: 'saffron', company: 'Saffron Bistro Group', domain: 'saffronbistro.test', lastSeen: 6,
    contacts: [['Leila Haddad', 'leila', '+971 4 388 2290'], ['Marco Bianchi', 'marco', '+971 50 771 4402']] },
  { key: 'northline', company: 'Northline Realty', domain: 'northline.test', lastSeen: 12,
    contacts: [['James Whitaker', 'james', '+44 20 7946 0331'], ['Aisha Begum', 'aisha', '+44 7700 900 412']] },
  { key: 'brightpath', company: 'BrightPath Academy', domain: 'brightpath.test', lastSeen: 4,
    contacts: [['Saima Yousuf', 'saima', '+92 21 3453 8890'], ['Owais Rafiq', 'owais', '+92 312 668 1047']] },
  { key: 'harbor', company: 'Harbor Mutual Insurance', domain: 'harbormutual.test', lastSeen: 9,
    contacts: [['Rachel Kim', 'rachel', '+1 415 555 0142'], ['Tom Alvarez', 'tom', '+1 415 555 0178'], ['Grace Liu', 'grace', '+1 415 555 0119']] },
  { key: 'verde', company: 'Verde Agritech', domain: 'verdeagri.test', lastSeen: 21,
    contacts: [['Asad Chaudhry', 'asad', '+92 41 2613 559']] },
  { key: 'atlas', company: 'Atlas Retail', domain: 'atlasretail.test', lastSeen: 8,
    contacts: [['Hassan Javed', 'hassan', '+92 21 3587 2201'], ['Mehwish Ali', 'mehwish', '+92 300 902 6634']] },
  { key: 'kestrel', company: 'Kestrel Pay', domain: 'kestrelpay.test', lastSeen: 15,
    contacts: [['Sophie Martin', 'sophie', '+33 1 70 36 41 22'], ['Yusuf Demir', 'yusuf', '+90 212 555 0193']] },
  { key: 'pinecrest', company: 'Pinecrest Dental', domain: 'pinecrestdental.test', lastSeen: 231,
    contacts: [['Dr. Alan Reyes', 'alan', '+1 503 555 0164']] },
  { key: 'orbit', company: 'Orbit Coworking', domain: 'orbitcowork.test', lastSeen: 40,
    contacts: [['Zara Sheikh', 'zara', '+92 42 3520 7781']] },
]

const clients = {}
companies.forEach((c, i) => {
  const [name, local] = c.contacts[0]
  const userId = addUser('client', name, `${local}@${c.domain}`)
  clients[c.key] = { ...c, id: i + 1, userId }
})

for (const u of users) {
  emit(`INSERT INTO users (user_id, role, email, name, password, is_active) VALUES (${u.id}, ${q(u.role)}, ${q(u.email)}, ${q(u.name)}, ${q(PASSWORD)}, ${u.active});`)
}
let contactId = 0
for (const c of Object.values(clients)) {
  emit(`INSERT INTO clients (client_id, user_id, company_name, last_interaction) VALUES (${c.id}, ${c.userId}, ${q(c.company)}, ${stamp(-c.lastSeen)});`)
  c.contacts.forEach(([name, local, phone], i) => {
    emit(`INSERT INTO contacts (contact_id, user_id, client_id, full_name, email, phone, contact_type) VALUES (${++contactId}, ${c.userId}, ${c.id}, ${q(name)}, ${q(`${local}@${c.domain}`)}, ${q(phone)}, ${q(['primary', 'secondary', 'tertiary'][i])});`)
  })
}

// ---------------------------------------------------------------- proposals and projects
// start: days ago the proposal was created. close: expected close, days from today.
// progress: share of the plan that should be done today. slipping: one past-due task is still open.
const projects = [
  // Running projects (status in_progress). PM limit is 5, developer limit is 3 projects.
  { client: 'indus', pm: 'omar', title: 'Shipment tracking portal', status: 'in_progress', value: 48000, hours: 960, start: 70, close: 45, progress: 0.55,
    devs: ['bilal', 'zainab', 'hamza'], features: ['Live shipment map', 'Customer notifications'], slipping: true,
    description: 'Customer-facing portal where shippers book loads, track containers on a live map and download proof of delivery.' },
  { client: 'crescent', pm: 'omar', title: 'Dye-house ERP integration', status: 'in_progress', value: 62000, hours: 1240, start: 95, close: 20, progress: 0.8,
    devs: ['ali', 'fatima'], features: ['Batch costing sync', 'Inventory reconciliation'],
    description: 'Connect the dye-house floor system to SAP Business One so batch costs and stock levels sync every 15 minutes.' },
  { client: 'medina', pm: 'omar', title: 'Patient appointment app', status: 'in_progress', value: 38000, hours: 760, start: 40, close: 75, progress: 0.3,
    devs: ['mariam', 'usman', 'zainab'], features: ['Booking and reminders', 'Doctor schedules'],
    description: 'iOS and Android app for booking clinic appointments, with SMS reminders and a schedule view for doctors.' },
  { client: 'harbor', pm: 'omar', title: 'Claims intake workflow', status: 'in_progress', value: 85000, hours: 1700, start: 55, close: 60, progress: 0.4,
    devs: ['ethan', 'priya', 'bilal'], features: ['Claim form and uploads', 'Adjuster queue'], slipping: true,
    description: 'Replace the paper claims form with an online intake flow that routes each claim to the right adjuster.' },
  { client: 'saffron', pm: 'hira', title: 'Online ordering and loyalty', status: 'in_progress', value: 29000, hours: 580, start: 50, close: 30, progress: 0.6,
    devs: ['areeba', 'saad'], features: ['Menu and checkout', 'Loyalty points'],
    description: 'Ordering site for six restaurants with one shared loyalty programme and kitchen display integration.' },
  { client: 'brightpath', pm: 'hira', title: 'Student learning portal', status: 'in_progress', value: 41000, hours: 820, start: 30, close: 90, progress: 0.2,
    devs: ['laiba', 'usman', 'maya'], features: ['Course pages', 'Assignment grading'],
    description: 'Learning portal for 1,200 students: course pages, assignment upload, grading and parent progress reports.' },
  { client: 'atlas', pm: 'daniel', title: 'POS and inventory sync', status: 'in_progress', value: 54000, hours: 1080, start: 80, close: 10, progress: 0.85,
    devs: ['faris', 'hamza', 'mariam'], features: ['Store stock sync', 'Reorder alerts'], slipping: true,
    description: 'Sync stock across 14 stores and the warehouse, and raise reorder alerts when shelf stock runs low.' },
  { client: 'kestrel', pm: 'daniel', title: 'KYC onboarding flow', status: 'in_progress', value: 72000, hours: 1440, start: 35, close: 85, progress: 0.25,
    devs: ['priya', 'ethan', 'areeba'], features: ['Identity checks', 'Risk review dashboard'],
    description: 'Customer onboarding with document scanning, liveness check and a risk-review dashboard for the compliance team.' },
  { client: 'northline', pm: 'sana', title: 'Property listings site', status: 'in_progress', value: 26000, hours: 520, start: 45, close: 25, progress: 0.65,
    devs: ['saad', 'laiba'], features: ['Listing search', 'Viewing requests'],
    description: 'Public listings site with map search, saved searches and viewing requests that go straight to agents.' },

  // Finished projects.
  { client: 'indus', pm: 'daniel', title: 'Driver mobile app', status: 'completed', value: 34000, hours: 680, start: 260, close: -120, devs: ['bilal', 'faris'],
    features: ['Route list', 'Proof of delivery'], invoice: 'paid',
    description: 'Android app for drivers: daily route list, photo proof of delivery and offline sync.' },
  { client: 'crescent', pm: 'hira', title: 'Quality inspection tablets', status: 'completed', value: 22000, hours: 440, start: 200, close: -75, devs: ['ali', 'fatima'],
    features: ['Inspection checklist', 'Defect photos'], invoice: 'paid',
    description: 'Tablet app for fabric inspectors with checklists, defect photos and a daily defect report.' },
  { client: 'saffron', pm: 'sana', title: 'Kitchen display system', status: 'completed', value: 18000, hours: 360, start: 150, close: -40, devs: ['areeba', 'saad'],
    features: ['Order queue', 'Prep timers'], invoice: 'overdue',
    description: 'Kitchen screens that show incoming orders by station with prep timers.' },
  { client: 'pinecrest', pm: 'sana', title: 'Clinic website refresh', status: 'completed', value: 9500, hours: 190, start: 300, close: -235, devs: ['laiba'],
    features: ['New pages', 'Booking widget'], invoice: 'paid',
    description: 'New website with treatment pages and an embedded booking widget.' },
  { client: 'medina', pm: 'omar', title: 'Lab results portal', status: 'completed', value: 27000, hours: 540, start: 120, close: -12, devs: ['mariam', 'usman'],
    features: ['Result upload', 'Patient access'], invoice: 'pending',
    description: 'Secure portal where labs upload results and patients view them with a one-time code.' },

  // Waiting for the admin: submitted, some with a PM already assigned.
  { client: 'verde', title: 'Farm sensor dashboard', status: 'submitted', value: 31000, hours: 620, start: 3, close: 120,
    description: 'Dashboard for soil moisture and weather sensors across 40 farms, with irrigation alerts by SMS.' },
  { client: 'orbit', pm: 'sana', title: 'Desk booking and billing', status: 'submitted', value: 16000, hours: 320, start: 6, close: 70,
    description: 'Members book desks and meeting rooms; invoices are generated monthly from usage.' },
  { client: 'harbor', title: 'Agent commission statements', status: 'submitted', value: 24000, hours: 480, start: 1, close: 100,
    description: 'Monthly commission statements for 300 agents, generated from the policy system as PDFs.' },
  { client: 'atlas', pm: 'hira', title: 'Customer loyalty app', status: 'submitted', value: 36000, hours: 720, start: 9, close: 110,
    description: 'Loyalty app with digital receipts, points and store-specific offers.' },

  // Sent back to the client.
  { client: 'kestrel', title: 'Crypto wallet add-on', status: 'rejected', value: 95000, hours: 1900, start: 25, close: 150,
    adminComment: 'We cannot take on custody features until Kestrel has its e-money licence. Happy to scope the read-only balance view instead.',
    description: 'Add a crypto wallet to the Kestrel Pay app with buy, sell and transfer.' },
  { client: 'northline', title: 'Tenant maintenance requests', status: 'rejected', value: 8000, hours: 160, start: 18, close: 40,
    adminComment: 'The budget does not cover the requested scope. Please confirm whether the landlord mobile app is needed in phase 1.',
    description: 'Tenants report repairs with photos; landlords and contractors track each job.' },

  // Drafts the client has not submitted yet.
  { client: 'brightpath', title: 'Parent mobile app', status: 'draft', value: 22000, hours: 440, start: 2, close: 140,
    description: 'Companion app for parents: attendance alerts, fee payments and teacher messages.' },
  { client: 'medina', title: 'Telehealth video visits', status: 'draft', value: null, hours: null, start: 1, close: 160,
    description: 'Video consultations booked through the appointment app.' },
]

// Phases every project goes through. {a}/{b} are the project's two main features.
const phases = [
  { title: 'Discovery and SRS sign-off', share: 0.15, tasks: ['Stakeholder interviews', 'Write the SRS', 'Client sign-off on scope'] },
  { title: 'UX design', share: 0.15, tasks: ['Wireframes for key screens', 'Clickable prototype', 'Usability review with client'] },
  { title: 'Build: {a}', share: 0.25, tasks: ['Data model and API for {a}', '{a} screens', 'Integration tests for {a}'] },
  { title: 'Build: {b}', share: 0.25, tasks: ['API for {b}', '{b} screens', 'Edge cases and error states for {b}'] },
  { title: 'Testing and launch', share: 0.2, tasks: ['Regression test pass', 'User acceptance testing', 'Production release and handover'] },
]

let taskId = 0
let meetingId = 0
let participantId = 0
let invoiceId = 0
const tasks = []
const meetings = []

projects.forEach((p, i) => {
  p.id = i + 1
  const client = clients[p.client]
  const pmId = p.pm ? pms[p.pm] : null
  const done = p.status === 'completed'
  const running = p.status === 'in_progress'
  const actualHours = running ? Math.round(p.hours * p.progress * (p.slipping ? 1.2 : 0.95)) : done ? Math.round(p.hours * 1.05) : null

  emit(
    `INSERT INTO proposals (proposal_id, client_id, pm_user_id, title, description, estimated_hours, actual_hours, value, status, admin_comments, srs_approved, created_at, expected_close, actual_close, functional_requirements, non_functional_requirements, client_comments) VALUES (` +
      [
        p.id, client.id, pmId ?? 'NULL', q(p.title), q(p.description), p.hours ?? 'NULL', actualHours ?? 'NULL', p.value ?? 'NULL', q(p.status),
        q(p.adminComment ?? (running || done ? 'Approved. Scope and budget match the SRS.' : null)),
        running || done ? 1 : 0,
        stamp(-p.start, 9),
        day(p.close),
        done ? day(p.close + 4) : 'NULL',
        p.features ? q(`${p.features[0]}; ${p.features[1]}; admin console; role-based access`) : q('To be detailed in discovery.'),
        q('Works on current Chrome, Safari and Edge; pages load in under 2 seconds on 4G; data encrypted at rest.'),
        p.status === 'rejected' ? q('Understood, we will revise the scope and resubmit.') : 'NULL',
      ].join(', ') +
      ');',
  )

  if (!running && !done) return

  // Lay the phases out between kickoff and expected close.
  const kickoff = -p.start + 7
  const span = p.close - kickoff
  let cursor = kickoff
  const today = running ? p.progress : 1
  let shareSoFar = 0
  let slipUsed = false
  let devTurn = 0

  for (const phase of phases) {
    const name = (s) => s.replace('{a}', p.features[0]).replace('{b}', p.features[1])
    const phaseStart = cursor
    const phaseEnd = Math.round(cursor + span * phase.share)
    cursor = phaseEnd
    const phaseFrom = shareSoFar
    shareSoFar += phase.share

    const milestone = { id: ++taskId, project: p.id, parent: null, title: name(phase.title), due: phaseEnd, lockedBy: null, priority: 'High' }
    tasks.push(milestone)
    const subs = []
    phase.tasks.forEach((t, k) => {
      const point = phaseFrom + (phase.share * (k + 1)) / phase.tasks.length
      const due = Math.round(phaseStart + ((phaseEnd - phaseStart) * (k + 1)) / phase.tasks.length)
      let status = point <= today + 0.001 ? 'done' : point - phase.share / phase.tasks.length < today ? 'in_progress' : 'todo'
      // A slipping project has one task that is past its due date and still open.
      if (running && p.slipping && !slipUsed && status === 'done' && due < -2 && due > -20) {
        status = 'in_progress'
        slipUsed = true
      }
      const dev = devs[p.devs[devTurn++ % p.devs.length]]
      subs.push({
        id: ++taskId, project: p.id, parent: milestone.id, title: name(t), due, status,
        lockedBy: status === 'todo' && rand() < 0.6 ? null : dev,
        completed: status === 'done' ? Math.min(due + Math.round(rand() * 3) - 1, -1) : null,
        priority: k === phase.tasks.length - 1 ? 'High' : pick(['Medium', 'Medium', 'Low', 'High']),
      })
    })
    milestone.status = subs.every((s) => s.status === 'done') ? 'done' : subs.some((s) => s.status !== 'todo') ? 'in_progress' : 'todo'
    milestone.completed = milestone.status === 'done' ? Math.max(...subs.map((s) => s.completed)) : null
    tasks.push(...subs)
  }
  // Make sure every developer on the team holds at least one task, so they show up as team members.
  for (const key of p.devs) {
    if (!tasks.some((t) => t.project === p.id && t.lockedBy === devs[key])) {
      const free = tasks.find((t) => t.project === p.id && t.parent && t.lockedBy == null)
      if (free) free.lockedBy = devs[key]
    }
  }

  // Meetings: kickoff, design review, regular check-ins, and upcoming ones for running projects.
  const team = p.devs.map((k) => devs[k])
  const addMeeting = (type, subject, when, hour, status, minutes, people) => {
    const id = ++meetingId
    meetings.push({ id, project: p.id, type, subject, when, hour, status, minutes, people })
  }
  addMeeting('Kickoff', `${p.title}: kickoff`, kickoff, 11, 'completed',
    ['Agreed scope, budget and launch date.', `Main features: ${p.features.join(' and ')}.`, `${client.contacts[0][0]} is the decision maker on the client side.`, 'Next: discovery interviews this week.'],
    [pmId, client.userId, ...team])
  addMeeting('Design review', `${p.title}: design review`, kickoff + Math.round(span * 0.3), 15, kickoff + span * 0.3 < 0 ? 'completed' : 'scheduled',
    kickoff + span * 0.3 < 0 ? ['Client approved the prototype with two changes.', 'Change requests logged as tasks.'] : null,
    [pmId, client.userId, team[0]])
  if (running) {
    addMeeting('Weekly check-in', `${p.title}: weekly check-in`, -7 + (i % 3), 10, 'completed',
      [`Progress: about ${Math.round(p.progress * 100)}% of the plan done.`, p.slipping ? 'One task is behind schedule; the PM will re-plan this week.' : 'On track.', 'No new risks.'],
      [pmId, client.userId, ...team])
    addMeeting('Weekly check-in', `${p.title}: weekly check-in`, (i % 5) + 1, i % 2 ? 14 : 10, 'scheduled', null, [pmId, client.userId, ...team])
    if (i % 3 === 0) addMeeting('Sprint demo', `${p.title}: sprint demo`, (i % 4) + 3, 16, 'scheduled', null, [pmId, client.userId, ...team])
  } else {
    addMeeting('Handover', `${p.title}: handover`, p.close + 2, 11, 'completed',
      ['Delivered source, credentials and runbook.', 'Warranty period: 60 days.'], [pmId, client.userId, team[0]])
  }

  // Invoices: 30% deposit on approval for running projects; the full balance for finished ones.
  if (running) {
    invoiceId++
    emit(`INSERT INTO invoices (invoice_id, client_id, proposal_id, amount, issue_date, due_date, status) VALUES (${invoiceId}, ${client.id}, ${p.id}, ${Math.round(p.value * 0.3)}, ${day(kickoff)}, ${day(kickoff + 30)}, ${q(kickoff + 30 < -45 && i % 4 === 1 ? 'overdue' : 'paid')});`)
  } else {
    invoiceId++
    const issued = p.close + 4
    emit(`INSERT INTO invoices (invoice_id, client_id, proposal_id, amount, issue_date, due_date, status) VALUES (${invoiceId}, ${client.id}, ${p.id}, ${p.value}, ${day(issued)}, ${day(issued + 30)}, ${q(p.invoice)});`)
  }
})

for (const t of tasks) {
  emit(
    `INSERT INTO tasks (task_id, proposal_id, parent_task_id, locked_by, title, description, status, due_date, completed_date, priority) VALUES (` +
      [t.id, t.project, t.parent ?? 'NULL', t.lockedBy ?? 'NULL', q(t.title), t.parent ? 'NULL' : q(`Milestone: ${t.title}`), q(t.status), day(t.due), t.completed == null ? 'NULL' : day(t.completed), q(t.priority)].join(', ') +
      ');',
  )
}
for (const m of meetings) {
  emit(
    `INSERT INTO meetings (meeting_id, proposal_id, meeting_type, scheduled_start_date, scheduled_end_date, subject, minutes_of_meeting, status) VALUES (` +
      [m.id, m.project, q(m.type), at(m.when, m.hour), at(m.when, m.hour + 1), q(m.subject), m.minutes ? text(m.minutes) : 'NULL', q(m.status)].join(', ') +
      ');',
  )
  for (const userId of [...new Set(m.people.filter(Boolean))]) {
    emit(`INSERT INTO meeting_participants (participant_id, meeting_id, user_id) VALUES (${++participantId}, ${m.id}, ${userId});`)
  }
}

// The triggers move last_interaction to each new proposal/meeting; set the intended values last.
for (const c of Object.values(clients)) {
  emit(`UPDATE clients SET last_interaction = ${stamp(-c.lastSeen)} WHERE client_id = ${c.id};`)
}

// Rows were inserted with explicit ids; move each identity past them so the app can insert new rows.
for (const [table, col] of [['users', 'user_id'], ['clients', 'client_id'], ['contacts', 'contact_id'], ['proposals', 'proposal_id'], ['tasks', 'task_id'], ['meetings', 'meeting_id'], ['meeting_participants', 'participant_id'], ['invoices', 'invoice_id']]) {
  emit(`ALTER TABLE ${table} MODIFY ${col} GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);`)
}

// Check the business limits the procedures enforce, so the demo never starts in a broken state.
for (const [key, id] of Object.entries(pms)) {
  const n = projects.filter((p) => p.pm === key && p.status === 'in_progress').length
  if (n > 5) throw new Error(`PM ${key} runs ${n} projects (limit 5)`)
}
for (const [key, id] of Object.entries(devs)) {
  const n = new Set(tasks.filter((t) => t.lockedBy === id && projects[t.project - 1].status === 'in_progress').map((t) => t.project)).size
  if (n > 3) throw new Error(`Developer ${key} is on ${n} running projects (limit 3)`)
}

const header = [
  '-- Demo data for Lumen Labs, a fictional software house. Generated by client/scripts/generate-seed.mjs; do not edit by hand.',
  '-- Every account signs in with the password demo1234. Dates are relative to SYSDATE.',
  `-- ${users.length} users, ${Object.keys(clients).length} clients, ${projects.length} proposals, ${tasks.length} tasks, ${meetings.length} meetings, ${invoiceId} invoices.`,
  '',
]
writeFileSync(out, header.join('\n') + sql.join('\n') + '\nCOMMIT;\n')
console.log(header[2].slice(3))
