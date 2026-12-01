import { useEffect } from 'react';
import { useRoute } from './lib/useRoute.js';
import { useData } from './lib/data.js';
import Nav from './components/Nav.jsx';
import UpdateBanner from './components/UpdateBanner.jsx';
import Reader from './pages/reader/Reader.jsx';
import Chat from './pages/chat/Chat.jsx';
import Guide from './pages/guide/Guide.jsx';
import Settings from './pages/settings/Settings.jsx';

const TITLES = { reader: 'Graded reader', guide: 'Grammar guide', chat: 'Chat', settings: 'Settings' };

// All pages stay mounted and inactive ones are hidden, so switching tabs never loses
// the open story, a half-typed message, or anything else on screen.
export default function App() {
  const route = useRoute();
  const { data, error } = useData();
  useEffect(() => { document.title = TITLES[route]; }, [route]);
  const props = { data, error };
  return (
    <div className={'app' + (route === 'chat' ? ' app-fixed' : '')}>
      <Nav route={route} />
      <Reader {...props} active={route === 'reader'} />
      <Guide {...props} active={route === 'guide'} />
      <Chat {...props} active={route === 'chat'} />
      <Settings {...props} active={route === 'settings'} />
      <UpdateBanner />
    </div>
  );
}
