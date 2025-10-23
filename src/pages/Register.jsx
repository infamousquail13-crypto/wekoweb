import React from "react";
import RegisterForm from "../components/RegisterForm";

export default function Register() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-sm">
        <h2 className="text-2xl font-bold mb-6 text-center">Create Account</h2>
        <RegisterForm />
      </div>
    </div>
  );
}
