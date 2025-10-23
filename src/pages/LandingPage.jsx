// src/pages/LandingPage.jsx
import { Link, useNavigate } from "react-router-dom";
import { useRef, useEffect, useState } from "react";
import axios from "axios";
import { 
  BookOpen, Users, Award, TrendingUp, 
  CheckCircle, MessageSquare, Calendar, BarChart3,
  ArrowRight, Sparkles, Zap, Shield, Clock
} from "lucide-react";

export default function LandingPage() {
  const navigate = useNavigate();
  
  // ✅ Add state for dynamic stats
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0
  });

  // ✅ Fetch stats on component mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/auth/stats/public");
        if (res.data.success) {
          setStats(res.data.stats);
        }
      } catch (err) {
        console.error("Error fetching stats:", err);
        // Keep default values if error
      }
    };

    fetchStats();
  }, []);

  const featuresRef = useRef(null);

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const features = [
    {
      icon: <BookOpen className="w-8 h-8" />,
      title: "Interactive Classes",
      description: "Create and manage virtual classrooms with ease. Share materials, assignments, and resources."
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Collaboration",
      description: "Foster teamwork with group discussions, real-time messaging, and collaborative projects."
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Assessment Tools",
      description: "Create quizzes, exams, and assignments with automated grading and detailed analytics."
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: "Progress Tracking",
      description: "Monitor student performance with comprehensive reports and attendance tracking."
    },
    {
      icon: <MessageSquare className="w-8 h-8" />,
      title: "Real-time Chat",
      description: "Communicate instantly with students through private messages and group chats."
    },
    {
      icon: <Calendar className="w-8 h-8" />,
      title: "Smart Scheduling",
      description: "Manage classes, deadlines, and events with an intuitive calendar system."
    }
  ];

  const statsDisplay = [
    { number: `${stats.students.toLocaleString()}+`, label: "Active Students" },
    { number: `${stats.teachers.toLocaleString()}+`, label: "Teachers" },
    { number: `${stats.classes.toLocaleString()}+`, label: "Classes" },
  ];

  const benefits = [
    "No setup fees or hidden costs",
    "24/7 customer support",
    "Mobile-friendly interface",
    "Secure data encryption",
    "Regular updates and improvements",
    "Easy integration with existing tools"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md shadow-md z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
              <img src="/logo.jpg" alt="Wekolab" className="w-10 h-10 object-contain" />
              <span className="text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Wekolab
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate("/login")}
                className="px-6 py-2.5 text-indigo-600 font-medium hover:bg-indigo-50 rounded-lg transition"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate("/login")}
                className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 font-medium shadow-lg hover:shadow-xl transition"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* ✅ Changed from grid to single column, removed image */}
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full mb-6">
              <Sparkles size={16} />
              <span className="text-sm font-medium">Modern Learning Management System</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 mb-6 leading-tight">
              Transform Your
              <span className="block bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Teaching Experience
              </span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-2xl mx-auto">
              Empower educators and students with a comprehensive platform for creating, 
              managing, and tracking educational content seamlessly.
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center">
              <button
                onClick={() => navigate("/login")}
                className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 font-semibold shadow-xl hover:shadow-2xl transition flex items-center gap-2"
              >
                Start Free Trial
                <ArrowRight size={20} />
              </button>
              <button
                onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-4 bg-white border-2 border-gray-200 text-gray-700 rounded-xl hover:border-indigo-300 hover:bg-indigo-50 font-semibold transition"
              >
                Learn More
              </button>
            </div>

            <div className="mt-8 flex items-center justify-center gap-8">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 border-2 border-white"></div>
                ))}
              </div>
              <div>
                <p className="text-sm text-gray-600">
                  Join <span className="font-bold text-indigo-600">{stats.teachers.toLocaleString()}+</span> educators
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {statsDisplay.map((stat, index) => (
              <div key={index} className="text-center">
                <p className="text-4xl md:text-5xl font-extrabold text-white mb-2">{stat.number}</p>
                <p className="text-indigo-100 font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-full mb-4">
              <Zap size={16} />
              <span className="text-sm font-medium">Powerful Features</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4">
              Everything You Need to
              <span className="block bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Succeed in Education
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Comprehensive tools designed for modern teaching and learning
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group bg-white p-8 rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-indigo-200"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full mb-4">
                <Shield size={16} />
                <span className="text-sm font-medium">Why Choose Wekolab</span>
              </div>
              <h2 className="text-4xl font-extrabold text-gray-900 mb-6">
                Built for Teachers,
                <span className="block text-indigo-600">Loved by Students</span>
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                Join thousands of educators who trust Wekolab for their teaching needs
              </p>

              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <p className="text-gray-700 font-medium">{benefit}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-8 text-white">
                <h3 className="text-2xl font-bold mb-4">Ready to Get Started?</h3>
                <p className="text-indigo-100 mb-6">
                  Create your free account today and experience the future of education management.
                </p>
                
                {/* Show live stats in CTA */}
                <div className="mb-6 grid grid-cols-3 gap-3">
                  <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold">{stats.students}</p>
                    <p className="text-xs opacity-90">Students</p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold">{stats.teachers}</p>
                    <p className="text-xs opacity-90">Teachers</p>
                  </div>
                  <div className="bg-white bg-opacity-20 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold">{stats.classes}</p>
                    <p className="text-xs opacity-90">Classes</p>
                  </div>
                </div>
                
                <button
                  onClick={() => navigate("/login")}
                  className="w-full px-6 py-4 bg-white text-indigo-600 rounded-xl hover:bg-indigo-50 font-semibold shadow-lg transition flex items-center justify-center gap-2"
                >
                  Start Your Free Trial
                  <ArrowRight size={20} />
                </button>
                <p className="text-xs text-indigo-200 mt-4 text-center">
                  No credit card required • Free forever
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-6">
            Ready to Transform Your Classroom?
          </h2>
          <p className="text-xl text-indigo-100 mb-4">
            {/* ✅ Updated to show real counts */}
            Join {stats.students.toLocaleString()}+ students and {stats.teachers.toLocaleString()}+ educators already using Wekolab
          </p>
          <button
            onClick={() => navigate("/login")}
            className="px-12 py-4 bg-white text-indigo-600 rounded-xl hover:bg-indigo-50 font-bold text-lg shadow-2xl hover:shadow-3xl transition flex items-center gap-2 mx-auto"
          >
            Get Started Free
            <ArrowRight size={24} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src="/logo.jpg" alt="Wekolab" className="w-8 h-8" />
                <span className="text-xl font-bold">Wekolab</span>
              </div>
              <p className="text-gray-400 text-sm">
                Empowering education through innovative technology
              </p>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#" className="hover:text-white transition">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Careers</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition">Help Center</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
                <li><a href="/terms" className="hover:text-white transition">Terms</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-sm text-gray-400">
            <p>&copy; {new Date().getFullYear()} Wekolab. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
