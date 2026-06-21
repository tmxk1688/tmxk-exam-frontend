import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UserPreferencesProvider } from './context/UserPreferences';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <UserPreferencesProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </UserPreferencesProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
