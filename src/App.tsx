import './ui/hw';
import './ui/app.css';
import './ui/shell.css';
import './games';
import './curriculum/lessons';
import { useRoute } from './routes';
import { Gallery } from './ui/Gallery';
import { Deck } from './ui/Deck';
import { UnitMap, UnitView } from './ui/UnitMap';
import { LessonPlayer } from './ui/LessonPlayer';
import { Settings } from './ui/Settings';
import { FreePlay, FreeGame } from './ui/FreePlay';
import { MixPlayer } from './ui/MixPlayer';
import { TunePage } from './ui/TunePage';
import { NotationRoute } from './notation/NotationRoute';
import { NotesTab } from './devnotes/NotesTab';

export default function App() {
  return (
    <>
      <Routes />
      <NotesTab />
    </>
  );
}

function Routes() {
  const route = useRoute();
  switch (route.name) {
    case 'gallery': return <Gallery />;
    case 'map': return <UnitMap />;
    case 'unit': return <UnitView n={route.unit} />;
    case 'lesson': return <LessonPlayer key={route.lessonId} lessonId={route.lessonId} />;
    case 'settings': return <Settings />;
    case 'free': return <FreePlay />;
    case 'play': return <FreeGame key={route.game} id={route.game} />;
    case 'mix': return <MixPlayer />;
    case 'tune': return <TunePage />;
    case 'notation': return <NotationRoute key={route.exercise} id={route.exercise} />;
    default: return <Deck />;
  }
}
