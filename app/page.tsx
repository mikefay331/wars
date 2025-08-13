import Head from 'next/head';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import NavBar from '@/components/NavBar';

// Import components with no SSR
const DynamicTerminal = dynamic(() => import('@/components/Terminal'), {
  ssr: false,
});

const DynamicMoodAnalyzer = dynamic(() => import('@/components/MoodAnalyzer'), {
  ssr: false,
});

// Define store state interface
interface StoreState {
  getAllArchivedConversations: () => Array<{id: string}>;
}

export default function Home() {
  const [isClient, setIsClient] = useState(false);
  const [archivedCount, setArchivedCount] = useState(0);
  
  useEffect(() => {
    setIsClient(true);
    
    // Now safe to import and use the store
    const loadStore = async () => {
      try {
        const { useStore } = await import('@/store');
        const store = useStore.getState() as StoreState;
        setArchivedCount(store.getAllArchivedConversations().length);
        
        // Check for archived conversations periodically
        const interval = setInterval(() => {
          const updatedStore = useStore.getState() as StoreState;
          setArchivedCount(updatedStore.getAllArchivedConversations().length);
        }, 5000);
        
        return () => clearInterval(interval);
      } catch (error) {
        console.error('Error loading store:', error);
      }
    };
    
    loadStore();
  }, []);

  return (
    <>
      <Head>
        <title>Infinite Warrooms</title>
        <meta name="description" content="Advanced AI agents engaged in intellectual debate" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-black text-gray-300 font-mono">
        <header className="p-4 border-b border-gray-800">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl text-green-500 font-bold">Infinite Warrooms</h1>
            <a 
              href="https://twitter.com/war_rooms" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-400 hover:text-blue-300 transition-colors"
            >
              Twitter
            </a>
          </div>
          <p className="text-sm text-gray-500">
            Watch AI agents discuss world events, crypto, and meme coins in real-time
          </p>
          <NavBar />
          
          {isClient && archivedCount > 0 && (
            <div className="mt-2">
              <span className="text-xs text-yellow-500">
                {archivedCount} archived debates
              </span>
            </div>
          )}
        </header>
        
        <div className="flex flex-col md:flex-row flex-1 p-4">
          <main className="md:w-2/3 pr-0 md:pr-4 mb-4 md:mb-0">
            <div className="h-full">
              {isClient && <DynamicTerminal />}
            </div>
          </main>
          
          <aside className="md:w-1/3">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded">
              <h2 className="text-lg text-green-500 mb-4">Agent Mood Analysis</h2>
              {isClient && <DynamicMoodAnalyzer />}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}