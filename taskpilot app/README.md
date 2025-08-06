# TaskPilot ✨

A beautiful, modern task management application built with React, Convex, and TailwindCSS.

## Features

- ✨ **Beautiful UI**: Modern glass morphism design with smooth animations
- 📅 **Date & Time Management**: Schedule tasks with specific dates and times
- 🔔 **Smart Reminders**: Browser notifications for due tasks
- 📊 **Task Statistics**: Visual overview of your productivity
- 🎯 **Task Filtering**: View all, pending, or completed tasks
- ✏️ **Inline Editing**: Edit tasks directly in the list
- 📱 **Responsive Design**: Works perfectly on all devices
- ⚡ **Real-time Updates**: Powered by Convex for instant synchronization

## Tech Stack

- **Frontend**: React 19, TypeScript, TailwindCSS
- **Backend**: Convex (real-time database)
- **Authentication**: Convex Auth
- **Notifications**: Browser Notification API + Sonner
- **Deployment**: GitHub Pages

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/taskpilot.git
cd taskpilot
```

2. Install dependencies:
```bash
npm install
```

3. Set up Convex:
```bash
npx convex dev
```

4. Start the development server:
```bash
npm run dev
```

## Deployment

### GitHub Pages

1. Update the `base` in `vite.config.ts` to match your repository name:
```typescript
export default defineConfig({
  base: '/your-repo-name/',
  // ... rest of config
})
```

2. Set up your Convex deployment URL in GitHub Secrets:
   - Go to your repository settings
   - Navigate to Secrets and variables > Actions
   - Add `VITE_CONVEX_URL` with your Convex deployment URL

3. Push to main branch - GitHub Actions will automatically deploy

### Manual Deployment

```bash
npm run build
npm run deploy
```

## Environment Variables

Create a `.env.local` file in the root directory:

```env
VITE_CONVEX_URL=your_convex_deployment_url
```

## Features Overview

### Task Management
- Create tasks with titles, dates, and optional times
- Mark tasks as complete/incomplete
- Edit tasks inline
- Delete tasks
- Filter by status (all/pending/completed)

### Reminders & Notifications
- Enable reminders for time-specific tasks
- Browser notifications when tasks are due
- Toast notifications for user actions
- Visual indicators for overdue tasks

### User Interface
- Glass morphism design with blur effects
- Smooth animations and transitions
- Responsive layout for all screen sizes
- Dark/light theme support
- Custom scrollbars and form elements

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Built with [Convex](https://convex.dev) for the backend
- UI inspired by modern design trends
- Icons from Unicode emoji set
