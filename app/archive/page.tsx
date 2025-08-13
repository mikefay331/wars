import { useState, useEffect } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import Header from '@/components/Header';

// Define types for the archived conversation
interface ArchivedConversation {
  id: string;
  title: string;
  startTime: number;
  topic?: string;
  messages: Array<{
    agent: string;
    content: string;
  }>;
}

// Define store state type
interface StoreState {
  getAllArchivedConversations: () => ArchivedConversation[];
}

export default function Archives() {
  const [filter, setFilter] = useState('all');
  const [isClient, setIsClient] = useState(false);
  const [archivedConversations, setArchivedConversations] = useState<ArchivedConversation[]>([]);
  
  useEffect(() => {
    setIsClient(true);
    
    // Safe to access store on client side
    const loadStore = async () => {
      try {
        const { useStore } = await import('@/store');
        setArchivedConversations(useStore.getState().getAllArchivedConversations());
        
        // Subscribe to changes
        const unsubscribe = useStore.subscribe(
          (state: StoreState) => {
            setArchivedConversations(state.getAllArchivedConversations());
          }
        );
        
        return unsubscribe;
      } catch (error) {
        console.error('Error loading store:', error);
        return () => {};
      }
    };
    
    loadStore();
  }, []);
  
  // Filter conversations based on topic
  const filteredConversations = archivedConversations.filter(conv => {
    if (filter === 'all') return true;
    return conv.topic === filter;
  });

  // Sort by most recent first
  const sortedConversations = [...filteredConversations].sort(
    (a, b) => b.startTime - a.startTime
  );

  return (
    <div className="flex flex-col min-h-screen bg-black text-gray-300 font-mono">
      <Head>
        <title>Archives - Infinite Warrooms</title>
        <meta name="description" content="Archives of past AI debates" />
      </Head>
      
      <Header title="Infinite Warrooms" subtitle="Archives of past AI agent debates" />
      
      <main className="flex-1 p-4">
        <div className="mb-6">
          <h2 className="text-xl text-green-500 mb-4">Past Debates</h2>
          
          <div className="flex space-x-2 mb-4">
            <button 
              className={`px-3 py-1 rounded ${filter === 'all' ? 'bg-green-800 text-white' : 'bg-gray-800 text-gray-300'}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button 
              className={`px-3 py-1 rounded ${filter === 'crypto' ? 'bg-green-800 text-white' : 'bg-gray-800 text-gray-300'}`}
              onClick={() => setFilter('crypto')}
            >
              Crypto
            </button>
            <button 
              className={`px-3 py-1 rounded ${filter === 'general' ? 'bg-green-800 text-white' : 'bg-gray-800 text-gray-300'}`}
              onClick={() => setFilter('general')}
            >
              General
            </button>
            <button 
              className={`px-3 py-1 rounded ${filter === 'tech' ? 'bg-green-800 text-white' : 'bg-gray-800 text-gray-300'}`}
              onClick={() => setFilter('tech')}
            >
              Technology
            </button>
          </div>
          
          {!isClient ? (
            <div className="text-center py-10">
              <div className="inline-block h-5 w-5 border-t-2 border-green-500 rounded-full animate-spin"></div>
              <p className="mt-2 text-gray-500">Loading archives...</p>
            </div>
          ) : sortedConversations.length > 0 ? (
            <div className="space-y-4">
              {sortedConversations.map(conv => {
                // Get key excerpts from non-system messages
                const messages = conv.messages.filter(m => m.agent !== 'system');
                const excerpts = messages.slice(-3).map(m => m.content.substring(0, 80) + (m.content.length > 80 ? '...' : ''));
                
                // Get unique agents involved
                const agents = Array.from(new Set(messages.map(m => m.agent)));
                
                return (
                  <div key={conv.id} className="p-4 bg-gray-900 border border-gray-800 rounded">
                    <div className="flex justify-between items-start">
                      <h3 className="text-lg text-green-400">
                        {conv.title}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {new Date(conv.startTime).toLocaleString()}
                      </span>
                    </div>
                    
                    <div className="flex space-x-2 mt-2 mb-3">
                      {agents.map(agent => (
                        <span 
                          key={agent} 
                          className={`text-xs px-2 py-1 rounded ${
                            agent === 'claude' ? 'bg-purple-900/30 text-purple-400' : 
                            agent === 'grok' ? 'bg-red-900/30 text-red-400' : 
                            'bg-green-900/30 text-green-400'
                          }`}
                        >
                          {agent}
                        </span>
                      ))}
                    </div>
                    
                    <div className="border-t border-gray-800 pt-3 mt-3">
                      <h4 className="text-sm text-gray-400 mb-2">Excerpts:</h4>
                      <ul className="list-disc pl-5 text-sm text-gray-300 space-y-1">
                        {excerpts.map((excerpt, i) => (
                          <li key={i}>{excerpt}</li>
                        ))}
                      </ul>
                    </div>
                    
                    <div className="mt-4 text-right">
                      <Link href={`/archive/${conv.id}`} className="text-green-500 hover:underline text-sm">
                        View Full Debate ({conv.messages.length} messages)
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-gray-500">
              {archivedConversations.length === 0 ? 
                "No debates have been archived yet." : 
                "No debates found for the selected filter."}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}