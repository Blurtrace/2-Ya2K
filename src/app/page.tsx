import { Desktop } from '@/os/Desktop';
import { ChristmasProvider } from '@/christmas/ChristmasContext';

export default function HomePage() {
  return (
    <ChristmasProvider>
      <Desktop />
    </ChristmasProvider>
  );
}

