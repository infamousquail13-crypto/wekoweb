import { useState, useEffect } from "react"; // ✅ Add useEffect
import { useNavigate } from "react-router-dom";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { registerUser, loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import TermsAgreementModal from "../components/TermsAgreementModal";
import TermsPage from "./TermsPage";
import { Home } from "lucide-react"; // ✅ Add this import
import logo from "../../public/logo.jpg"; // move your logo to src/assets/logo.jpg
import axios from "axios"; // ✅ Add axios

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
    agree: false,
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0
  });
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    if (errors.general || success) {
      const timer = setTimeout(() => {
        setErrors({});
        setSuccess("");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [errors, success]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/auth/stats/public");
        if (res.data.success) {
          setStats(res.data.stats);
        }
      } catch (err) {
        console.error("Error fetching stats:", err);
      }
    };

    fetchStats();
  }, []);

  const resetForm = () => {
    setForm({
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "student",
      agree: false,
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    setErrors({ ...errors, [name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess("");
    setLoading(true);

    try {
      if (isLogin) {
        const res = await loginUser({ email: form.email, password: form.password });
        const { token, user } = res.data;
        await login(token, user);
        navigate(user.role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");
      } else {
        if (form.password !== form.confirmPassword) {
          setErrors({ confirmPassword: "Passwords do not match!" });
          setLoading(false);
          return;
        }

        if (!form.agree) {
          setErrors({ agree: "You must agree to the Terms and Conditions." });
          setLoading(false);
          return;
        }

        await registerUser(form);
        setSuccess("✅ Registered successfully! You can now login.");
        resetForm();
        setLoading(false);
      }
    } catch (err) {
      const message = err.response?.data?.message || "Something went wrong";
      if (message.toLowerCase().includes("email")) setErrors({ email: message });
      else if (message.toLowerCase().includes("password")) setErrors({ password: message });
      else setErrors({ general: message });
      resetForm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* ✅ Landing Page Button */}
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-2">
              <img src="/logo.jpg" alt="Wekolab" className="w-10 h-10 object-contain" />
              <span className="text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Wekolab
              </span>
            </div>
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition font-medium"
              title="Back to Home"
            >
              <Home size={18} />
              <span className="hidden sm:inline">Home</span>
            </button>
          </div>

          {errors.general && <p className="text-red-500 text-center mb-4">{errors.general}</p>}
          {success && <p className="text-green-600 text-center mb-4">{success}</p>}

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <>
                <input
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  value={form.fullName}
                  onChange={handleChange}
                  className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
                    errors.fullName
                      ? "border-red-500 focus:ring-red-400"
                      : "border-gray-300 focus:ring-indigo-400"
                  }`}
                  required
                />
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full p-4 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:outline-none"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </>
            )}

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={form.email}
              onChange={handleChange}
              className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
                errors.email ? "border-red-500 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-400"
              }`}
              required
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}

            {/* Password Field */}
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none pr-12 ${
                  errors.password
                    ? "border-red-500 focus:ring-red-400"
                    : "border-gray-300 focus:ring-indigo-400"
                }`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeSlashIcon className="w-6 h-6" /> : <EyeIcon className="w-6 h-6" />}
              </button>
            </div>
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}

            {/* Confirm Password Field */}
            {!isLogin && (
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none pr-12 ${
                    errors.confirmPassword
                      ? "border-red-500 focus:ring-red-400"
                      : "border-gray-300 focus:ring-indigo-400"
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showConfirmPassword ? <EyeSlashIcon className="w-6 h-6" /> : <EyeIcon className="w-6 h-6" />}
                </button>
              </div>
            )}

            {/* Terms Checkbox */}
            {!isLogin && (
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  id="agree"
                  name="agree"
                  checked={form.agree}
                  onChange={handleChange}
                  className="h-5 w-5 text-indigo-500"
                />
                <label htmlFor="agree" className="text-sm text-gray-700">
                  I agree to the{" "}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="text-indigo-600 hover:underline"
                  >
                    Terms and Conditions
                  </button>
                </label>
              </div>
            )}
            {errors.agree && <p className="text-red-500 text-sm mt-1">{errors.agree}</p>}

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2 ${
                loading ? "bg-gray-400" : "bg-indigo-500 hover:bg-indigo-600"
              } text-white p-4 text-lg rounded-xl font-semibold transition-all`}
            >
              {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
            </button>
          </form>

          <p className="mt-8 text-base text-center text-gray-600">
            {isLogin ? "Don’t have an account?" : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setErrors({});
                setSuccess("");
                resetForm();
              }}
              className="text-indigo-500 hover:underline font-medium"
            >
              {isLogin ? "Register here" : "Login here"}
            </button>
          </p>

          {/* Terms Modal */}
          <TermsAgreementModal
            isOpen={termsOpen}
            onClose={() => setTermsOpen(false)}
            title="Terms and Conditions"
          >
            <TermsPage />
          </TermsAgreementModal>
        </div>
      </div>

      {/* Right Side - Image */}
      <div className="hidden lg:block lg:w-1/2 bg-gradient-to-br from-indigo-600 to-purple-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative h-full flex flex-col justify-center items-center text-white p-12">
          <h2 className="text-4xl font-bold mb-4">Welcome to Wekolab</h2>
          <p className="text-xl text-indigo-100 text-center max-w-md">
            Transform your teaching experience with our modern learning management system
          </p>
          
          {/* ✅ Updated stats with real data */}
          <div className="mt-12 grid grid-cols-2 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold">{stats.students.toLocaleString()}+</p>
              <p className="text-indigo-200 text-sm">Active Students</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold">{stats.teachers.toLocaleString()}+</p>
              <p className="text-indigo-200 text-sm">Teachers</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
