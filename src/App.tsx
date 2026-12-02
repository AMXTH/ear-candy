import './ui/hw';
import './ui/app.css';
import { useRoute } from './routes';
import { Gallery } from './ui/Gallery';

export default function App() {
  const route = useRoute();
  switch (route.name) {
    case 'gallery':
      return <Gallery />;
    default:
      return <main className="page">Ear Candy</main>;
  }
}
