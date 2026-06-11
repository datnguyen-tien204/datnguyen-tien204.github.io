import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { TopBar } from './TopBar';

/**
 * MainLayout - Used for pages that need the full sidebar navigation.
 * Pages: Dashboard, Explore, PracticeHub, Analytics
 */
export default function MainLayout() {
  return (
    <div className="bg-background text-text-primary antialiased flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <TopBar />
          <div className="flex-1 overflow-y-auto p-container-margin">
            <div className="max-w-[1600px] mx-auto w-full pb-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
