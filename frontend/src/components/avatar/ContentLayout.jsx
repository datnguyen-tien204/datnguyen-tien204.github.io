import { Outlet } from 'react-router-dom';
import { ContentTopBar } from './TopBar';

/**
 * ContentLayout - Used for pages without sidebar (detail, prepare, session).
 * Just a simple top bar with back navigation + content area.
 */
export default function ContentLayout() {
  return (
    <div className="bg-background text-on-background antialiased font-body-md h-screen flex flex-col overflow-hidden">
      <ContentTopBar />
      <div className="flex-1 overflow-y-auto pb-8">
        <Outlet />
      </div>
    </div>
  );
}
