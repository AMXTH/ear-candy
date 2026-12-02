import { useRoute } from './routes';

export default function App() {
  const route = useRoute();
  return <main data-route={route.name}>Ear Candy</main>;
}
