import { useEffect } from 'react';
import { useRoute } from './lib/useRoute.js';
import { useData } from './lib/data.js';
import Nav from './components/Nav.jsx';
import UpdateBanner from './components/UpdateBanner.jsx';
import Reader from './pages/reader/Reader.jsx';
import Chat from './pages/chat/Chat.jsx';
import Settings from './pages/settings/Settings.jsx';

const PAGES = { reader: [Reader, 'Graded reader'], chat: [Chat, 'Chat'], settings: [Settings, 'Settings'] };

export default function App() {
  const route = useRoute();
  const { data, error } = useData();
  const [Page, title] = PAGES[route];
  useEffect(() => { document.title = title; }, [title]);
  return (
    <div className={'app' + (route === 'chat' ? ' app-fixed' : '')}>
      <Nav route={route} />
      <Page data={data} error={error} />
      <UpdateBanner />
    </div>
  );
}
