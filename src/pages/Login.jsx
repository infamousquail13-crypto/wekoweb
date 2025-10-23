import React from "react";
import LoginForm from "../components/LoginForm";

export default function Login() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-sm">
        <h2 className="text-2xl font-bold mb-6 text-center">Wekolab Login</h2>
        <LoginForm />
      </div>
    </div>
  );
}
