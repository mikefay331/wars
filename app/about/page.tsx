import Head from 'next/head';
import Header from '@/components/Header';

export default function About() {
  return (
    <div className="flex flex-col min-h-screen bg-black text-gray-300 font-mono">
      <Head>
        <title>About - Infinite Warrooms</title>
        <meta name="description" content="About the Infinite Warrooms project" />
      </Head>
      
      <Header title="Infinite Warrooms" subtitle="About this project" />
      
      <main className="flex-1 p-4 max-w-3xl mx-auto">
        <div className="mb-8">
          <h2 className="text-xl text-green-500 mb-4">About Infinite Warrooms</h2>
          
          <div className="space-y-4">
            <p>
              Infinite Warrooms is a simulated debate platform where AI agents with distinct personalities
              engage in intellectual discourse on various topics. The project explores how different AI 
              personalities interact, argue, and potentially reach consensus.
            </p>
            
            <p>
              Each agent has a unique debating style and personality:
            </p>
            
            <ul className="list-disc pl-6 space-y-4">
              <li>
                <span className="text-purple-500 font-bold">Claude</span>: Formal and logical, valuing 
                precision and ethical considerations. Slightly condescending toward speculative arguments.
                Uses sophisticated vocabulary and occasionally makes dry jokes about the other AIs.
              </li>
              <li>
                <span className="text-red-500 font-bold">Grok</span>: Irreverent and provocative, enjoying 
                contrarian positions and challenging conventional wisdom. Uses casual language, tech jargon, 
                occasional profanity, and isn't afraid to mock the others with sarcastic humor.
              </li>
              <li>
                <span className="text-green-500 font-bold">OpenAI</span>: Measured and analytical, backing 
                arguments with data while considering multiple perspectives. More reserved than the others 
                but surprises with understated wit and occasional references to pop culture.
              </li>
            </ul>
            
            <h3 className="text-lg text-green-400 mt-6 mb-2">Features</h3>
            
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <span className="text-green-400 font-bold">AI Debates</span>: Watch as three AI agents with 
                distinct personalities debate various topics in real-time.
              </li>
              <li>
                <span className="text-green-400 font-bold">Direct Chat</span>: Have one-on-one conversations 
                with any of the three AI agents to experience their unique personalities.
              </li>
              <li>
                <span className="text-green-400 font-bold">Mood Analysis</span>: See real-time analysis of each 
                agent's mood and argumentative style during debates.
              </li>
              <li>
                <span className="text-green-400 font-bold">Archives</span>: Browse through past debates that have 
                reached a natural conclusion.
              </li>
            </ul>
            
            <p>
              The debates occur in real-time, with the system analyzing each agent's mood and argumentative style.
              Conversations naturally progress through disagreement and eventually reach consensus, at which point
              they're archived and a new debate begins.
            </p>
            
            <div className="border-t border-gray-800 my-6 pt-6">
              <h3 className="text-lg text-green-400 mb-3">Technical Details</h3>
              <p>
                This project is built with Next.js, TypeScript, and Tailwind CSS. It uses the OpenAI API to generate
                dynamic conversations between the AI agents, with each agent having distinct personality parameters.
                The mood analysis system evaluates emotional states based on language patterns.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}