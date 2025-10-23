import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { RefreshProvider } from './context/RefreshContext';
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    
    <AuthProvider>
      <RefreshProvider>
      <App />
      </RefreshProvider>
    </AuthProvider>
    
  </React.StrictMode>
);
