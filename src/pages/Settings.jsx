import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { updateProfile } from "../services/user";
import { useAuth } from "../context/AuthContext";
import { User, Mail, Camera, Save, X, Shield, Lock } from "lucide-react";
import axios from "axios";

export default function SettingsPage() {
  const { user, setUser, fetchUser } = useAuth();
  const [profile, setProfile] = useState(user || { fullName: "", email: "", profileImage: "" });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState({ show: false, text: "", type: "" });

  // Password change state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setProfile(user);
    } else {
      fetchUser();
    }
  }, [user, fetchUser]);

  const showMessage = (text, type = "success") => {
    setMessage({ show: true, text, type });
    setTimeout(() => setMessage({ show: false, text: "", type: "" }), 4000);
  };

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);

    if (selectedFile) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }
  };

  const handleRemoveImage = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSave = async () => {
    if (!profile.fullName.trim()) {
      showMessage("Name cannot be empty", "error");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("fullName", profile.fullName);
      if (file) formData.append("profileImage", file);

      const res = await updateProfile(formData);
      const updatedUser = res.data.user || res.data;

      // ✅ Update context which will trigger timestamp update
      setUser(updatedUser);
      setProfile(updatedUser);
      setFile(null);
      setPreview(null);

      showMessage("Profile updated successfully!");

      // ✅ Small delay then fetch to ensure database is updated
      setTimeout(async () => {
        await fetchUser();
      }, 300);

    } catch (err) {
      console.error("Error updating profile:", err);
      showMessage(err.response?.data?.message || "Failed to update profile", "error");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showMessage("New passwords do not match", "error");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      showMessage("Password must be at least 6 characters", "error");
      return;
    }

    try {
      setPasswordLoading(true);
      const token = localStorage.getItem("token");

      await axios.put(
        "http://localhost:5000/api/users/change-password",
        {
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      showMessage("Password changed successfully!");
      setShowPasswordModal(false);
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
    } catch (err) {
      console.error("Error changing password:", err);
      showMessage(
        err.response?.data?.message || "Failed to change password",
        "error"
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const tabs = [
    { key: "profile", label: "Profile", icon: <User size={18} /> },
    { key: "account", label: "Account", icon: <Shield size={18} /> },
  ];

  return (
    <DashboardLayout role={user?.role}>
      {/* Message Toast */}
      {message.show && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-lg text-white flex items-center gap-3 ${
          message.type === "error" ? "bg-red-500" : "bg-green-500"
        }`}>
          <span className="text-xl">{message.type === "error" ? "❌" : "✅"}</span>
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Settings</h1>
          <p className="text-gray-600">Manage your account settings and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-md p-4 sticky top-24">
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      activeTab === tab.key
                        ? "bg-indigo-600 text-white shadow-lg"
                        : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {tab.icon}
                    <span className="font-medium">{tab.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* PROFILE TAB */}
            {activeTab === "profile" && (
              <div className="bg-white rounded-2xl shadow-md p-8 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">Profile Information</h2>
                  <p className="text-gray-600">Update your photo and personal details</p>
                </div>

                {/* Profile Picture Section */}
                <div className="border-t pt-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-4">Profile Picture</label>
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <img
                        src={
                          preview
                            ? preview
                            : profile.profileImage
                            ? `http://localhost:5000${profile.profileImage}`
                            : `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName || "User")}&size=200`
                        }
                        alt="Profile"
                        className="w-32 h-32 rounded-full object-cover border-4 border-gray-200 shadow-lg"
                      />
                      {preview && (
                        <button
                          onClick={handleRemoveImage}
                          className="absolute -top-2 -right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg"
                          title="Remove image"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>

                    <div className="flex-1 space-y-3">
                      <div className="flex gap-3">
                        <label className="flex-1 cursor-pointer">
                          <div className="flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-medium">
                            <Camera size={18} />
                            <span>Upload Photo</span>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <p className="text-sm text-gray-500">
                        JPG, PNG or GIF. Max size 5MB. Recommended 400x400px
                      </p>
                    </div>
                  </div>
                </div>

                {/* Name Field */}
                <div className="border-t pt-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      name="fullName"
                      value={profile.fullName}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                {/* Email Field (Read-only) */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-600 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Email cannot be changed</p>
                </div>

                {/* Role Badge */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Account Type
                  </label>
                  <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-medium ${
                    user?.role === "teacher" 
                      ? "bg-purple-100 text-purple-700"
                      : user?.role === "admin"
                      ? "bg-red-100 text-red-700"
                      : "bg-blue-100 text-blue-700"
                  }`}>
                    <Shield size={16} />
                    <span className="capitalize">{user?.role || "User"}</span>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-6 border-t">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className={`flex items-center gap-2 px-8 py-3 rounded-xl text-white font-semibold shadow-lg transition ${
                      loading 
                        ? "bg-gray-400 cursor-not-allowed" 
                        : "bg-indigo-600 hover:bg-indigo-700 hover:shadow-xl"
                    }`}
                  >
                    <Save size={18} />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            )}

            {/* ACCOUNT TAB */}
            {activeTab === "account" && (
              <div className="bg-white rounded-2xl shadow-md p-8">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">Account Settings</h2>
                  <p className="text-gray-600">Manage your account security and preferences</p>
                </div>

                <div className="space-y-6">
                  {/* Change Password */}
                  <div className="border rounded-xl p-6 hover:border-indigo-300 transition">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-lg">
                          <Lock size={24} className="text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">Change Password</h3>
                          <p className="text-sm text-gray-600">Update your password regularly for security</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setShowPasswordModal(true)}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                      >
                        Update
                      </button>
                    </div>
                  </div>

                  {/* Account Status */}
                  <div className="border rounded-xl p-6 bg-gray-50">
                    <h3 className="font-semibold text-lg mb-4">Account Status</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Account Status</span>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                          Active
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-700">Member Since</span>
                        <span className="text-gray-600">
                          {new Date(user?.createdAt || Date.now()).toLocaleDateString("en-US", {
                            month: "long",
                            year: "numeric"
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Change Password</h3>
              <button 
                onClick={() => setShowPasswordModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Current Password *
                </label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Password *
                </label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                  minLength={6}
                />
                <p className="text-xs text-gray-500 mt-1">At least 6 characters</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                  minLength={6}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium transition shadow-lg hover:shadow-xl"
                >
                  {passwordLoading ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
