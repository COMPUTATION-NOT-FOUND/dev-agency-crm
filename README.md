# Dev Agency CRM

An Online Transaction Processing (OLTP) application designed to manage clients, projects, proposals, teams, and meetings for software development companies. The system demonstrates an end-to-end relational database design with role-based access, CRUD functionality, and automated business workflows using triggers and stored procedures. Built with **Next.js** (React), **Node.js** and **Oracle Database**.

**Live demo:** a read-only copy runs on Vercel with recorded sample data and no database behind it. Sign in with any demo account on the login page and look around every role. Changes aren't saved there. For the full workflow, run it locally with Oracle (below). <!-- TODO: add the Vercel URL once it is deployed -->

---

## Overview

This repository contains:

- A fully normalized Oracle database schema (up to 3NF) for client, proposal, project, team, and meeting management.
- DDL scripts to create tables, triggers, views, and stored procedures.
- A Node.js backend for API routing and database connectivity.
- A React.js frontend for user interaction and dynamic dashboards.
- Sample data to facilitate testing and demonstration of core functionalities.

---

## Features & Use Cases

1. **User Login & Authentication**  
   - Authenticate users, verify their roles, and redirect them to role-specific dashboards.

2. **Client Management**  
   - Manage client company details, view linked proposals and projects, and handle client relationships.  

3. **Contact Management**  
   - Add, update, and manage individual client contacts, assigning primary contacts per client.

4. **Proposal Management**  
   - Allow sales reps and clients to create, view, and track proposals with pricing and status updates.

5. **Project Management**  
   - Create and manage client-linked projects with assigned teams, milestones, and progress tracking.

6. **Team Management**  
   - Manage team member details, project assignments, and workloads across projects.

7. **Meeting Management**  
   - Schedule and log meetings associated with clients or projects.

8. **Dashboard & Reports**  
   - Display key performance metrics and generate reports on sales, clients, and project progress via stored procedures.

9. **Client Self-Service Portal**  
   - Enable clients to create and view proposals, check proposal status, quote prices, and make payments.

---

## Goals

  - Design and implement a fully functional CRM system for a software agency with end-to-end relational database integration, demonstrating normalization and data integrity in a real-world OLTP scenario.  
  - Implement role-based dashboards, access control, and automated business workflows using triggers and stored procedures. 
  - Provide a scalable, maintainable, and user-friendly web application using **Node.js** and **React.js** integrated with **Oracle RDBMS**.

---

## Getting Started

### Prerequisites

- Node.js 20 or newer
- Docker (runs Oracle Database Free), or any Oracle 19c+ database you can reach

### 1. Start Oracle

```bash
docker compose up -d          # Oracle Database Free, user crm/crm on FREEPDB1
```

The first start takes a few minutes while Oracle initialises.

### 2. Configure and load the database

```bash
cd client
npm install
cp .env.example .env.local    # already points at the Docker database
npm run db:setup              # tables, procedures, triggers and demo data
```

`npm run db:setup -- --no-seed` creates an empty schema instead.

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Every demo account uses the password `demo1234`.

| Role | Sign in as | Lands on |
|---|---|---|
| Admin | ayesha@lumenlabs.test | Proposals to review, late invoices, revenue |
| Project manager | omar@lumenlabs.test | Late milestones, projects, who has room |
| Developer | bilal@lumenlabs.test | Today's tasks, overdue first |
| Client | leila@saffronbistro.test (live demo: tariq@indusfreight.test) | What they owe, project progress |

The demo data is a small software house, Lumen Labs: 1 admin, 4 project managers, 15 developers and 12 client companies, with 22 proposals at every stage. Dates are relative to the day you run `db:setup`, so there is always something late, due this week and recently finished.

### SQL Developer connection

Username `crm`, password `crm`, host `localhost`, port `1521`, service name `FREEPDB1`.

---

## Walkthrough: one project from request to payment

Every step below calls a stored procedure, and the triggers write an audit row to `project_events` for each one. That table drives the activity feeds and each project's timeline.

1. **The client asks for work.** Sign in as Leila, click **Request a project** and send a proposal. `create_client_proposal` saves it, and `trg_proposal_events` logs "submitted".
2. **The admin decides.** Sign in as Ayesha. The new proposal is at the top of **Needs you**. Approving it runs `approve_proposal` and assigning a manager runs `assign_pm_to_proposal`. Rejecting it with a reason (`reject_proposal`) shows the reason to the client, who can rework and resend it (`rework_proposal`).
3. **The PM plans it.** Sign in as Omar. Add milestones and tasks (`create_task`, `create_subtask`) and put developers on the project (`assign_dev_to_proj_tasks`). **Who has room** shows each developer's load out of a 3-project limit.
4. **Developers do the work.** Sign in as Bilal. **Your work today** lists overdue, in-progress and due-this-week tasks. Claiming a task runs `lock_task`, which refuses a fourth active project. Moving it along runs `review_task`, and `trg_task_events` logs each start and finish.
5. **The PM closes it.** When every milestone is done, the PM dashboard shows **ready to sign off**. `complete_project` marks the project completed and raises the client's invoice.
6. **The client pays.** Leila sees **Pay $X** in Needs you. Paying runs `mark_invoice_paid`. `mark_overdue_invoices` flags anything past due each time invoices are loaded, so the admin sees who to chase.

Open any project and the **Lifecycle** panel (`get_project_lifecycle`) shows where it is in this flow, and the timeline (`get_project_events`) shows who did what and when.

### Access rules

Each API route checks the signed-in user's role and ownership (`client/lib/access.ts`). A client only sees their own proposals, projects and invoices, and a developer only sees the projects they are on.

---

## Deploying the read-only demo (Vercel)

With `NEXT_PUBLIC_DEMO_MODE=1` the app needs no database:

- Every `/api` GET is answered from `client/demo/fixtures.json`, keyed by role, path and query.
- Writes return 403, and the page shows a "changes aren't saved" toast.
- Sign-in accepts the four demo accounts with `demo1234`. Registration is off.

1. Import the repo in Vercel and set **Root Directory** to `client`.
2. Add the environment variables `NEXT_PUBLIC_DEMO_MODE=1` and `SESSION_SECRET` (any random string, 16+ characters).
3. Set the production branch to `release` and deploy.

To refresh the sample data after changing the schema or seed:

```bash
npm run db:setup && npm run dev      # local app on a fresh database
npm run demo:record                  # signs in as each role and saves every API response
```

The recorder needs a local Chrome, or Edge with `BROWSER_CHANNEL=msedge`. It writes no password hashes.

---

## Credits

Originally built by [LeonaKV18](https://github.com/LeonaKV18), Hadiya and Anis29017. This fork adds the one-command Oracle setup, demo data, role dashboards, the full proposal-to-payment workflow and the read-only demo mode.
