import { createContext, useContext, useState } from 'react';

const RefreshContext = createContext();

export const RefreshProvider = ({ children }) => {
  const [refreshTriggers, setRefreshTriggers] = useState({});

  const triggerRefresh = (key) => {
    setRefreshTriggers(prev => ({
      ...prev,
      [key]: Date.now()
    }));
  };

  return (
    <RefreshContext.Provider value={{ refreshTriggers, triggerRefresh }}>
      {children}
    </RefreshContext.Provider>
  );
};

export const useRefresh = () => {
  const context = useContext(RefreshContext);
  if (!context) {
    throw new Error('useRefresh must be used within RefreshProvider');
  }
  return context;
};