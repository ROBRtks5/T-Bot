// FIX: Populating the main App component.
import React from 'react';
import Dashboard from './components/Dashboard';

function App() {
  return (
    <main className="bg-gray-900 min-h-screen text-gray-100 font-sans">
      <div className="container mx-auto">
        <header className="py-6 px-4 sm:px-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">
            <span className="text-indigo-400">Gemini</span> T-Bank Trading Bot
          </h1>
          <p className="text-gray-400 mt-1">AI-driven trading assistant for the Russian stock market.</p>
        </header>
        <Dashboard />
      </div>
    </main>
  );
}

export default App;
