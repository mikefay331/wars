import { useEffect, useRef, useState } from 'react';

// Define agent mood data type for better type safety
type AgentMoodData = {
  mood: string | null;
  confidence: number;
  analysis: string;
  indicators: string[];
  trend: string;
};

// Define agents state type
type AgentsState = {
  [key: string]: AgentMoodData;
};

// Define valid agent types
type AgentType = 'claude' | 'grok' | 'openai';

// Define store state type to replace 'any'
interface StoreState {
  moodAnalysis?: AgentsState;
  updateAgentMood?: (agent: string, data: AgentMoodData) => void;
  resetMoodAnalysis?: () => void;
  getActiveConversation?: () => Conversation | null;
  isGenerating?: boolean;
  isDisplayingMessage?: boolean;
  resetFlags?: () => void;
  forceStartNewConversation?: () => void;
  lastError?: string | null;
}

// Define conversation type
interface Conversation {
  id: string;
  title?: string;
  messages: Message[];
  preGeneratedMessages: Message[];
  currentMessageIndex: number;
  lastActivityTimestamp: number;
}

// Define message type
interface Message {
  agent: string;
  content: string;
  timestamp?: number;
}

export default function MoodAnalyzer() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentsState>({
    claude: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
    grok: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
    openai: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' }
  });
  
  // Replace 'any' with a proper type
  const storeRef = useRef<{getState: () => StoreState} | null>(null);
  const currentConvoIdRef = useRef<string | null>(null);
  
  // Throttle control - properly typed for the specific agents
  const lastAnalysisTimeRef = useRef<Record<AgentType, number>>({
    claude: 0,
    grok: 0,
    openai: 0
  });
  const MIN_ANALYSIS_INTERVAL = 7000;
  
  // Debug stats
  const [debugStats, setDebugStats] = useState({
    apiCalls: 0,
    lastCall: null as string | null,
    agentCounts: { claude: 0, grok: 0, openai: 0 }
  });
  
  // Define analyzeAgent and checkAndAnalyzeAgent here to include in deps array
  const analyzeAgent = async (conversation: Conversation, agent: AgentType) => {
    if (!conversation || !storeRef.current) return;
    
    console.log(`Analyzing mood for ${agent}`);
    lastAnalysisTimeRef.current[agent] = Date.now();
    
    const agentMessages = conversation.messages.filter((m) => m.agent === agent);
    if (agentMessages.length === 0) return;
    
    // Get last 2 messages for context
    const messagesToAnalyze = agentMessages.slice(-2);
    const content = messagesToAnalyze.map((m) => m.content).join('\n\n');
    
    try {
      const response = await fetch('/api/analyze-mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agent,
          content,
          context: {
            totalMessages: conversation.messages.length,
            currentMessageIndex: conversation.currentMessageIndex || conversation.messages.length,
            recentExchanges: conversation.messages
              .slice(-6)
              .map((m) => ({ agent: m.agent, timestamp: m.timestamp }))
          }
        }),
      });
      
      setDebugStats(prev => ({
        apiCalls: prev.apiCalls + 1,
        lastCall: new Date().toISOString(),
        agentCounts: {
          ...prev.agentCounts,
          [agent]: prev.agentCounts[agent] + 1
        }
      }));
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Determine trend
      const trend = 'stable'; // Simplified for now
      
      // Update local state and store if available
      const moodData: AgentMoodData = {
        mood: data.mood?.toLowerCase() || 'neutral',
        confidence: Math.round((data.confidence || 0.5) * 100),
        analysis: data.reasoning || data.analysis || 'Analyzing...',
        indicators: data.keywords || [],
        trend
      };
      
      // Update local state immediately
      setAgents(prev => ({
        ...prev,
        [agent]: moodData
      }));
      
      // Also save to localStorage for persistence across tab changes
      try {
        const currentData = localStorage.getItem('mood-analysis-data');
        const parsedData = currentData ? JSON.parse(currentData) : {...agents};
        parsedData[agent] = moodData;
        localStorage.setItem('mood-analysis-data', JSON.stringify(parsedData));
      } catch (err) {
        console.warn('Could not save mood data to localStorage:', err);
      }
      
      // Update store if it has the method
      if (storeRef.current?.getState()?.updateAgentMood) {
        storeRef.current?.getState()?.updateAgentMood?.(agent, moodData);
      }
      
    } catch (error) {
      console.error(`Error analyzing ${agent}:`, error);
    }
  };
  
  const checkAndAnalyzeAgent = (conversation: Conversation, agent: AgentType) => {
    if (!conversation || !conversation.messages) return;
    
    const now = Date.now();
    
    // Throttle check
    if (now - lastAnalysisTimeRef.current[agent] < MIN_ANALYSIS_INTERVAL) {
      return;
    }
    
    const agentMessages = conversation.messages.filter((m) => m.agent === agent);
    if (agentMessages.length === 0) return;
    
    // Get latest message timestamp
    const latestMessage = agentMessages[agentMessages.length - 1];
    const latestTimestamp = typeof latestMessage.timestamp === 'number' 
      ? latestMessage.timestamp 
      : Date.now();
    
    // Only analyze if we have a new message since last analysis
    if (latestTimestamp > lastAnalysisTimeRef.current[agent]) {
      analyzeAgent(conversation, agent);
    }
  };
  
  useEffect(() => {
    console.log('MoodAnalyzer mounting...');
    
    const init = async () => {
      try {
        // Import store
        const { useStore } = await import('@/store');
        storeRef.current = useStore;
        
        // Get initial state
        const state = useStore.getState();
        console.log('MoodAnalyzer: Got store state', state);
        
        // Try to load mood data from localStorage first for persistence across tab changes
        try {
          const savedMoodData = localStorage.getItem('mood-analysis-data');
          if (savedMoodData) {
            const parsedData = JSON.parse(savedMoodData) as AgentsState;
            setAgents(parsedData);
            
            // Also update the store
            if (state.moodAnalysis) {
              Object.keys(parsedData).forEach(agent => {
                if (state.updateAgentMood) {
                  state.updateAgentMood(agent, parsedData[agent]);
                }
              });
            }
          }
        } catch (localStorageError) {
          console.warn('Could not load mood data from localStorage:', localStorageError);
        }
        
        // Check if we have mood analysis in store
        if (state.moodAnalysis) {
          setAgents(state.moodAnalysis);
        }
        
        setIsLoading(false);
        
        // Get active conversation
        const activeConv = state.getActiveConversation?.();
        console.log('MoodAnalyzer: Active conversation:', activeConv);
        
        if (activeConv && activeConv.messages && activeConv.messages.length > 0) {
          currentConvoIdRef.current = activeConv.id;
          
          // Check each agent for messages
          (['claude', 'grok', 'openai'] as AgentType[]).forEach((agent, index) => {
            const agentMessages = activeConv.messages.filter(m => m.agent === agent);
            if (agentMessages.length > 0) {
              // Stagger the initial analysis
              setTimeout(() => {
                analyzeAgent(activeConv, agent);
              }, 2000 + (index * 3000));
            }
          });
        }
        
        // Subscribe to changes
        const unsubscribe = useStore.subscribe((state: StoreState) => {
          // Update mood display from store
          if (state.moodAnalysis) {
            setAgents(state.moodAnalysis);
            
            // Also save to localStorage for persistence
            try {
              localStorage.setItem('mood-analysis-data', JSON.stringify(state.moodAnalysis));
            } catch (err) {
              console.warn('Could not save mood data to localStorage:', err);
            }
          }
          
          const conv = state.getActiveConversation?.();
          if (!conv) return;
          
          // New conversation?
          if (currentConvoIdRef.current !== conv.id) {
            console.log('New conversation detected');
            currentConvoIdRef.current = conv.id;
            
            // Reset mood data
            if (state.resetMoodAnalysis) {
              state.resetMoodAnalysis();
            }
            setAgents({
              claude: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
              grok: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
              openai: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' }
            });
            
            // Save the reset to localStorage
            try {
              localStorage.setItem('mood-analysis-data', JSON.stringify({
                claude: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
                grok: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' },
                openai: { mood: null, confidence: 0, analysis: '', indicators: [], trend: 'stable' }
              }));
            } catch (err) {
              console.warn('Could not save reset mood data to localStorage:', err);
            }
            
            // Start analyzing new conversation
            (['claude', 'grok', 'openai'] as AgentType[]).forEach((agent, index) => {
              setTimeout(() => {
                checkAndAnalyzeAgent(conv, agent);
              }, 1000 + (index * 2000));
            });
          } else {
            // Same conversation - check for new messages
            (['claude', 'grok', 'openai'] as AgentType[]).forEach(agent => {
              checkAndAnalyzeAgent(conv, agent);
            });
          }
        });
        
        return () => {
          if (unsubscribe) unsubscribe();
        };
        
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error('MoodAnalyzer initialization error:', errorMessage);
        setError(errorMessage);
        setIsLoading(false);
      }
    };
    
    init();
    
    // Add a window focus event listener to refresh state when tab is refocused
    const handleFocus = () => {
      console.log('Window focused - refreshing mood analyzer state');
      if (storeRef.current) {
        const state = storeRef.current.getState();
        if (state.moodAnalysis) {
          setAgents(state.moodAnalysis);
        }
      }
    };
    
    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);
  
  const getMoodColor = (mood: string | null) => {
    switch(mood?.toLowerCase()) {
      case 'argumentative': return 'text-red-400';
      case 'analytical': return 'text-blue-300';
      case 'curious': return 'text-indigo-300';
      case 'enthusiastic': return 'text-yellow-400';
      case 'playful': return 'text-blue-400';
      case 'impressed': return 'text-purple-400';
      case 'neutral': return 'text-gray-400';
      case 'agreeable': return 'text-green-400';
      case 'skeptical': return 'text-orange-400';
      case 'dismissive': return 'text-pink-400';
      case 'frustrated': return 'text-red-500';
      default: return 'text-white';
    }
  };
  
  const getTrendIcon = (trend: string) => {
    switch(trend) {
      case 'intensifying': return '↗️';
      case 'calming': return '↘️';
      case 'shifting': return '↔️';
      case 'stable': return '→';
      default: return '';
    }
  };

  if (error) {
    return (
      <div className="text-red-500">
        <p>Error: {error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="mt-2 px-2 py-1 bg-red-800 hover:bg-red-700 text-white text-xs rounded"
        >
          Reload
        </button>
      </div>
    );
  }

  // Show agents even if "loading" - we'll update as data comes in
  return (
    <div className="space-y-6">
      {Object.entries(agents).map(([agent, data]) => (
        <div key={agent} className="mb-5 p-3 bg-gray-800 bg-opacity-40 rounded-lg">
          <h3 className={`text-lg mb-2 ${
            agent === 'claude' ? 'text-purple-500' :
            agent === 'grok' ? 'text-red-500' : 'text-green-500'
          }`}>
            {agent.charAt(0).toUpperCase() + agent.slice(1)}
          </h3>
          
          <div className="mb-2 flex items-center">
            <span className="mr-1">Mood: </span>
            <span className={`font-bold ${getMoodColor(data.mood)}`}>
              {data.mood ? data.mood.charAt(0).toUpperCase() + data.mood.slice(1) : 'Analyzing...'}
            </span>
            <span className="mx-1">{getTrendIcon(data.trend)}</span>
            {data.confidence > 0 && (
              <span className="text-gray-500 text-xs ml-1">({data.confidence}% confidence)</span>
            )}
          </div>
          
          <div className="mb-2">
            <span className="text-gray-400 text-sm">Analysis:</span>
            <p className="text-sm ml-2 text-gray-300">
              {data.analysis || (isLoading ? 'Initializing...' : 'Waiting for messages...')}
            </p>
          </div>
          
          {data.indicators && data.indicators.length > 0 && (
            <div>
              <span className="text-gray-400 text-sm">Key indicators:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {data.indicators.map((indicator, i) => (
                  <span key={i} className="px-2 py-0.5 bg-gray-800 text-xs rounded border border-gray-700">
                    {indicator}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
      
      {/* Debug info */}
      <div className="text-xs text-gray-700 mt-2">
        Status: {isLoading ? 'Loading' : 'Active'} • 
        API calls: {debugStats.apiCalls} 
        (C:{debugStats.agentCounts.claude} G:{debugStats.agentCounts.grok} O:{debugStats.agentCounts.openai})
      </div>
    </div>
  );
}