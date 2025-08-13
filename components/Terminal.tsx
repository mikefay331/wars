import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';

// Define types for the messages and other data structures
type Message = {
  agent: string;
  content: string;
  timestamp?: number;
};

// Define conversation type
interface Conversation {
  id: string;
  title?: string;
  messages: Message[];
  preGeneratedMessages: Message[];
  currentMessageIndex: number;
  lastActivityTimestamp: number;
}

// Define store state interface
interface StoreState {
  lastError?: string | null;
  isGenerating?: boolean;
  isDisplayingMessage?: boolean;
  getActiveConversation?: () => Conversation | null;
  resetFlags?: () => void;
  forceStartNewConversation?: () => void;
  displayNextPreGeneratedMessage?: () => void;
  checkConversationHealth?: () => void;
}

type DebugState = {
  storeLoaded: boolean;
  conversationStarted: boolean;
  messagesCount: number;
  preGenCount: number;
  currentIndex: number;
  lastActivity: number;
};

export default function Terminal() {
  // Basic state setup with proper types
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDisplaying, setIsDisplaying] = useState(false);
  const [title, setTitle] = useState('Loading...');
  const [lastError, setLastError] = useState<string | null>(null);
  const [debug, setDebug] = useState<DebugState>({
    storeLoaded: false,
    conversationStarted: false,
    messagesCount: 0,
    preGenCount: 0,
    currentIndex: 0,
    lastActivity: 0
  });
  
  const terminalRef = useRef<HTMLDivElement>(null);
  const [initTime, setInitTime] = useState("");
  // Fix: Use proper type instead of any
  const storeRef = useRef<{getState: () => StoreState, subscribe: (listener: (state: StoreState) => void) => () => void} | null>(null);
  const healthCheckRef = useRef<NodeJS.Timeout | null>(null);
  const initializeAttemptRef = useRef(false); // Track initialization within component lifecycle
  
  // Initialization effect that runs whenever the component mounts
  useEffect(() => {
    console.log('Terminal component mounted');
    setInitTime(format(new Date(), 'yyyy-MM-dd HH:mm:ss'));
    
    // If we already tried to initialize during this mount, don't try again
    if (initializeAttemptRef.current) {
      console.log('Terminal already attempted initialization this mount, skipping');
      return;
    }
    
    initializeAttemptRef.current = true;
    
    const initializeStore = async () => {
      try {
        // Dynamic import of store
        console.log('Importing store...');
        const { useStore } = await import('@/store');
        storeRef.current = useStore;
        
        console.log('Store imported successfully');
        setDebug(prev => ({...prev, storeLoaded: true}));
        
        const storeState = useStore.getState();
        console.log('Initial store state:', storeState);
        
        // Set up recurring health check to auto-recover from stuck states
        if (healthCheckRef.current) {
          clearInterval(healthCheckRef.current);
        }
        
        healthCheckRef.current = setInterval(() => {
          if (storeRef.current) {
            try {
              storeRef.current.getState().checkConversationHealth?.();
            } catch (error) {
              console.error('Error during health check:', error);
            }
          }
        }, 5000); // Check every 5 seconds
        
        // Get active conversation
        const activeConv = storeState.getActiveConversation?.();
        console.log('Active conversation:', activeConv);
        
        // Set last error from store
        setLastError(storeState.lastError || null);
        
        if (activeConv) {
          setMessages(activeConv.messages || []);
          setTitle(activeConv.title || 'Active Session');
          setIsGenerating(storeState.isGenerating || false);
          setIsDisplaying(storeState.isDisplayingMessage || false);
          
          setDebug(prev => ({
            ...prev, 
            conversationStarted: true,
            messagesCount: activeConv.messages?.length || 0,
            preGenCount: activeConv.preGeneratedMessages?.length || 0,
            currentIndex: activeConv.currentMessageIndex || 0,
            lastActivity: activeConv.lastActivityTimestamp || Date.now()
          }));
          
          // If we have a conversation but no messages displayed yet, try to continue displaying
          if (activeConv.messages.length <= 1 && activeConv.preGeneratedMessages.length > 0) {
            console.log('Found conversation with pre-generated messages but no displayed messages - resuming display');
            setTimeout(() => {
              storeState.resetFlags?.(); // Reset any stuck flags first
              storeState.displayNextPreGeneratedMessage?.();
            }, 2000);
          }
          // If we have a conversation that seems stalled, check its health but with higher timeout
          else if (Date.now() - activeConv.lastActivityTimestamp > 20000) {
            console.log('Found potentially stalled conversation - checking health');
            storeState.checkConversationHealth?.();
          }
        } else {
          console.log('No active conversation, starting a new one automatically');
          
          // Start a new conversation automatically (only once!)
          setTimeout(() => {
            try {
              storeState.forceStartNewConversation?.();
              setDebug(prev => ({...prev, conversationStarted: true}));
            } catch (error) {
              console.error('Failed to start conversation:', error);
              setLastError(error instanceof Error ? error.message : String(error));
            }
          }, 1000);
        }
        
        // Subscribe to store changes
        const unsubscribe = useStore.subscribe((state: StoreState) => {
          try {
            // Update last error state
            setLastError(state.lastError || null);
            
            // Update generation and display state
            setIsGenerating(state.isGenerating || false);
            setIsDisplaying(state.isDisplayingMessage || false);
            
            const updatedConv = state.getActiveConversation?.();
            
            if (updatedConv) {
              setMessages(updatedConv.messages || []);
              setTitle(updatedConv.title || 'Active Session');
              
              setDebug(prev => ({
                ...prev,
                conversationStarted: true,
                messagesCount: updatedConv.messages?.length || 0,
                preGenCount: updatedConv.preGeneratedMessages?.length || 0,
                currentIndex: updatedConv.currentMessageIndex || 0,
                lastActivity: updatedConv.lastActivityTimestamp || Date.now()
              }));
            } 
          } catch (error) {
            console.error('Error in store subscription:', error);
            setLastError(error instanceof Error ? error.message : String(error));
          }
        });
        
        return unsubscribe;
      } catch (error) {
        console.error('Failed to initialize store:', error);
        setLastError(error instanceof Error ? error.message : String(error));
        initializeAttemptRef.current = false; // Reset flag if initialization fails
        return () => {};
      }
    };
    
    // Fix: Properly type the unsubscribe function
    let unsubscribe: (() => void) | undefined;
    initializeStore().then(unsub => {
      unsubscribe = unsub;
    });
    
    // Cleanup function
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
      
      // Clear health check interval
      if (healthCheckRef.current) {
        clearInterval(healthCheckRef.current);
        healthCheckRef.current = null;
      }
      
      // Reset initialization flag on unmount to allow reinitializing when remounted
      initializeAttemptRef.current = false;
    };
  }, []); // Empty dependency array ensures this only runs once per mount
  
  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [messages]);
  
  // Force start conversation 
  const forceStartDisplay = () => {
    if (!storeRef.current) {
      console.error('Store not initialized');
      setLastError('Store not initialized');
      return;
    }
    
    console.log('Forcing conversation start/restart');
    const store = storeRef.current.getState();
    
    // Reset any stuck flags first
    store.resetFlags?.();
    
    // Then force start a new conversation
    store.forceStartNewConversation?.();
  };

  const getAgentColor = (agent: string): string => {
    switch (agent) {
      case 'claude': return 'text-purple-500';
      case 'grok': return 'text-red-500';
      case 'openai': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };
  
  // We'll keep tracking if conversation is stuck for the "(stalled)" indicator
  // but remove the restart button
  const isConversationStuck = debug.lastActivity && (Date.now() - debug.lastActivity > 15000);

  return (
    <>
      <div className="flex flex-col h-[600px] border border-gray-700 rounded bg-black overflow-hidden">
        <div className="flex items-center justify-between bg-gray-900 px-4 py-2 border-b border-gray-700">
          <div className="text-sm text-gray-400">
            Infinite Warrooms - {title}
            {isConversationStuck && <span className="ml-2 text-yellow-500">(stalled)</span>}
          </div>
          <div className="text-xs text-gray-500">
            {initTime || "Session starting..."}
          </div>
        </div>
        
        <div 
          ref={terminalRef}
          className="flex-1 overflow-y-auto p-4 font-mono text-sm text-green-100 bg-black"
        >
          {messages.length === 0 && !isGenerating && !isDisplaying && (
            <div className="text-gray-500 mb-4 flex items-center">
              <span>Initializing AI debate system...</span>
              <button 
                onClick={forceStartDisplay} 
                className="ml-2 px-2 py-1 text-xs bg-green-900 hover:bg-green-800 rounded text-white"
              >
                Start Now
              </button>
            </div>
          )}
          
          {messages.map((message, i) => (
            <div key={i} className="mb-4">
              <div className="flex items-start">
                <span className={`font-bold ${getAgentColor(message.agent)}`}>
                  [{message.agent}]
                </span>
                <div className="ml-2 flex-1">
                  <div className="whitespace-pre-wrap">
                    {message.content}
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {(isGenerating || isDisplaying) && (
            <div className="flex items-center text-gray-500">
              <span className="mr-2">[system]</span>
              <span className="terminal-cursor"></span>
            </div>
          )}
        </div>
      </div>
      
      {/* Error display banner */}
      {lastError && (
        <div className="mt-2 p-2 bg-red-900 border border-red-700 rounded text-white text-xs flex justify-between items-center">
          <span>Error: {lastError}</span>
          <div className="flex space-x-2">
            <button 
              onClick={() => setLastError(null)}
              className="text-red-300 hover:text-white"
            >
              Dismiss
            </button>
            <button 
              onClick={forceStartDisplay}
              className="px-2 py-1 bg-red-700 hover:bg-red-600 rounded text-white"
            >
              Restart
            </button>
          </div>
        </div>
      )}
    </>
  );
}