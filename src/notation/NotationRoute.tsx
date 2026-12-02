import { Sandbox } from './Sandbox';

export function NotationRoute({ id }: { id: string }) {
  if (id === 'sandbox') return <Sandbox />;
  return <Sandbox />;
}
