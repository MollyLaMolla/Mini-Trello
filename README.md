# 📋 Mini Trello

A polished Trello-inspired workspace manager built with Next.js, TypeScript, Tailwind CSS, Prisma, MongoDB Atlas, Auth.js, and lightweight realtime sync.

---

## 🧠 Overview

Mini Trello is a full-stack productivity app focused on collaborative boards, clean UI, and a practical modern web stack.

It includes authentication with Google, personal and shared boards, drag-and-drop task management, card details, activity history, invites, archive flows, and live board refresh through a separate realtime service.

The project is designed as a real product-style build rather than a static demo, with production deployment split between **Vercel** for the web app and **Render** for the realtime Socket.IO server.

---

## 📸 Preview

![Mini Trello Screenshot](./public/mini-trello-rouge.vercel.app_.png)

---

## 🔥 Features

- 🧭 **Dedicated product shell** with homepage, projects dashboard, settings, and profile
- 🔐 **Google authentication** powered by Auth.js and Prisma Adapter
- 🗂️ **Board management** with owned and shared workspaces
- 🧱 **Column and task CRUD** with drag-and-drop interactions
- 📝 **Task details** with description, comments, checklist, label, assignee, due date, and archive support
- 🕘 **Project activity feed** trimmed to recent, useful events
- 👥 **Project invites** with accept / decline flow and member management
- 📦 **Archived task dialog** with filtering and recovery actions
- ⚡ **Realtime board sync** with Socket.IO for presence and refresh events
- 📱 **Responsive interface** with a compact left-side navigation shell

---

## 🎯 Product Highlights

- **Home** works as a real product entry point, not just a setup screen
- **Projects** separates owned and shared boards for faster navigation
- **Settings** acts as the access and invite inbox surface
- **Profile** summarizes account identity, board access, and recent work
- **Workspace board** stays focused on speed, density, and day-to-day task flow

---

## 🛠️ Tech Stack

**Frontend:**
- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4

**Auth & Data:**
- Auth.js / NextAuth
- Prisma
- MongoDB Atlas

**Realtime & Interaction:**
- Socket.IO
- dnd-kit

**Deployment:**
- Vercel for the main app
- Render for the realtime server

---

## 🧩 Main Capabilities

- Create boards and default lanes quickly
- Organize tasks across columns with drag and drop
- Open full task details without leaving the board flow
- Invite collaborators by email
- Accept project invites from a dedicated inbox
- Track presence and recent updates in shared boards
- Keep archived work accessible without cluttering active lanes

---

## 🚀 Local Development

```bash
# install dependencies
npm install

# generate Prisma client if needed
npm run postinstall

# start Next.js + realtime server
npm run dev
```

`npm run dev` starts both the main Next.js app and the local Socket.IO realtime server.

---

## 🔐 Environment Variables

Create a local `.env` file using `.env.example`.

Required values:

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `REALTIME_INTERNAL_SECRET`

Optional / deployment-specific values:

- `REALTIME_PORT`
- `REALTIME_SERVER_URL`
- `NEXT_PUBLIC_REALTIME_URL`

---

## 🌍 Deployment

**Web app:** Vercel  
**Realtime server:** Render  
**Database:** MongoDB Atlas

Production notes:

- Vercel serves the main app and server actions
- Render hosts the standalone Socket.IO realtime process
- Atlas provides the shared MongoDB database
- Google OAuth must include the production callback URL

---

## 🌐 Live Demo

[Try Mini Trello](https://mini-trello-rouge.vercel.app/)

---

## 📁 Project Structure

- `src/app` — routes, layouts, and UI surfaces
- `src/app/projects/[slug]` — main board workspace and actions
- `src/lib` — shared app, database, projects, and realtime helpers
- `prisma/schema.prisma` — MongoDB data model
- `scripts/realtime-server.cjs` — standalone realtime Socket.IO server
- `.env.example` — environment variable template

---

## ✅ Status

Mini Trello is currently in a strong MVP state with:

- authenticated users
- collaborative boards
- invite flow
- archive flow
- activity tracking
- live sync infrastructure
- production deployment

---

## 📄 License

This project is licensed under the ISC License.
